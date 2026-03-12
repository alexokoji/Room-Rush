/**
 * leaderboards.js - Leaderboard and statistics endpoints
 */

import express from 'express';
import { scoreTracker } from '../engines/ScoreTracker.js';
import { getDb } from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/leaderboards/global
 * Get global leaderboard across all games and time periods
 */
router.get('/global', (req, res) => {
  try {
    const { game, period, limit = 50 } = req.query;

    // Get all matches from database
    const db = getDb();
    const matches = Array.from(db.collection('matches')?.find({}).toArray?.() || []);

    // Filter by game if specified
    let filtered = game ? matches.filter((m) => m.gameName === game) : matches;

    // Filter by period if specified
    if (period) {
      const now = new Date();
      let startDate;

      if (period === 'day') {
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      } else if (period === 'week') {
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (period === 'month') {
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      }
      // period === 'all' has no filter

      if (startDate) {
        filtered = filtered.filter((m) => new Date(m.endedAt || m.startedAt) >= startDate);
      }
    }

    // Aggregate player stats
    const playerStats = {};

    filtered.forEach((match) => {
      match.players?.forEach((player) => {
        if (!playerStats[player.playerId]) {
          playerStats[player.playerId] = {
            playerId: player.playerId,
            nickname: player.nickname,
            wins: 0,
            losses: 0,
            totalScore: 0,
            matchCount: 0
          };
        }

        playerStats[player.playerId].totalScore += player.score || 0;
        playerStats[player.playerId].matchCount++;

        if (match.winner === player.playerId) {
          playerStats[player.playerId].wins++;
        } else if (match.winner !== null) {
          playerStats[player.playerId].losses++;
        }
      });
    });

    // Sort by wins, then average score
    const leaderboard = Object.values(playerStats)
      .map((p) => ({
        ...p,
        winRate: p.matchCount > 0 ? Math.round((p.wins / p.matchCount) * 100) : 0,
        avgScore: p.matchCount > 0 ? Math.round(p.totalScore / p.matchCount) : 0
      }))
      .sort((a, b) => b.wins - a.wins || b.avgScore - a.avgScore)
      .slice(0, parseInt(limit));

    res.json({
      leaderboard,
      period: period || 'all',
      game: game || 'all',
      total: leaderboard.length
    });
  } catch (err) {
    console.error('Leaderboard error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/leaderboards/games/:gameName
 * Get leaderboard for a specific game
 */
router.get('/games/:gameName', (req, res) => {
  try {
    const { gameName } = req.params;
    const { period, limit = 50 } = req.query;

    // Get all matches from ScoreTracker (in-memory)
    const matches = Array.from(scoreTracker.matches.values());
    let filtered = matches.filter((m) => m.gameName === gameName);

    // Filter by period if specified
    if (period) {
      const now = new Date();
      let startDate;

      if (period === 'day') {
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      } else if (period === 'week') {
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (period === 'month') {
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      }

      if (startDate) {
        filtered = filtered.filter((m) => new Date(m.endedAt || m.startedAt) >= startDate);
      }
    }

    // Aggregate player stats for this game
    const playerStats = {};

    filtered.forEach((match) => {
      match.players?.forEach((player) => {
        if (!playerStats[player.playerId]) {
          playerStats[player.playerId] = {
            playerId: player.playerId,
            nickname: player.nickname,
            wins: 0,
            losses: 0,
            totalScore: 0,
            matchCount: 0
          };
        }

        playerStats[player.playerId].totalScore += player.score || 0;
        playerStats[player.playerId].matchCount++;

        if (match.winner === player.playerId) {
          playerStats[player.playerId].wins++;
        } else if (match.winner !== null) {
          playerStats[player.playerId].losses++;
        }
      });
    });

    // Sort by wins, then average score
    const leaderboard = Object.values(playerStats)
      .map((p) => ({
        ...p,
        winRate: p.matchCount > 0 ? Math.round((p.wins / p.matchCount) * 100) : 0,
        avgScore: p.matchCount > 0 ? Math.round(p.totalScore / p.matchCount) : 0
      }))
      .sort((a, b) => b.wins - a.wins || b.avgScore - a.avgScore)
      .slice(0, parseInt(limit));

    res.json({
      leaderboard,
      game: gameName,
      period: period || 'all',
      total: leaderboard.length
    });
  } catch (err) {
    console.error('Game leaderboard error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/leaderboards/players/:playerId
 * Get player statistics across all games
 */
router.get('/players/:playerId', requireAuth, (req, res) => {
  try {
    const { playerId } = req.params;

    // Get player stats from ScoreTracker
    const playerStats = scoreTracker.getPlayerStats(playerId);

    // Get all matches this player participated in
    const matches = Array.from(scoreTracker.matches.values()).filter((m) =>
      m.players.some((p) => p.playerId === playerId)
    );

    // Get recent matches (last 10)
    const recentMatches = matches
      .sort((a, b) => new Date(b.endedAt || b.startedAt) - new Date(a.endedAt || a.startedAt))
      .slice(0, 10)
      .map((m) => {
        const player = m.players.find((p) => p.playerId === playerId);
        return {
          roomId: m.roomId,
          gameName: m.gameName,
          score: player?.score,
          place: player?.place,
          winner: m.winner === playerId,
          playedAt: m.endedAt || m.startedAt
        };
      });

    res.json({
      playerId,
      stats: playerStats,
      recentMatches,
      totalMatches: matches.length
    });
  } catch (err) {
    console.error('Player stats error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
