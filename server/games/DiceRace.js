/**
 * DiceRace.js - Race to reach target score with dice
 */

import { GameEngine } from '../engines/GameEngine.js';

export class DiceRace extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Dice Race',
      minPlayers: 2,
      maxPlayers: 4,
      timePerTurn: 20,
      asyncTurns: false
    });
  }

  _setupGameData() {
    this.state.gameData = {
      targetScore: 50,
      diceRolls: {}
    };

    this.state.players.forEach((p) => {
      this.state.gameData.diceRolls[p.playerId] = [];
      p.score = 0;
    });
  }

  _registerActions() {
    this.registerValidator('roll', () => true);
    this.registerHandler('roll', this._handleRoll.bind(this));
  }

  _handleRoll(playerId, payload) {
    const roll1 = Math.floor(Math.random() * 6) + 1;
    const roll2 = Math.floor(Math.random() * 6) + 1;
    const total = roll1 + roll2;

    this.state.gameData.diceRolls[playerId].push(total);

    const player = this.state.players.find((p) => p.playerId === playerId);
    player.score += total;

    let endGame = false;
    let winnerId = null;

    if (player.score >= this.state.gameData.targetScore) {
      endGame = true;
      winnerId = playerId;
    } else if (total === 2 || total === 12) {
      // Snake eyes or boxcars - lose all points
      player.score = 0;
    }

    if (endGame) {
      this.endGame(winnerId);
    } else {
      this._nextTurn();
    }

    return { endsTurn: true, result: { roll1, roll2, total } };
  }

  initialize(players) {
    super.initialize(players);
    this._registerActions();
  }
}
