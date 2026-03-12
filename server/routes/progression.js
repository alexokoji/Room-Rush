/**
 * routes/progression.js - Player XP, Level, and Ranking
 */

import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getDb } from '../config/database.js';
import { playerProgressionManager } from '../engines/PlayerProgressionManager.js';

const router = express.Router();
const COLLECTION = 'players';

/**
 * GET /api/progression/player/:playerId
 * Get player's progression details
 */
router.get('/player/:playerId', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const players = db.collection(COLLECTION);
    
    const player = await players.findOne({ _id: req.params.playerId });
    if (!player) return res.status(404).json({ error: 'Player not found' });

    const xpProgress = playerProgressionManager.getXPProgress(player.xp || 0);
    const tierBadge = playerProgressionManager.getTierBadge(player.level || 1);
    const rankScore = playerProgressionManager.calculateRankScore(player);

    res.json({
      playerId: player._id,
      nickname: player.nickname,
      level: player.level || 1,
      xp: player.xp || 0,
      xpProgress,
      tierBadge,
      rankScore,
      coins: player.coins || 0
    });
  } catch (err) {
    console.error('Error getting progression:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * GET /api/progression/leaderboard
 * Get ranked leaderboard by level and rank score
 */
router.get('/leaderboard', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const players = db.collection(COLLECTION);

    const allPlayers = await players.find({}).toArray();
    
    const ranked = allPlayers
      .filter(p => p.nickname)
      .map(p => ({
        _id: p._id,
        nickname: p.nickname,
        level: p.level || 1,
        xp: p.xp || 0,
        rankScore: playerProgressionManager.calculateRankScore(p),
        tier: playerProgressionManager.getTierBadge(p.level || 1),
        wins: p.stats?.wins || 0,
        matches: p.stats?.matchesPlayed || 0
      }))
      .sort((a, b) => {
        // Sort by level first, then rank score
        if (a.level !== b.level) return b.level - a.level;
        return b.rankScore - a.rankScore;
      });

    const limit = Math.min(parseInt(req.query.limit) || 50, 500);
    
    res.json({
      leaderboard: ranked.slice(0, limit),
      total: ranked.length
    });
  } catch (err) {
    console.error('Error getting leaderboard:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * GET /api/progression/tiers
 * Get all tier definitions
 */
router.get('/tiers', (req, res) => {
  const tiers = [
    { level: 1, name: 'Novice', icon: '🌱', color: '#9bdcff', description: 'New player' },
    { level: 5, name: 'Adept', icon: '📈', color: '#6dd5a0', description: 'Skilled player' },
    { level: 10, name: 'Veteran', icon: '⭐', color: '#a066ff', description: 'Experienced player' },
    { level: 25, name: 'Elite', icon: '🏆', color: '#9bdcff', description: 'Advanced player' },
    { level: 50, name: 'Master', icon: '⚡', color: '#6dd5a0', description: 'Expert player' },
    { level: 100, name: 'Legendary', icon: '👑', color: '#ffd700', description: 'Ultimate player' }
  ];

  res.json({ tiers });
});

/**
 * GET /api/progression/rewards/:gameName
 * Get XP/coin rewards for a specific game
 */
router.get('/rewards/:gameName', (req, res) => {
  const gameName = decodeURIComponent(req.params.gameName);
  
  const matchResult = {
    gameName,
    won: true,
    placement: 1
  };

  const firstPlace = playerProgressionManager.calculateRewards(matchResult);
  
  matchResult.won = false;
  matchResult.placement = 2;
  const secondPlace = playerProgressionManager.calculateRewards(matchResult);

  res.json({
    game: gameName,
    rewards: {
      firstPlace,
      secondPlace,
      baseWin: playerProgressionManager.BASE_XP_REWARDS.win,
      baseLoss: playerProgressionManager.BASE_XP_REWARDS.loss
    }
  });
});

export default router;
