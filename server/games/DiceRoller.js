/**
 * DiceRoller.js - Simple dice rolling game
 */

import { GameEngine } from '../engines/GameEngine.js';

export class DiceRoller extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Dice Roller',
      minPlayers: 2,
      maxPlayers: 4,
      timePerTurn: 20,
      asyncTurns: false
    });
  }

  _setupGameData() {
    this.state.gameData = {
      rolls: {},
      round: 1,
      maxRounds: 5
    };

    this.state.players.forEach((p) => {
      this.state.gameData.rolls[p.playerId] = [];
      p.score = 0;
    });
  }

  _registerActions() {
    this.registerValidator('roll', this._validateRoll.bind(this));
    this.registerHandler('roll', this._handleRoll.bind(this));
  }

  _validateRoll(playerId, payload) {
    return true;
  }

  _handleRoll(playerId, payload) {
    const rollValue = Math.floor(Math.random() * 6) + 1;
    this.state.gameData.rolls[playerId].push(rollValue);

    const player = this.state.players.find((p) => p.playerId === playerId);
    if (player) {
      player.score += rollValue;
    }

    // Check if round is complete
    const allRolled = this.state.players.every((p) => this.state.gameData.rolls[p.playerId].length > this.state.gameData.round - 1);

    if (allRolled) {
      if (this.state.gameData.round >= this.state.gameData.maxRounds) {
        const winner = [...this.state.players].sort((a, b) => b.score - a.score)[0];
        this.endGame(winner.playerId);
      } else {
        this.state.gameData.round++;
        this._nextTurn();
      }
    }

    return { endsTurn: true };
  }

  initialize(players) {
    super.initialize(players);
    this._registerActions();
  }
}
