import express from 'express';
import { findById } from '../models/Player.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// GET /api/players/:playerId (protected)
router.get('/:playerId', requireAuth, async (req, res) => {
  try {
    const { playerId } = req.params;
    if (String(req.player._id) !== String(playerId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const player = await findById(playerId);
    if (!player) return res.status(404).json({ error: 'Player not found' });
    const safe = { _id: player._id, nickname: player.nickname, stats: player.stats, cosmetics: player.cosmetics, joinedAt: player.joinedAt };
    return res.json(safe);
  } catch (err) {
    console.error('players/:playerId error', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/players/profile/me (protected)
router.get('/profile/me', requireAuth, async (req, res) => {
  try {
    const safe = { _id: req.player._id, nickname: req.player.nickname, stats: req.player.stats, cosmetics: req.player.cosmetics, joinedAt: req.player.joinedAt };
    return res.json(safe);
  } catch (err) {
    console.error('players/me error', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

export default router;
