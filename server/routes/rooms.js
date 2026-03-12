/**
 * routes/rooms.js - Room management REST API
 */

import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { gamePluginManager } from '../engines/GamePluginManager.js';
import { scoreTracker } from '../engines/ScoreTracker.js';
import {
  createRoom,
  getRoomById,
  getRoomByCode,
  listAvailableRooms,
  addPlayerToRoom,
  removePlayerFromRoom,
  getAvailableGames,
  startGame
} from '../managers/RoomManager.js';

const router = express.Router();

/**
 * GET /api/rooms/games
 * List available games
 */
router.get('/games', (req, res) => {
  const games = getAvailableGames();
  res.json({ games });
});

/**
 * GET /api/rooms
 * List available rooms (public, waiting for players)
 */
router.get('/', async (req, res) => {
  try {
    const rooms = await listAvailableRooms();
    res.json({ rooms });
  } catch (err) {
    console.error('Error listing rooms:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * POST /api/rooms
 * Create a new room (requires auth)
 * Body: { gameName, maxPlayers?, name?, isPrivate?, settings? }
 */
router.post('/', requireAuth, async (req, res) => {
  try {
    const { gameName, maxPlayers = 2, name, isPrivate = false, settings = {} } = req.body || {};

    if (!gameName || typeof gameName !== 'string') {
      return res.status(400).json({ error: 'Invalid gameName' });
    }

    const roomSettings = { ...settings, name, isPrivate };
    const room = await createRoom(req.player._id, gameName, maxPlayers, roomSettings, req.player.nickname);
    res.status(201).json({
      room: {
        _id: room._id,
        code: room.code,
        name: room.name,
        gameName: room.gameName,
        hostId: room.hostId,
        isPrivate: room.isPrivate,
        players: room.players,
        maxPlayers: room.maxPlayers,
        status: room.status,
        createdAt: room.createdAt
      }
    });
  } catch (err) {
    console.error('Error creating room:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * GET /api/rooms/:roomId
 * Get room details
 */
router.get('/:roomId', async (req, res) => {
  try {
    const { roomId } = req.params;
    const room = await getRoomById(roomId);

    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    res.json({
      room: {
        _id: room._id,
        code: room.code,
        gameName: room.gameName,
        hostId: room.hostId,
        players: room.players,
        maxPlayers: room.maxPlayers,
        status: room.status,
        gameState: room.gameState,
        settings: room.settings,
        createdAt: room.createdAt
      }
    });
  } catch (err) {
    console.error('Error getting room:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * GET /api/rooms/code/:code
 * Join room by code
 */
router.get('/code/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const room = await getRoomByCode(code);

    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    res.json({
      room: {
        _id: room._id,
        code: room.code,
        gameName: room.gameName,
        hostId: room.hostId,
        players: room.players,
        maxPlayers: room.maxPlayers,
        status: room.status,
        createdAt: room.createdAt
      }
    });
  } catch (err) {
    console.error('Error getting room by code:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * POST /api/rooms/:roomId/join
 * Join a room (requires auth)
 */
router.post('/:roomId/join', requireAuth, async (req, res) => {
  try {
    const { roomId } = req.params;
    const room = await addPlayerToRoom(roomId, req.player._id, req.player.nickname);

    res.json({
      room: {
        _id: room._id,
        code: room.code,
        gameName: room.gameName,
        hostId: room.hostId,
        players: room.players,
        maxPlayers: room.maxPlayers,
        status: room.status,
        createdAt: room.createdAt
      }
    });
  } catch (err) {
    // Suppress "already in room" error logging - it's expected behavior
    if (!err.message?.includes('already in room')) {
      console.error('Error joining room:', err);
    }
    res.status(400).json({ error: err.message || 'Server error' });
  }
});

/**
 * POST /api/rooms/:roomId/leave
 * Leave a room (requires auth)
 */
router.post('/:roomId/leave', requireAuth, async (req, res) => {
  try {
    const { roomId } = req.params;
    const shouldDelete = await removePlayerFromRoom(roomId, req.player._id);

    res.json({ ok: true, roomDeleted: shouldDelete });
  } catch (err) {
    console.error('Error leaving room:', err);
    res.status(400).json({ error: err.message || 'Server error' });
  }
});

/**
 * POST /api/rooms/:roomId/start
 * Start the game (only room creator, requires 2+ players)
 */
router.post('/:roomId/start', requireAuth, async (req, res) => {
  try {
    const { roomId } = req.params;
    const room = await getRoomById(roomId);

    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    // Only room host can start the game
    if (String(room.hostId) !== String(req.player._id)) {
      return res.status(403).json({ error: 'Only room creator can start the game' });
    }

    // Minimum 2 players required
    if (!room.players || room.players.length < 2) {
      return res.status(400).json({ error: 'At least 2 players required to start' });
    }

    // Game must be in waiting state
    if (room.status !== 'waiting') {
      return res.status(400).json({ error: 'Game is already in progress or finished' });
    }

    const updatedRoom = await startGame(roomId);

    res.json({
      room: {
        _id: updatedRoom._id,
        code: updatedRoom.code,
        gameName: updatedRoom.gameName,
        hostId: updatedRoom.hostId,
        players: updatedRoom.players,
        maxPlayers: updatedRoom.maxPlayers,
        status: updatedRoom.status,
        gameState: updatedRoom.gameState,
        createdAt: updatedRoom.createdAt
      }
    });
  } catch (err) {
    console.error('Error starting game:', err);
    res.status(500).json({ error: err.message || 'Server error' });
  }
});

/**
 * GET /api/rooms/:roomId/game-state
 * Get current game state (if game in progress)
 */
router.get('/:roomId/game-state', (req, res) => {
  try {
    const { roomId } = req.params;
    const game = gamePluginManager.getGame(roomId);

    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }

    res.json({ game: game.getState() });
  } catch (err) {
    console.error('Error getting game state:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * GET /api/rooms/:roomId/results
 * Get match results (if game finished)
 */
router.get('/:roomId/results', (req, res) => {
  try {
    const { roomId } = req.params;
    const results = scoreTracker.getResults(roomId);

    if (!results) {
      return res.status(404).json({ error: 'No results found' });
    }

    res.json({ results });
  } catch (err) {
    console.error('Error getting results:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * GET /api/rooms/games/:gameName
 * Get game info
 */
router.get('/games/:gameName', (req, res) => {
  try {
    const { gameName } = req.params;
    const info = gamePluginManager.getGameInfo(gameName);

    if (!info) {
      return res.status(404).json({ error: 'Game not found' });
    }

    res.json({ game: info });
  } catch (err) {
    console.error('Error getting game info:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
