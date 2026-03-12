/**
 * RockPaperScissors.js - Rock Paper Scissors game
 */

import { GameEngine } from '../engines/GameEngine.js';

export class RockPaperScissors extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Rock Paper Scissors',
      minPlayers: 2,
      maxPlayers: 2,
      timePerTurn: 20,
      asyncTurns: true // Both players submit simultaneously
    });

    this.roundsToWin = settings.roundsToWin || 3;
  }

  _setupGameData() {
    this.state.gameData = {
      currentRound: 1,
      roundsToWin: this.roundsToWin,
      choices: {}, // playerId -> 'rock' | 'paper' | 'scissors'
      results: [] // Array of round results
    };
  }

  _registerActions() {
    this.registerValidator('play', this._validatePlay.bind(this));
    this.registerHandler('play', this._handlePlay.bind(this));
  }

  _validatePlay(playerId, payload) {
    const { choice } = payload || {};
    if (!['rock', 'paper', 'scissors'].includes(choice)) {
      throw 'Invalid choice';
    }
    if (this.state.gameData.choices[playerId]) {
      throw 'Already played this round';
    }
    return true;
  }

  _handlePlay(playerId, payload) {
    const { choice } = payload;
    this.state.gameData.choices[playerId] = choice;

    // Check if both players have played
    const choiceCount = Object.keys(this.state.gameData.choices).length;
    if (choiceCount === this.state.players.length) {
      this._resolveRound();
    }

    return { endsTurn: false };
  }

  _resolveRound() {
    const [p1, p2] = this.state.players;
    const c1 = this.state.gameData.choices[p1.playerId];
    const c2 = this.state.gameData.choices[p2.playerId];

    let winner = null;
    if (c1 === c2) {
      winner = null; // Draw
    } else if (
      (c1 === 'rock' && c2 === 'scissors') ||
      (c1 === 'paper' && c2 === 'rock') ||
      (c1 === 'scissors' && c2 === 'paper')
    ) {
      winner = p1.playerId;
      p1.score++;
    } else {
      winner = p2.playerId;
      p2.score++;
    }

    this.state.gameData.results.push({
      round: this.state.gameData.currentRound,
      choices: { [p1.playerId]: c1, [p2.playerId]: c2 },
      winner
    });

    // Check for match winner
    if (p1.score >= this.roundsToWin || p2.score >= this.roundsToWin) {
      const matchWinner = p1.score >= this.roundsToWin ? p1.playerId : p2.playerId;
      this.endGame(matchWinner);
    } else {
      // Reset for next round
      this.state.gameData.currentRound++;
      this.state.gameData.choices = {};
      this.state.round++;
    }
  }

  initialize(players) {
    super.initialize(players);
    this._registerActions();
  }
}
