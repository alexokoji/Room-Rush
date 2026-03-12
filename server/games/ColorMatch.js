/**
 * ColorMatch.js - Match colors quickly
 */

import { GameEngine } from '../engines/GameEngine.js';

const COLORS = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];

export class ColorMatch extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Color Match',
      minPlayers: 1,
      maxPlayers: 4,
      timePerTurn: 30,
      asyncTurns: true
    });
  }

  _generateChallenge() {
    const displayColor = COLORS[Math.floor(Math.random() * COLORS.length)];
    const correctColor = COLORS[Math.floor(Math.random() * COLORS.length)];
    return { display: displayColor, correct: correctColor };
  }

  _setupGameData() {
    this.state.gameData = {
      challenge: this._generateChallenge(),
      matches: {},
      mismatches: {}
    };

    this.state.players.forEach((p) => {
      this.state.gameData.matches[p.playerId] = 0;
      this.state.gameData.mismatches[p.playerId] = 0;
      p.score = 0;
    });
  }

  _registerActions() {
    this.registerValidator('answer', this._validateAnswer.bind(this));
    this.registerHandler('answer', this._handleAnswer.bind(this));
  }

  _validateAnswer(playerId, payload) {
    const { isMatch } = payload;
    if (typeof isMatch !== 'boolean') {
      throw 'Answer must be boolean';
    }
    return true;
  }

  _handleAnswer(playerId, payload) {
    const { isMatch } = payload;
    const challenge = this.state.gameData.challenge;
    const correct = (isMatch && challenge.display === challenge.correct) || (!isMatch && challenge.display !== challenge.correct);

    const player = this.state.players.find((p) => p.playerId === playerId);

    if (correct) {
      this.state.gameData.matches[playerId]++;
      player.score = this.state.gameData.matches[playerId];
    } else {
      this.state.gameData.mismatches[playerId]++;
    }

    if (this.state.gameData.mismatches[playerId] >= 3) {
      const winner = [...this.state.players].sort((a, b) => b.score - a.score)[0];
      this.endGame(winner.playerId);
    }

    this.state.gameData.challenge = this._generateChallenge();
    return { endsTurn: false, result: { correct } };
  }

  initialize(players) {
    super.initialize(players);
    this._registerActions();
  }
}
