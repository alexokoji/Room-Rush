/**
 * ReactionTest.js - Test reaction time
 */

import { GameEngine } from '../engines/GameEngine.js';

export class ReactionTest extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Reaction Test',
      minPlayers: 1,
      maxPlayers: 4,
      timePerTurn: 60,
      asyncTurns: true
    });
  }

  _setupGameData() {
    this.state.gameData = {
      testStartTimes: {},
      reactions: {},
      testCount: {}
    };

    this.state.players.forEach((p) => {
      this.state.gameData.reactions[p.playerId] = [];
      this.state.gameData.testCount[p.playerId] = 0;
      p.score = 0;
    });
  }

  _registerActions() {
    this.registerValidator('startTest', () => true);
    this.registerHandler('startTest', this._handleStartTest.bind(this));
    this.registerValidator('react', this._validateReact.bind(this));
    this.registerHandler('react', this._handleReact.bind(this));
  }

  _handleStartTest(playerId, payload) {
    const player = this.state.players.find((p) => p.playerId === playerId);
    if (!this.state.gameData.testStartTimes[playerId]) {
      this.state.gameData.testStartTimes[playerId] = Date.now();
      this.state.gameData.testCount[playerId]++;
      return { endsTurn: false, result: { ready: true } };
    }

    if (this.state.gameData.testCount[playerId] > 5) {
      const avgReaction = this.state.gameData.reactions[playerId].reduce((a, b) => a + b, 0) / this.state.gameData.reactions[playerId].length;
      player.score = Math.round(1000 / avgReaction);
      this.endGame(playerId);
      return { endsTurn: false };
    }

    return { endsTurn: false, result: { ready: false } };
  }

  _validateReact(playerId, payload) {
    return true;
  }

  _handleReact(playerId, payload) {
    if (this.state.gameData.testStartTimes[playerId]) {
      const reactionTime = Date.now() - this.state.gameData.testStartTimes[playerId];
      this.state.gameData.reactions[playerId].push(reactionTime);
      delete this.state.gameData.testStartTimes[playerId];

      const player = this.state.players.find((p) => p.playerId === playerId);
      const avgReaction = this.state.gameData.reactions[playerId].reduce((a, b) => a + b, 0) / this.state.gameData.reactions[playerId].length;
      player.score = Math.round(avgReaction);

      if (this.state.gameData.testCount[playerId] >= 5) {
        this.endGame(playerId);
      }

      return { endsTurn: false, result: { reactionTime } };
    }

    return { endsTurn: false, result: { error: 'Test not started' } };
  }

  initialize(players) {
    super.initialize(players);
    this._registerActions();
  }
}
