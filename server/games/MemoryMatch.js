/**
 * MemoryMatch.js - Memory/Matching card game
 */

import { GameEngine } from '../engines/GameEngine.js';

export class MemoryMatch extends GameEngine {
  constructor(settings = {}) {
    super({
      name: 'Memory Match',
      minPlayers: 1,
      maxPlayers: 4,
      timePerTurn: 60,
      asyncTurns: false
    });

    this.gridSize = settings.gridSize || 4; // 4x4 = 16 cards
  }

  _setupGameData() {
    // Create card pairs
    const pairs = this.gridSize * this.gridSize / 2;
    const cards = [];
    for (let i = 0; i < pairs; i++) {
      cards.push(i, i); // Duplicate each number
    }

    // Shuffle cards
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }

    this.state.gameData = {
      cards, // Shuffled card IDs
      revealed: Array(cards.length).fill(false), // Which cards are face-up
      matched: Array(cards.length).fill(false), // Which pairs are matched
      lastFlipped: [], // Last 2 flipped card indices
      matches: {}, // playerId -> number of matched pairs
    };

    // Initialize match counters
    this.state.players.forEach((p) => {
      this.state.gameData.matches[p.playerId] = 0;
    });
  }

  _registerActions() {
    this.registerValidator('flip', this._validateFlip.bind(this));
    this.registerHandler('flip', this._handleFlip.bind(this));
  }

  _validateFlip(playerId, payload) {
    const { cardIndex } = payload || {};
    if (typeof cardIndex !== 'number' || cardIndex < 0 || cardIndex >= this.state.gameData.cards.length) {
      throw 'Invalid card index';
    }
    if (this.state.gameData.matched[cardIndex]) {
      throw 'Card already matched';
    }
    if (this.state.gameData.revealed[cardIndex]) {
      throw 'Card already revealed';
    }
    return true;
  }

  _handleFlip(playerId, payload) {
    const { cardIndex } = payload;
    this.state.gameData.revealed[cardIndex] = true;
    this.state.gameData.lastFlipped.push(cardIndex);

    // If 2 cards flipped, check for match
    if (this.state.gameData.lastFlipped.length === 2) {
      const [idx1, idx2] = this.state.gameData.lastFlipped;
      const match = this.state.gameData.cards[idx1] === this.state.gameData.cards[idx2];

      if (match) {
        this.state.gameData.matched[idx1] = true;
        this.state.gameData.matched[idx2] = true;
        this.state.gameData.matches[playerId]++;
        const player = this.state.players.find((p) => p.playerId === playerId);
        if (player) player.score = this.state.gameData.matches[playerId];

        // Check for game over
        if (this.state.gameData.matched.every((m) => m)) {
          // Find winner (most matches)
          let maxMatches = 0;
          let winnerId = null;
          Object.entries(this.state.gameData.matches).forEach(([pId, count]) => {
            if (count > maxMatches) {
              maxMatches = count;
              winnerId = pId;
            }
          });
          this.endGame(winnerId);
        }
      }

      // Clear flip
      setTimeout(() => {
        if (!match) {
          this.state.gameData.revealed[idx1] = false;
          this.state.gameData.revealed[idx2] = false;
        }
        this.state.gameData.lastFlipped = [];
      }, 1000);
    }

    return { endsTurn: false };
  }

  initialize(players) {
    super.initialize(players);
    this._registerActions();
  }
}
