/**
 * QuickMath.js - Solve math problems quickly
 */

import { GameEngine } from '../engines/GameEngine.js';

export class QuickMath extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Quick Math',
      minPlayers: 1,
      maxPlayers: 4,
      timePerTurn: 30,
      asyncTurns: true
    });
  }

  _generateProblem() {
    const a = Math.floor(Math.random() * 100) + 1;
    const b = Math.floor(Math.random() * 100) + 1;
    const ops = ['+', '-', '*'];
    const op = ops[Math.floor(Math.random() * ops.length)];

    let answer = 0;
    if (op === '+') answer = a + b;
    else if (op === '-') answer = a - b;
    else answer = a * b;

    return { problem: `${a} ${op} ${b}`, answer };
  }

  _setupGameData() {
    const currentProblem = this._generateProblem();
    this.state.gameData = {
      currentProblem,
      problemsSolved: {},
      correctAnswers: {}
    };

    this.state.players.forEach((p) => {
      this.state.gameData.problemsSolved[p.playerId] = 0;
      this.state.gameData.correctAnswers[p.playerId] = 0;
      p.score = 0;
    });
  }

  _registerActions() {
    this.registerValidator('solve', this._validateSolve.bind(this));
    this.registerHandler('solve', this._handleSolve.bind(this));
  }

  _validateSolve(playerId, payload) {
    const { answer } = payload || {};
    if (typeof answer !== 'number') {
      throw 'Answer must be a number';
    }
    return true;
  }

  _handleSolve(playerId, payload) {
    const { answer } = payload;
    const correct = answer === this.state.gameData.currentProblem.answer;

    this.state.gameData.problemsSolved[playerId]++;

    if (correct) {
      this.state.gameData.correctAnswers[playerId]++;
      const player = this.state.players.find((p) => p.playerId === playerId);
      player.score = this.state.gameData.correctAnswers[playerId];
    }

    // Generate next problem
    this.state.gameData.currentProblem = this._generateProblem();

    if (this.state.gameData.problemsSolved[playerId] >= 10) {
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
