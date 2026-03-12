/**
 * cosmetics.js - Cosmetics endpoints
 */

import express from 'express';
import { cosmeticManager } from '../engines/CosmeticManager.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/cosmetics
 * Get all cosmetics
 */
router.get('/', (req, res) => {
  try {
    const cosmetics = cosmeticManager.getAllCosmetics();
    res.json({ cosmetics });
  } catch (err) {
    console.error('Get cosmetics error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/cosmetics/category/:category
 * Get cosmetics by category
 */
router.get('/category/:category', (req, res) => {
  try {
    const { category } = req.params;
    const cosmetics = cosmeticManager.getCosmeticsByCategory(category);
    res.json({ category, cosmetics });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/cosmetics/player/:playerId
 * Get player cosmetics
 */
router.get('/player/:playerId', requireAuth, (req, res) => {
  try {
    const { playerId } = req.params;
    const cosmetics = cosmeticManager.getPlayerCosmetics(playerId);
    const active = cosmeticManager.getPlayerActiveCosmetics(playerId);

    res.json({
      playerId,
      cosmetics,
      active,
      owned: cosmetics.length
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/cosmetics/buy/:cosmeticId
 * Buy a cosmetic
 */
router.post('/buy/:cosmeticId', requireAuth, (req, res) => {
  try {
    const { cosmeticId } = req.params;
    const { playerId, playerCoins } = req.body || {};

    if (!playerId) {
      return res.status(400).json({ error: 'playerId required' });
    }

    const result = cosmeticManager.buyCosmeticItem(playerId, cosmeticId, playerCoins || 0);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/cosmetics/equip/:cosmeticId
 * Equip a cosmetic
 */
router.post('/equip/:cosmeticId', requireAuth, (req, res) => {
  try {
    const { cosmeticId } = req.params;
    const { playerId, equip } = req.body || {};

    if (!playerId) {
      return res.status(400).json({ error: 'playerId required' });
    }

    const success = cosmeticManager.equipCosmetic(playerId, cosmeticId, equip !== false);

    if (success) {
      const active = cosmeticManager.getPlayerActiveCosmetics(playerId);
      res.json({ success: true, active });
    } else {
      res.status(400).json({ error: 'Failed to equip cosmetic' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
