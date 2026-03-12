/**
 * CoinFlip.js - Coin flipping/guessing game
 */

import { GameEngine } from '../engines/GameEngine.js';

export class CoinFlip extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Coin Flip',
      minPlayers: 1,
      maxPlayers: 4,
      timePerTurn: 10,
      asyncTurns: true
    });
  }

  _setupGameData() {
    this.state.gameData = {
      round: 1,
      maxRounds: 10,
      guesses: {},
      results: {}
    };

    this.state.players.forEach((p) => {
      this.state.gameData.guesses[p.playerId] = [];
      this.state.gameData.results[p.playerId] = 0;
      p.score = 0;
    });
  }

  _registerActions() {
    this.registerValidator('guess', this._validateGuess.bind(this));
    this.registerHandler('guess', this._handleGuess.bind(this));
  }

  _validateGuess(playerId, payload) {
    const { guess } = payload || {};
    if (!['heads', 'tails'].includes(guess)) {
      throw 'Must guess heads or tails';
    }
    return true;
  }

  _handleGuess(playerId, payload) {
    const { guess } = payload;
    const flip = Math.random() > 0.5 ? 'heads' : 'tails';
    const correct = guess === flip;

    this.state.gameData.guesses[playerId].push(guess);
    this.state.gameData.results[playerId] += correct ? 1 : 0;

    const player = this.state.players.find((p) => p.playerId === playerId);
    player.score = this.state.gameData.results[playerId];

    const allGuessed = this.state.players.every((p) => this.state.gameData.guesses[p.playerId].length >= this.state.gameData.round);

    if (allGuessed || this.state.gameData.round >= this.state.gameData.maxRounds) {
      const winner = [...this.state.players].sort((a, b) => b.score - a.score)[0];
      this.endGame(winner.playerId);
    } else if (this.state.gameData.guesses[playerId].length >= this.state.gameData.round) {
      // Player done with this round, wait for others
    }

    return { endsTurn: false, result: { flip, correct } };
  }

  initialize(players) {
    super.initialize(players);
    this._registerActions();
  }
}
