/**
 * NumberMemory.js - Remember numbers in sequence
 */

import { GameEngine } from '../engines/GameEngine.js';

export class NumberMemory extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Number Memory',
      minPlayers: 1,
      maxPlayers: 1,
      timePerTurn: 45,
      asyncTurns: true
    });
  }

  _setupGameData() {
    this.state.gameData = {
      sequence: [],
      playerSequence: {},
      level: 1,
      maxLevels: 20
    };

    this.state.players.forEach((p) => {
      this.state.gameData.playerSequence[p.playerId] = [];
      p.score = 0;
    });

    // Generate initial sequence
    this._addToSequence();
  }

  _addToSequence() {
    this.state.gameData.sequence.push(Math.floor(Math.random() * 10));
  }

  _registerActions() {
    this.registerValidator('guess', this._validateGuess.bind(this));
    this.registerHandler('guess', this._handleGuess.bind(this));
  }

  _validateGuess(playerId, payload) {
    const { digit } = payload || {};
    if (typeof digit !== 'number' || digit < 0 || digit > 9) {
      throw 'Invalid digit';
    }
    return true;
  }

  _handleGuess(playerId, payload) {
    const { digit } = payload;
    this.state.gameData.playerSequence[playerId].push(digit);

    const index = this.state.gameData.playerSequence[playerId].length - 1;
    const correct = this.state.gameData.sequence[index] === digit;

    const player = this.state.players.find((p) => p.playerId === playerId);

    if (!correct) {
      player.score = this.state.gameData.level;
      this.endGame(playerId);
      return { endsTurn: false, result: { correct: false } };
    }

    if (this.state.gameData.playerSequence[playerId].length === this.state.gameData.sequence.length) {
      if (this.state.gameData.level >= this.state.gameData.maxLevels) {
        this.endGame(playerId);
      } else {
        this.state.gameData.level++;
        this._addToSequence();
        this.state.gameData.playerSequence[playerId] = [];
        player.score = this.state.gameData.level;
      }
    }

    return { endsTurn: false, result: { correct: true } };
  }

  initialize(players) {
    super.initialize(players);
    this._registerActions();
  }
}
