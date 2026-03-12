/**
 * ScoreTracker.js - Match results and player statistics tracking
 */

export class ScoreTracker {
  constructor() {
    this.matches = new Map(); // roomId -> match
  }

  /**
   * Create match record
   * @param {string} roomId - Room ID
   * @param {string} gameName - Game name
   * @param {array} players - Player list
   */
  createMatch(roomId, gameName, players) {
    const match = {
      roomId,
      gameName,
      startedAt: new Date(),
      endedAt: null,
      duration: 0,
      winner: null,
      players: players.map((p) => ({
        playerId: p.playerId,
        nickname: p.nickname,
        score: 0,
        place: null,
        stats: {}
      }))
    };

    this.matches.set(roomId, match);
    return match;
  }

  /**
   * Record player score
   * @param {string} roomId - Room ID
   * @param {string} playerId - Player ID
   * @param {number} score - Score
   */
  recordScore(roomId, playerId, score) {
    const match = this.matches.get(roomId);
    if (!match) return;

    const player = match.players.find((p) => p.playerId === playerId);
    if (player) {
      player.score = score;
    }
  }

  /**
   * Record player stat (kills, blocks, etc.)
   * @param {string} roomId - Room ID
   * @param {string} playerId - Player ID
   * @param {string} statName - Stat key
   * @param {number} value - Stat value
   */
  recordStat(roomId, playerId, statName, value) {
    const match = this.matches.get(roomId);
    if (!match) return;

    const player = match.players.find((p) => p.playerId === playerId);
    if (player) {
      player.stats[statName] = value;
    }
  }

  /**
   * Finalize match with results
   * @param {string} roomId - Room ID
   * @param {string|null} winnerId - Winner ID (null = tie)
   * @returns {object} - Final results
   */
  finalizeMatch(roomId, winnerId = null) {
    const match = this.matches.get(roomId);
    if (!match) return null;

    // Calculate placement
    const sorted = [...match.players].sort((a, b) => b.score - a.score);
    sorted.forEach((p, idx) => {
      p.place = idx + 1;
    });

    match.endedAt = new Date();
    match.duration = match.endedAt - match.startedAt;
    match.winner = winnerId;

    return match;
  }

  /**
   * Get match results
   * @param {string} roomId - Room ID
   * @returns {object|null}
   */
  getResults(roomId) {
    return this.matches.get(roomId) || null;
  }

  /**
   * Delete match
   * @param {string} roomId - Room ID
   */
  deleteMatch(roomId) {
    this.matches.delete(roomId);
  }

  /**
   * Get player stats across matches
   * @param {string} playerId - Player ID
   * @returns {object} - Aggregated stats
   */
  getPlayerStats(playerId) {
    const matches = Array.from(this.matches.values()).filter((m) =>
      m.players.some((p) => p.playerId === playerId)
    );

    const stats = {
      totalMatches: matches.length,
      wins: 0,
      losses: 0,
      ties: 0,
      totalScore: 0,
      avgScore: 0,
      byGame: {}
    };

    matches.forEach((match) => {
      const player = match.players.find((p) => p.playerId === playerId);
      if (!player) return;

      stats.totalScore += player.score || 0;

      if (match.winner === playerId) stats.wins++;
      else if (match.winner === null && player.place === 1) stats.ties++;
      else stats.losses++;

      // Per-game stats
      if (!stats.byGame[match.gameName]) {
        stats.byGame[match.gameName] = { played: 0, won: 0 };
      }
      stats.byGame[match.gameName].played++;
      if (match.winner === playerId) stats.byGame[match.gameName].won++;
    });

    stats.avgScore = stats.totalMatches > 0 ? Math.round(stats.totalScore / stats.totalMatches) : 0;

    return stats;
  }
}

// Export singleton
export const scoreTracker = new ScoreTracker();
