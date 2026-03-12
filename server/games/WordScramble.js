/**
 * WordScramble.js - Unscramble words game
 */

import { GameEngine } from '../engines/GameEngine.js';

const WORDS = [
  { word: 'javascript', scrambled: 'avjrpscait' },
  { word: 'computer', scrambled: 'moputcer' },
  { word: 'database', scrambled: 'asdteaba' },
  { word: 'network', scrambled: 'krowten' },
  { word: 'function', scrambled: 'nunctfio' },
  { word: 'algorithm', scrambled: 'mhtirogla' },
  { word: 'variable', scrambled: 'aviblera' },
  { word: 'boolean', scrambled: 'oanbole' },
  { word: 'integer', scrambled: 'regenti' },
  { word: 'string', scrambled: 'gnirts' }
];

export class WordScramble extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Word Scramble',
      minPlayers: 1,
      maxPlayers: 4,
      timePerTurn: 20,
      asyncTurns: true
    });
  }

  _setupGameData() {
    this.state.gameData = {
      wordIndex: 0,
      words: WORDS.sort(() => Math.random() - 0.5).slice(0, 5),
      answers: {},
      correct: {}
    };

    this.state.players.forEach((p) => {
      this.state.gameData.answers[p.playerId] = [];
      this.state.gameData.correct[p.playerId] = 0;
      p.score = 0;
    });
  }

  _registerActions() {
    this.registerValidator('answer', this._validateAnswer.bind(this));
    this.registerHandler('answer', this._handleAnswer.bind(this));
  }

  _validateAnswer(playerId, payload) {
    const { answer } = payload || {};
    if (typeof answer !== 'string' || answer.length === 0) {
      throw 'Invalid answer';
    }
    return true;
  }

  _handleAnswer(playerId, payload) {
    const { answer } = payload;
    const word = this.state.gameData.words[this.state.gameData.wordIndex];
    const correct = answer.toLowerCase() === word.word.toLowerCase();

    this.state.gameData.answers[playerId].push({ word: word.word, answer, correct });

    if (correct) {
      this.state.gameData.correct[playerId]++;
      const player = this.state.players.find((p) => p.playerId === playerId);
      player.score = this.state.gameData.correct[playerId] * 10;
    }

    // Check if all answered
    const allAnswered = this.state.players.every((p) => this.state.gameData.answers[p.playerId].length > this.state.gameData.wordIndex);

    if (allAnswered) {
      if (this.state.gameData.wordIndex < this.state.gameData.words.length - 1) {
        this.state.gameData.wordIndex++;
      } else {
        const winner = [...this.state.players].sort((a, b) => b.score - a.score)[0];
        this.endGame(winner.playerId);
      }
    }

    return { endsTurn: false, result: { correct } };
  }

  initialize(players) {
    super.initialize(players);
    this._registerActions();
  }
}
