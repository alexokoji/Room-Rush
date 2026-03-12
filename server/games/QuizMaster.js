/**
 * QuizMaster.js - Quiz/Trivia game
 */

import { GameEngine } from '../engines/GameEngine.js';

// Sample quiz questions
const QUIZ_QUESTIONS = [
  {
    id: 1,
    question: 'What is the capital of France?',
    options: ['London', 'Paris', 'Berlin', 'Madrid'],
    correct: 1
  },
  {
    id: 2,
    question: 'Which planet is closest to the Sun?',
    options: ['Venus', 'Mercury', 'Earth', 'Mars'],
    correct: 1
  },
  {
    id: 3,
    question: 'What is 2 + 2?',
    options: ['3', '4', '5', '6'],
    correct: 1
  },
  {
    id: 4,
    question: 'In what year did the Titanic sink?',
    options: ['1912', '1920', '1905', '1930'],
    correct: 0
  },
  {
    id: 5,
    question: 'Who wrote "Romeo and Juliet"?',
    options: ['Mark Twain', 'William Shakespeare', 'Jane Austen', 'Charles Dickens'],
    correct: 1
  }
];

export class QuizMaster extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Quiz Master',
      minPlayers: 1,
      maxPlayers: 4,
      timePerTurn: 15, // 15 seconds per question
      asyncTurns: true // All players answer simultaneously
    });

    this.questionCount = settings.questionCount || 5;
  }

  _setupGameData() {
    this.state.gameData = {
      currentQuestion: 0,
      totalQuestions: this.questionCount,
      questions: QUIZ_QUESTIONS.slice(0, this.questionCount),
      answers: {}, // playerId -> [answer indices]
      scores: {} // playerId -> points
    };

    this.state.players.forEach((p) => {
      this.state.gameData.answers[p.playerId] = [];
      this.state.gameData.scores[p.playerId] = 0;
    });
  }

  _registerActions() {
    this.registerValidator('answer', this._validateAnswer.bind(this));
    this.registerHandler('answer', this._handleAnswer.bind(this));
  }

  _validateAnswer(playerId, payload) {
    const { optionIndex } = payload || {};
    const question = this.state.gameData.questions[this.state.gameData.currentQuestion];

    if (typeof optionIndex !== 'number' || optionIndex < 0 || optionIndex >= question.options.length) {
      throw 'Invalid option';
    }

    if (this.state.gameData.answers[playerId].length > this.state.gameData.currentQuestion) {
      throw 'Already answered this question';
    }

    return true;
  }

  _handleAnswer(playerId, payload) {
    const { optionIndex } = payload;
    const question = this.state.gameData.questions[this.state.gameData.currentQuestion];

    this.state.gameData.answers[playerId].push(optionIndex);

    // Check if correct
    if (optionIndex === question.correct) {
      this.state.gameData.scores[playerId]++;
      const player = this.state.players.find((p) => p.playerId === playerId);
      if (player) player.score = this.state.gameData.scores[playerId];
    }

    // Check if all players answered
    const allAnswered = this.state.players.every((p) => this.state.gameData.answers[p.playerId].length > this.state.gameData.currentQuestion);

    if (allAnswered || this.state.gameData.currentQuestion === this.state.gameData.totalQuestions - 1) {
      // Move to next question or end game
      if (this.state.gameData.currentQuestion < this.state.gameData.totalQuestions - 1) {
        this.state.gameData.currentQuestion++;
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

  getCurrentQuestion() {
    return this.state.gameData.questions[this.state.gameData.currentQuestion] || null;
  }

  initialize(players) {
    super.initialize(players);
    this._registerActions();
  }
}
