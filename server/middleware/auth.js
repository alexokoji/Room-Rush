import { verifyAccessToken } from '../utils/tokenGenerator.js';
import { findById } from '../models/Player.js';

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return res.status(401).json({ error: 'Missing token' });
  const token = header.slice(7);
  const payload = verifyAccessToken(token);
  if (!payload || !payload.playerId) return res.status(401).json({ error: 'Invalid token' });
  const player = await findById(payload.playerId).catch(() => null);
  if (!player) return res.status(401).json({ error: 'Player not found' });
  req.player = player;
  next();
}
