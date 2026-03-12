/**
 * PatternMatch.js - Repeat the pattern game
 */

import { GameEngine } from '../engines/GameEngine.js';

export class PatternMatch extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Pattern Match',
      minPlayers: 1,
      maxPlayers: 1,
      timePerTurn: 30,
      asyncTurns: true
    });
  }

  _setupGameData() {
    this.state.gameData = {
      pattern: [Math.floor(Math.random() * 4)],
      playerPattern: {},
      round: 1
    };

    this.state.players.forEach((p) => {
      this.state.gameData.playerPattern[p.playerId] = [];
      p.score = 0;
    });
  }

  _registerActions() {
    this.registerValidator('press', this._validatePress.bind(this));
    this.registerHandler('press', this._handlePress.bind(this));
  }

  _validatePress(playerId, payload) {
    const { button } = payload || {};
    if (typeof button !== 'number' || button < 0 || button > 3) {
      throw 'Invalid button';
    }
    return true;
  }

  _handlePress(playerId, payload) {
    const { button } = payload;
    this.state.gameData.playerPattern[playerId].push(button);

    const patternIndex = this.state.gameData.playerPattern[playerId].length - 1;
    const correct = this.state.gameData.pattern[patternIndex] === button;

    const player = this.state.players.find((p) => p.playerId === playerId);

    if (!correct) {
      player.score = this.state.gameData.pattern.length - 1;
      this.endGame(playerId);
      return { endsTurn: false, result: { correct: false } };
    }

    if (this.state.gameData.playerPattern[playerId].length === this.state.gameData.pattern.length) {
      // Pattern completed, add new one
      this.state.gameData.pattern.push(Math.floor(Math.random() * 4));
      this.state.gameData.playerPattern[playerId] = [];
      player.score = this.state.gameData.pattern.length - 1;
    }

    return { endsTurn: false, result: { correct: true } };
  }

  initialize(players) {
    super.initialize(players);
    this._registerActions();
  }
}
