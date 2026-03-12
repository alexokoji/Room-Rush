/**
 * TicTacToe.js - Example game implementation
 */

import { GameEngine } from '../engines/GameEngine.js';

export class TicTacToe extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Tic Tac Toe',
      minPlayers: 2,
      maxPlayers: 2,
      timePerTurn: 30,
      asyncTurns: false
    });

    // Game-specific settings
    this.difficulty = settings.difficulty || 'normal';

    // Register actions
    this.registerValidator('move', this._validateMove.bind(this));
    this.registerHandler('move', this._handleMove.bind(this));
  }

  /**
   * Setup game data
   * @protected
   */
  _setupGameData() {
    // Initialize 3x3 grid
    this.state.gameData = {
      board: Array(9).fill(null), // null, 'X', 'O'
      symbols: {
        [this.state.players[0].playerId]: 'X',
        [this.state.players[1].playerId]: 'O'
      },
      gameOver: false,
      draws: 0
    };
  }

  /**
   * Validate move
   * @private
   */
  _validateMove(playerId, payload) {
    const { position } = payload || {};

    if (typeof position !== 'number' || position < 0 || position > 8) {
      throw 'Invalid position (0-8)';
    }

    if (this.state.gameData.board[position] !== null) {
      throw 'Position already taken';
    }

    return true;
  }

  /**
   * Handle move
   * @private
   */
  _handleMove(playerId, payload) {
    const { position } = payload;
    const symbol = this.state.gameData.symbols[playerId];

    // Update board
    this.state.gameData.board[position] = symbol;

    // Check for winner
    const winner = this._checkWinner();
    if (winner) {
      this.state.players.find((p) => p.playerId === playerId).score = 1;
      this.endGame(playerId);
      return { endsTurn: true, winner: playerId };
    }

    // Check for tie
    if (this.state.gameData.board.every((cell) => cell !== null)) {
      this.state.gameData.draws++;
      this.endGame(null);
      return { endsTurn: true, tie: true };
    }

    return { endsTurn: true };
  }

  /**
   * Check for winner (0 = X wins, 1 = O wins, null = no winner)
   * @private
   */
  _checkWinner() {
    const board = this.state.gameData.board;
    const lines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6]
    ];

    for (const [a, b, c] of lines) {
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return board[a]; // 'X' or 'O'
      }
    }

    return null;
  }

  /**
   * Get board state
   * @returns {object}
   */
  getBoard() {
    return {
      board: this.state.gameData.board,
      currentPlayer: this.getCurrentPlayer()?.playerId,
      symbols: this.state.gameData.symbols
    };
  }
}
