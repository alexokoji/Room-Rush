/**
 * Hangman.js - Classic hangman word guessing game
 */

import { GameEngine } from '../engines/GameEngine.js';

const WORDS = ['javascript', 'hangman', 'programming', 'variable', 'function', 'algorithm', 'database', 'network'];

export class Hangman extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Hangman',
      minPlayers: 1,
      maxPlayers: 4,
      timePerTurn: 30,
      asyncTurns: false
    });
  }

  _setupGameData() {
    const word = WORDS[Math.floor(Math.random() * WORDS.length)];
    this.state.gameData = {
      word,
      guessed: new Set(),
      incorrect: new Set(),
      currentPlayer: 0,
      maxWrong: 6
    };

    this.state.players.forEach((p) => {
      p.score = 0;
    });
  }

  _registerActions() {
    this.registerValidator('guess', this._validateGuess.bind(this));
    this.registerHandler('guess', this._handleGuess.bind(this));
  }

  _validateGuess(playerId, payload) {
    const { letter } = payload || {};
    if (!letter || letter.length !== 1 || !/^[a-z]$/i.test(letter)) {
      throw 'Invalid letter';
    }
    return true;
  }

  _handleGuess(playerId, payload) {
    const { letter } = payload;
    const lowerLetter = letter.toLowerCase();

    if (this.state.gameData.guessed.has(lowerLetter) || this.state.gameData.incorrect.has(lowerLetter)) {
      return { endsTurn: false, result: { alreadyGuessed: true } };
    }

    const correct = this.state.gameData.word.includes(lowerLetter);

    if (correct) {
      this.state.gameData.guessed.add(lowerLetter);
      const player = this.state.players.find((p) => p.playerId === playerId);
      player.score += 10;

      // Check if word is complete
      const complete = this.state.gameData.word.split('').every((c) => this.state.gameData.guessed.has(c));
      if (complete) {
        this.endGame(playerId);
        return { endsTurn: true };
      }
    } else {
      this.state.gameData.incorrect.add(lowerLetter);

      // Check if too many wrong
      if (this.state.gameData.incorrect.size >= this.state.gameData.maxWrong) {
        this.endGame(null);
        return { endsTurn: true };
      }
    }

    this._nextTurn();
    return { endsTurn: true, result: { correct } };
  }

  initialize(players) {
    super.initialize(players);
    this._registerActions();
  }
}
