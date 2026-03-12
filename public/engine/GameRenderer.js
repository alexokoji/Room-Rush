/**
 * GameRenderer.js - Renders game-specific UI based on game type
 */

export class GameRenderer {
  constructor(gameState, gameName) {
    this.gameState = gameState;
    this.gameName = gameName;
  }

  render(container) {
    container.innerHTML = '';

    switch (this.gameName) {
      case 'Tic Tac Toe':
        this.renderTicTacToe(container);
        break;
      case 'Rock Paper Scissors':
        this.renderRockPaperScissors(container);
        break;
      case 'Memory Match':
        this.renderMemoryMatch(container);
        break;
      case 'Quiz Master':
        this.renderQuizMaster(container);
        break;
      case 'Trivia Duel':
        this.renderTriviaDuel(container);
        break;
      default:
        this.renderGeneric(container);
    }
  }

  renderTicTacToe(container) {
    const { gameData, currentPlayerIndex, players } = this.gameState;
    const board = gameData.board || Array(9).fill(null);
    const currentPlayer = players[currentPlayerIndex];

    const html = `
      <div class="tictactoe-game">
        <div class="game-board">
          <div class="board-grid">
            ${board.map((cell, idx) => `
              <button class="board-cell ${cell ? 'filled' : ''}" data-index="${idx}" onclick="window.dispatchEvent(new CustomEvent('gameAction', {detail: {action: 'move', payload: {position: ${idx}}}}))">
                <span class="cell-content">${cell || ''}</span>
              </button>
            `).join('')}
          </div>
        </div>
        <div class="game-info">
          <p>Current Player: <strong>${currentPlayer ? currentPlayer.nickname : 'Unknown'}</strong></p>
          <p>Turn: ${gameData.turn || 1} / 9</p>
        </div>
      </div>
    `;

    container.innerHTML = html;
    container.querySelectorAll('.board-cell.filled').forEach((cell) => {
      cell.disabled = true;
    });
  }

  renderRockPaperScissors(container) {
    const { gameData, currentPlayerIndex, players } = this.gameState;
    const round = gameData.round || 0;
    const maxRounds = gameData.maxRounds || 3;

    const choices = [
      { name: 'Rock', emoji: '✊', value: 'rock' },
      { name: 'Paper', emoji: '📄', value: 'paper' },
      { name: 'Scissors', emoji: '✌️', value: 'scissors' }
    ];

    const html = `
      <div class="rps-game">
        <div class="rps-header">
          <h2>Round ${round + 1} of ${maxRounds}</h2>
          <div class="score-board">
            ${players.map((p) => `
              <div class="player-score">
                <strong>${p.nickname}</strong>
                <span>${p.score || 0}</span>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="rps-choices">
          ${choices.map((c) => `
            <button class="rps-choice" onclick="window.dispatchEvent(new CustomEvent('gameAction', {detail: {action: 'play', payload: {choice: '${c.value}'}}}))">
              <div class="choice-emoji">${c.emoji}</div>
              <div class="choice-name">${c.name}</div>
            </button>
          `).join('')}
        </div>
        <div class="rps-result">
          ${gameData.lastRoundResult ? `
            <p class="result-text">${gameData.lastRoundResult}</p>
          ` : '<p class="waiting">Waiting for players...</p>'}
        </div>
      </div>
    `;

    container.innerHTML = html;
  }

  renderMemoryMatch(container) {
    const { gameData, currentPlayerIndex, players } = this.gameState;
    const cards = gameData.cards || [];
    const revealed = gameData.revealed || {};
    const matched = gameData.matched || {};
    const gridSize = Math.sqrt(cards.length);

    const html = `
      <div class="memory-game">
        <div class="memory-header">
          <h2>Memory Match</h2>
          <div class="memory-scores">
            ${players.map((p) => `
              <div class="player-score ${currentPlayerIndex === players.indexOf(p) ? 'active' : ''}">
                <strong>${p.nickname}</strong>
                <span>${p.score || 0} pairs</span>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="memory-grid" style="grid-template-columns: repeat(${gridSize}, 1fr)">
          ${cards.map((card, idx) => {
            const isRevealed = revealed[idx];
            const isMatched = matched[idx];
            return `
              <button class="memory-card ${isRevealed || isMatched ? 'revealed' : ''} ${isMatched ? 'matched' : ''}"
                      onclick="window.dispatchEvent(new CustomEvent('gameAction', {detail: {action: 'flip', payload: {cardIndex: ${idx}}}}))">
                <div class="card-front">?</div>
                <div class="card-back">${isRevealed || isMatched ? '🎨' : ''}</div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    container.innerHTML = html;
    container.querySelectorAll('.memory-card.matched').forEach((card) => {
      card.disabled = true;
    });
  }

  renderQuizMaster(container) {
    const { gameData, currentPlayerIndex, players } = this.gameState;
    const question = gameData.questions[gameData.currentQuestion];
    const answered = gameData.answers;

    if (!question) {
      container.innerHTML = '<p>Loading question...</p>';
      return;
    }

    const html = `
      <div class="quiz-game">
        <div class="quiz-header">
          <h2>Quiz Master</h2>
          <div class="progress">Question ${gameData.currentQuestion + 1} / ${gameData.totalQuestions}</div>
        </div>
        <div class="question-display">
          <h3>${question.question}</h3>
        </div>
        <div class="options-grid">
          ${question.options.map((option, idx) => `
            <button class="option-btn ${answered[players[currentPlayerIndex]?.playerId] === idx ? 'selected' : ''}"
                    onclick="window.dispatchEvent(new CustomEvent('gameAction', {detail: {action: 'answer', payload: {optionIndex: ${idx}}}}))">
              ${option}
            </button>
          `).join('')}
        </div>
        <div class="score-board">
          ${players.map((p) => `
            <div class="player-score">
              <strong>${p.nickname}</strong>
              <span>${p.score || 0}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    container.innerHTML = html;
  }

  renderTriviaDuel(container) {
    const { gameData, currentPlayerIndex, players } = this.gameState;
    const question = gameData.questions[gameData.currentQuestion];
    const answered = gameData.answers || {};

    if (!question) {
      container.innerHTML = '<p>Loading question...</p>';
      return;
    }

    const html = `
      <div class="trivia-game">
        <div class="trivia-header">
          <h2>Trivia Duel</h2>
          <div class="progress">Q${gameData.currentQuestion + 1}/${gameData.totalQuestions}</div>
        </div>
        <div class="question-display">
          <h3>${question.question}</h3>
        </div>
        <div class="options-grid">
          ${question.options.map((option, idx) => {
            const currentPlayerId = players[currentPlayerIndex]?.playerId;
            const hasAnswered = answered[currentPlayerId];
            return `
              <button class="option-btn ${hasAnswered?.optionIndex === idx ? 'selected' : ''}"
                      onclick="window.dispatchEvent(new CustomEvent('gameAction', {detail: {action: 'answerQuestion', payload: {optionIndex: ${idx}}}}))">
                ${option}
              </button>
            `;
          }).join('')}
        </div>
        <div class="score-board">
          ${players.map((p) => `
            <div class="player-score">
              <strong>${p.nickname}</strong>
              <span>${p.score || 0}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    container.innerHTML = html;
  }

  renderGeneric(container) {
    container.innerHTML = `
      <div class="generic-game">
        <h2>${this.gameName}</h2>
        <pre>${JSON.stringify(this.gameState, null, 2)}</pre>
      </div>
    `;
  }
}
