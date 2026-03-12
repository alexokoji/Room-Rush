/**
 * achievements.js - Achievement endpoints
 */

import express from 'express';
import { achievementManager } from '../engines/AchievementManager.js';
import { scoreTracker } from '../engines/ScoreTracker.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/achievements
 * Get all achievements
 */
router.get('/', (req, res) => {
  try {
    const achievements = achievementManager.getAllAchievements();
    res.json({ achievements });
  } catch (err) {
    console.error('Get achievements error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/achievements/player/:playerId
 * Get player achievements
 */
router.get('/player/:playerId', requireAuth, (req, res) => {
  try {
    const { playerId } = req.params;
    const playerAchievements = achievementManager.getPlayerAchievements(playerId);
    const allAchievements = achievementManager.getAllAchievements();

    // Calculate progress for each achievement
    const stats = scoreTracker.getPlayerStats(playerId);
    const progress = allAchievements.map((a) => {
      const unlocked = playerAchievements.some((p) => p.id === a.id);
      return {
        ...a,
        unlocked,
        progress: unlocked ? 100 : 0
      };
    });

    res.json({
      playerId,
      achievements: progress,
      unlockedCount: playerAchievements.length,
      totalCount: allAchievements.length
    });
  } catch (err) {
    console.error('Get player achievements error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/achievements/check/:playerId
 * Check and unlock new achievements
 */
router.post('/check/:playerId', requireAuth, (req, res) => {
  try {
    const { playerId } = req.params;
    const stats = scoreTracker.getPlayerStats(playerId);
    const newlyUnlocked = achievementManager.checkAndUnlock(playerId, stats);

    res.json({
      playerId,
      newlyUnlocked,
      count: newlyUnlocked.length
    });
  } catch (err) {
    console.error('Check achievements error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
