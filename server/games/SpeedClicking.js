/**
 * SpeedClicking.js - Click as fast as you can
 */

import { GameEngine } from '../engines/GameEngine.js';

export class SpeedClicking extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Speed Clicking',
      minPlayers: 1,
      maxPlayers: 4,
      timePerTurn: 30,
      asyncTurns: true
    });
  }

  _setupGameData() {
    this.state.gameData = {
      clicks: {}
    };

    this.state.players.forEach((p) => {
      this.state.gameData.clicks[p.playerId] = 0;
      p.score = 0;
    });
  }

  _registerActions() {
    this.registerValidator('click', () => true);
    this.registerHandler('click', this._handleClick.bind(this));
  }

  _handleClick(playerId, payload) {
    this.state.gameData.clicks[playerId]++;
    const player = this.state.players.find((p) => p.playerId === playerId);
    player.score = this.state.gameData.clicks[playerId];

    return { endsTurn: false };
  }

  _onTurnTimeout() {
    const winner = [...this.state.players].sort((a, b) => b.score - a.score)[0];
    this.endGame(winner.playerId);
  }

  initialize(players) {
    super.initialize(players);
    this._registerActions();
  }
}
