/**
 * HigherLower.js - "Higher or Lower" card guessing game
 */

import { GameEngine } from '../engines/GameEngine.js';

const CARDS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export class HigherLower extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Higher or Lower',
      minPlayers: 1,
      maxPlayers: 4,
      timePerTurn: 15,
      asyncTurns: true
    });
  }

  _setupGameData() {
    this.state.gameData = {
      currentCard: null,
      nextCard: null,
      streak: {},
      gameActive: true
    };

    this.state.players.forEach((p) => {
      this.state.gameData.streak[p.playerId] = 0;
      p.score = 0;
    });

    this.state.gameData.currentCard = CARDS[Math.floor(Math.random() * CARDS.length)];
  }

  _registerActions() {
    this.registerValidator('guess', this._validateGuess.bind(this));
    this.registerHandler('guess', this._handleGuess.bind(this));
  }

  _validateGuess(playerId, payload) {
    const { guess } = payload || {};
    if (!['higher', 'lower', 'equal'].includes(guess)) {
      throw 'Invalid guess';
    }
    return true;
  }

  _handleGuess(playerId, payload) {
    const { guess } = payload;
    this.state.gameData.nextCard = CARDS[Math.floor(Math.random() * CARDS.length)];

    let correct = false;
    if (guess === 'higher' && this.state.gameData.nextCard > this.state.gameData.currentCard) correct = true;
    if (guess === 'lower' && this.state.gameData.nextCard < this.state.gameData.currentCard) correct = true;
    if (guess === 'equal' && this.state.gameData.nextCard === this.state.gameData.currentCard) correct = true;

    const player = this.state.players.find((p) => p.playerId === playerId);

    if (correct) {
      this.state.gameData.streak[playerId]++;
      player.score += this.state.gameData.streak[playerId];
    } else {
      this.state.gameData.streak[playerId] = 0;
    }

    this.state.gameData.currentCard = this.state.gameData.nextCard;

    // Game ends after 10 rounds per player or 60 seconds
    const totalGuesses = Object.values(this.state.gameData.streak).reduce((a, b) => a + b, 0);
    if (totalGuesses >= 50) {
      const winner = [...this.state.players].sort((a, b) => b.score - a.score)[0];
      this.endGame(winner.playerId);
    }

    return { endsTurn: false, result: { correct } };
  }

  initialize(players) {
    super.initialize(players);
    this._registerActions();
  }
}
