import express from 'express';
import { findByNickname, createPlayer, addRefreshToken, findByRefreshToken, removeRefreshToken, updateLastLogin } from '../models/Player.js';
import { generateAccessToken, generateRefreshToken, verifyAccessToken } from '../utils/tokenGenerator.js';

const router = express.Router();

// POST /api/auth/join { nickname }
router.post('/join', async (req, res) => {
  try {
    const { nickname } = req.body || {};
    if (!nickname || typeof nickname !== 'string' || nickname.trim().length < 2 || nickname.trim().length > 24) {
      return res.status(400).json({ error: 'Invalid nickname (2-24 chars)' });
    }
    const name = nickname.trim();
    let player = await findByNickname(name);
    if (!player) {
      player = await createPlayer(name);
    }
    await updateLastLogin(player._id);

    const access = generateAccessToken({ playerId: String(player._id) });
    const refresh = generateRefreshToken();
    await addRefreshToken(player._id, refresh);

    // sanitize
    const safePlayer = { _id: player._id, nickname: player.nickname, stats: player.stats || {}, cosmetics: player.cosmetics || {} };
    return res.json({ token: access, refreshToken: refresh, player: safePlayer });
  } catch (err) {
    console.error('auth/join error', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/refresh { refreshToken }
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body || {};
    if (!refreshToken) return res.status(400).json({ error: 'Missing refresh token' });
    const player = await findByRefreshToken(refreshToken);
    if (!player) return res.status(401).json({ error: 'Invalid refresh token' });
    const access = generateAccessToken({ playerId: String(player._id) });
    // Optionally rotate refresh tokens
    return res.json({ token: access });
  } catch (err) {
    console.error('auth/refresh error', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/logout { refreshToken }
router.post('/logout', async (req, res) => {
  try {
    const { refreshToken } = req.body || {};
    if (!refreshToken) return res.status(400).json({ error: 'Missing refresh token' });
    const player = await findByRefreshToken(refreshToken);
    if (!player) return res.status(200).json({ ok: true });
    await removeRefreshToken(player._id, refreshToken);
    return res.json({ ok: true });
  } catch (err) {
    console.error('auth/logout error', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

export default router;
