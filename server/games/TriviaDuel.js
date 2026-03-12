/**
 * TriviaDuel.js - Real-time competitive trivia game
 */

import { GameEngine } from '../engines/GameEngine.js';

// Sample trivia questions
const TRIVIA_QUESTIONS = [
  {
    id: 1,
    question: 'What is the chemical symbol for gold?',
    options: ['GO', 'GD', 'AU', 'AG'],
    correct: 2
  },
  {
    id: 2,
    question: 'How many strings does a standard violin have?',
    options: ['4', '5', '6', '8'],
    correct: 0
  },
  {
    id: 3,
    question: 'What is the smallest country in the world?',
    options: ['Monaco', 'Liechtenstein', 'Vatican City', 'San Marino'],
    correct: 2
  },
  {
    id: 4,
    question: 'Who invented the telephone?',
    options: ['Nikola Tesla', 'Alexander Graham Bell', 'Thomas Edison', 'James Watt'],
    correct: 1
  },
  {
    id: 5,
    question: 'What is the largest desert in the world?',
    options: ['Kalahari', 'Sahara', 'Antarctic', 'Arctic'],
    correct: 2
  }
];

export class TriviaDuel extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Trivia Duel',
      minPlayers: 2,
      maxPlayers: 4,
      timePerTurn: 12, // 12 seconds per question
      asyncTurns: true // All players answer simultaneously
    });

    this.questionCount = settings.questionCount || 5;
  }

  _setupGameData() {
    this.state.gameData = {
      currentQuestion: 0,
      totalQuestions: this.questionCount,
      questions: TRIVIA_QUESTIONS.slice(0, this.questionCount),
      answers: {}, // playerId -> { answerTime, optionIndex }
      scores: {} // playerId -> points
    };

    this.state.players.forEach((p) => {
      this.state.gameData.answers[p.playerId] = null;
      this.state.gameData.scores[p.playerId] = 0;
    });

    this.questionStartTime = Date.now();
  }

  _registerActions() {
    this.registerValidator('answerQuestion', this._validateAnswerQuestion.bind(this));
    this.registerHandler('answerQuestion', this._handleAnswerQuestion.bind(this));
  }

  _validateAnswerQuestion(playerId, payload) {
    const { optionIndex } = payload || {};
    const question = this.state.gameData.questions[this.state.gameData.currentQuestion];

    if (typeof optionIndex !== 'number' || optionIndex < 0 || optionIndex >= question.options.length) {
      throw 'Invalid option';
    }

    if (this.state.gameData.answers[playerId] !== null) {
      throw 'Already answered this question';
    }

    return true;
  }

  _handleAnswerQuestion(playerId, payload) {
    const { optionIndex } = payload;
    const question = this.state.gameData.questions[this.state.gameData.currentQuestion];

    const answerTime = Date.now() - this.questionStartTime;

    this.state.gameData.answers[playerId] = {
      optionIndex,
      answerTime
    };

    // Check if correct (award points based on speed)
    if (optionIndex === question.correct) {
      const speedBonus = Math.max(0, 100 - Math.floor(answerTime / 50)); // Lose ~2 points per 100ms
      const points = 10 + speedBonus;
      this.state.gameData.scores[playerId] += points;
      const player = this.state.players.find((p) => p.playerId === playerId);
      if (player) player.score = this.state.gameData.scores[playerId];
    }

    // Check if all players answered or time expired
    const allAnswered = this.state.players.every((p) => this.state.gameData.answers[p.playerId] !== null);

    if (allAnswered) {
      // Move to next question or end game
      if (this.state.gameData.currentQuestion < this.state.gameData.totalQuestions - 1) {
        this.state.gameData.currentQuestion++;
        this.questionStartTime = Date.now();
        // Reset answers for next question
        this.state.players.forEach((p) => {
          this.state.gameData.answers[p.playerId] = null;
        });
      } else {
        // Find winner (highest score)
        let maxScore = -1;
        let winnerId = null;
        Object.entries(this.state.gameData.scores).forEach(([pId, score]) => {
          if (score > maxScore) {
            maxScore = score;
            winnerId = pId;
          }
        });
        this.endGame(winnerId);
      }
    }

    return { endsTurn: false };
  }

  _onTurnTimeout() {
    // Force move to next question
    if (this.state.gameData.currentQuestion < this.state.gameData.totalQuestions - 1) {
      this.state.gameData.currentQuestion++;
      this.questionStartTime = Date.now();
      // Reset answers for next question
      this.state.players.forEach((p) => {
        this.state.gameData.answers[p.playerId] = null;
      });
    } else {
      // Find winner
      let maxScore = -1;
      let winnerId = null;
      Object.entries(this.state.gameData.scores).forEach(([pId, score]) => {
        if (score > maxScore) {
          maxScore = score;
          winnerId = pId;
        }
      });
      this.endGame(winnerId);
    }
  }

  getCurrentQuestion() {
    return this.state.gameData.questions[this.state.gameData.currentQuestion] || null;
  }

  initialize(players) {
    super.initialize(players);
    this._registerActions();
  }
}
