/**
 * GameEngine.js - Base game engine class
 * All games inherit from this to get turn management, state sync, and score tracking
 */

export class GameEngine {
  /**
   * @param {object} config - Game configuration
   * @param {string} config.name - Game name
   * @param {number} config.minPlayers - Minimum players
   * @param {number} config.maxPlayers - Maximum players
   * @param {number} config.timePerTurn - Seconds per turn (0 = unlimited)
   * @param {boolean} config.asyncTurns - Support simultaneous turns (no turn order)
   */
  constructor(config = {}) {
    this.name = config.name || 'Unknown Game';
    this.minPlayers = config.minPlayers || 2;
    this.maxPlayers = config.maxPlayers || 2;
    this.timePerTurn = config.timePerTurn || 30; // seconds
    this.asyncTurns = config.asyncTurns || false; // turn-based by default

    // Game state
    this.state = {
      status: 'setup', // setup, in_progress, finished
      round: 0,
      turn: 0,
      currentPlayerIndex: 0,
      startedAt: null,
      endedAt: null,
      winner: null,
      players: [], // { playerId, nickname, ready, score, stats }
      gameData: {} // game-specific state
    };

    this.turnStartTime = null;
    this.turnTimeout = null;
    this.validators = new Map(); // action name -> validation function
    this.handlers = new Map(); // action name -> handler function
  }

  /**
   * Initialize game with players
   * @param {array} players - Array of {playerId, nickname}
   */
  initialize(players) {
    if (players.length < this.minPlayers || players.length > this.maxPlayers) {
      throw new Error(`Game requires ${this.minPlayers}-${this.maxPlayers} players`);
    }

    this.state.players = players.map((p) => ({
      playerId: p.playerId,
      nickname: p.nickname,
      ready: false,
      score: 0,
      stats: {}
    }));

    this.state.status = 'setup';
    this._setupGameData();
  }

  /**
   * Start the game
   * Called when all players are ready
   */
  start() {
    if (this.state.players.some((p) => !p.ready)) {
      throw new Error('Not all players are ready');
    }

    this.state.status = 'in_progress';
    this.state.round = 1;
    this.state.turn = 1;
    this.state.currentPlayerIndex = 0;
    this.state.startedAt = new Date();

    this._startTurn();
    this._onGameStart();
  }

  /**
   * Handle player action
   * @param {string} playerId - Player taking action
   * @param {string} action - Action name
   * @param {object} payload - Action data
   * @returns {object} - { valid, error, result }
   */
  handleAction(playerId, action, payload = {}) {
    // Validate player is in game
    const playerIndex = this.state.players.findIndex((p) => p.playerId === playerId);
    if (playerIndex === -1) {
      return { valid: false, error: 'Player not in game' };
    }

    // Check if turn-based and it's player's turn
    if (!this.asyncTurns && playerIndex !== this.state.currentPlayerIndex) {
      return { valid: false, error: 'Not your turn' };
    }

    // Validate action exists
    if (!this.validators.has(action)) {
      return { valid: false, error: `Unknown action: ${action}` };
    }

    // Run validator
    try {
      const validator = this.validators.get(action);
      const validationResult = validator.call(this, playerId, payload);
      if (validationResult !== true) {
        throw validationResult || 'Validation failed';
      }
    } catch (err) {
      return { valid: false, error: err };
    }

    // Run handler
    try {
      const handler = this.handlers.get(action);
      const result = handler.call(this, playerId, payload);

      // Auto-advance turn if turn-based
      if (!this.asyncTurns && result.endsTurn) {
        this._nextTurn();
      }

      return { valid: true, result };
    } catch (err) {
      return { valid: false, error: err };
    }
  }

  /**
   * Set player ready status
   * @param {string} playerId - Player ID
   * @param {boolean} ready - Ready status
   */
  setPlayerReady(playerId, ready) {
    const player = this.state.players.find((p) => p.playerId === playerId);
    if (!player) throw new Error('Player not found');
    player.ready = ready;
  }

  /**
   * Register action validator
   * @param {string} action - Action name
   * @param {function} validator - Function returning true or error message
   */
  registerValidator(action, validator) {
    this.validators.set(action, validator);
  }

  /**
   * Register action handler
   * @param {string} action - Action name
   * @param {function} handler - Function returning {endsTurn, result}
   */
  registerHandler(action, handler) {
    this.handlers.set(action, handler);
  }

  /**
   * End game with winner
   * @param {string|null} winnerId - Winner player ID (null for tie)
   */
  endGame(winnerId = null) {
    this.state.status = 'finished';
    this.state.endedAt = new Date();
    this.state.winner = winnerId;
    this._clearTurnTimeout();
    this._onGameEnd();
  }

  /**
   * Get current player
   * @returns {object}
   */
  getCurrentPlayer() {
    if (this.asyncTurns) return null;
    return this.state.players[this.state.currentPlayerIndex] || null;
  }

  /**
   * Get game state snapshot
   * @returns {object}
   */
  getState() {
    return JSON.parse(JSON.stringify(this.state));
  }

  /**
   * Start turn timer
   * @private
   */
  _startTurn() {
    this.turnStartTime = Date.now();
    this._clearTurnTimeout();

    if (this.timePerTurn > 0) {
      this.turnTimeout = setTimeout(() => {
        this._onTurnTimeout();
      }, this.timePerTurn * 1000);
    }
  }

  /**
   * Advance to next turn
   * @private
   */
  _nextTurn() {
    this.state.turn++;
    this.state.currentPlayerIndex = (this.state.currentPlayerIndex + 1) % this.state.players.length;

    // Check for round completion
    if (this.state.currentPlayerIndex === 0) {
      this.state.round++;
    }

    this._startTurn();
    this._onTurnChange();
  }

  /**
   * Clear turn timer
   * @private
   */
  _clearTurnTimeout() {
    if (this.turnTimeout) {
      clearTimeout(this.turnTimeout);
      this.turnTimeout = null;
    }
  }

  /**
   * Setup game-specific data (override in subclass)
   * @protected
   */
  _setupGameData() {
    // Override in game implementations
  }

  /**
   * Handle game start (override in subclass)
   * @protected
   */
  _onGameStart() {
    // Override in game implementations
  }

  /**
   * Handle turn change (override in subclass)
   * @protected
   */
  _onTurnChange() {
    // Override in game implementations
  }

  /**
   * Handle turn timeout (override in subclass)
   * @protected
   */
  _onTurnTimeout() {
    // Override in game implementations (e.g., skip turn, auto-play)
  }

  /**
   * Handle game end (override in subclass)
   * @protected
   */
  _onGameEnd() {
    // Override in game implementations
  }
}
