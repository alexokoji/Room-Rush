/**
 * NumberGuess.js - Guess the number game
 */

import { GameEngine } from '../engines/GameEngine.js';

export class NumberGuess extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Number Guess',
      minPlayers: 1,
      maxPlayers: 4,
      timePerTurn: 30,
      asyncTurns: false
    });
  }

  _setupGameData() {
    this.state.gameData = {
      secretNumber: Math.floor(Math.random() * 100) + 1,
      guesses: {},
      maxGuesses: 10
    };

    this.state.players.forEach((p) => {
      this.state.gameData.guesses[p.playerId] = [];
      p.score = 100;
    });
  }

  _registerActions() {
    this.registerValidator('guess', this._validateGuess.bind(this));
    this.registerHandler('guess', this._handleGuess.bind(this));
  }

  _validateGuess(playerId, payload) {
    const { number } = payload || {};
    if (typeof number !== 'number' || number < 1 || number > 100) {
      throw 'Number must be between 1 and 100';
    }
    return true;
  }

  _handleGuess(playerId, payload) {
    const { number } = payload;
    this.state.gameData.guesses[playerId].push(number);

    const player = this.state.players.find((p) => p.playerId === playerId);
    player.score = Math.max(0, 100 - this.state.gameData.guesses[playerId].length * 10);

    if (number === this.state.gameData.secretNumber) {
      this.endGame(playerId);
      return { endsTurn: true, result: { correct: true } };
    }

    if (this.state.gameData.guesses[playerId].length >= this.state.gameData.maxGuesses) {
      this.endGame(null);
      return { endsTurn: true, result: { outOfGuesses: true } };
    }

    return { endsTurn: false, result: { hint: number < this.state.gameData.secretNumber ? 'too_low' : 'too_high' } };
  }

  initialize(players) {
    super.initialize(players);
    this._registerActions();
  }
}
