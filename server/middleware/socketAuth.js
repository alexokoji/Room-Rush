import { verifyAccessToken } from '../utils/tokenGenerator.js';
import { findById } from '../models/Player.js';

export async function socketAuthMiddleware(socket, next) {
  const token = (socket.handshake && socket.handshake.auth && socket.handshake.auth.token) || null;
  if (!token) return next(); // allow anonymous connections for lobby
  const payload = verifyAccessToken(token);
  if (!payload || !payload.playerId) return next(new Error('Authentication error'));
  const player = await findById(payload.playerId).catch(() => null);
  if (!player) return next(new Error('Player not found'));
  socket.player = player;
  next();
}
