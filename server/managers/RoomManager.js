/**
 * RoomManager.js - Server-side room management
 * Handles room creation, joining, listing, and cleanup
 */

import { getDb } from '../config/database.js';

const COLLECTION = 'rooms';
const GAMES = [
  'Tic Tac Toe',
  'Rock Paper Scissors',
  'Memory Match',
  'Quiz Master',
  'Trivia Duel',
  'Dice Roller',
  'Higher or Lower',
  'Number Guess',
  'Word Scramble',
  'Coin Flip',
  'Speed Clicking',
  'Hangman',
  'Dice Race',
  'Pattern Match',
  'Quick Math',
  'Number Memory',
  'Color Match',
  'Reaction Test'
];

function generateRoomCode() {
  // 6-character alphanumeric code
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function normalizeId(id) {
  return id && id._bsontype ? String(id) : String(id);
}

/**
 * Create a new room
 * @param {string} hostId - Player ID of host
 * @param {string} hostNickname - Host's nickname
 * @param {string} gameName - Name of game
 * @param {number} maxPlayers - Max players allowed
 * @param {object} settings - Game settings (includes name and isPrivate)
 * @returns {object} - Room document
 */
export async function createRoom(hostId, gameName, maxPlayers = 2, settings = {}, hostNickname = 'Unknown') {
  const db = getDb();
  const code = generateRoomCode();

  const room = {
    code,
    name: settings.name || `${gameName} Room`,
    hostId: String(hostId),
    gameName,
    maxPlayers,
    currentPlayers: 1,
    isPrivate: settings.isPrivate || false,
    players: [
      {
        playerId: String(hostId),
        nickname: hostNickname,
        joinedAt: new Date(),
        isReady: false
      }
    ],
    gameState: null,
    status: 'waiting', // waiting, starting, in_progress, finished
    settings: settings || {},
    createdAt: new Date(),
    updatedAt: new Date()
  };

  try {
    const res = await db.collection(COLLECTION).insertOne(room);
    const roomId = res.insertedId || (room._id || code);
    const result = { _id: roomId, ...room };
    // Ensure players have nickname field
    if (result.players) {
      result.players = result.players.map(p => ({
        ...p,
        nickname: p.nickname || 'Unknown'
      }));
    }
    return result;
  } catch (err) {
    console.error('Error creating room:', err);
    throw err;
  }
}

/**
 * Get room by ID
 * @param {string} roomId - Room ID
 * @returns {object|null} - Room document or null
 */
export async function getRoomById(roomId) {
  const db = getDb();
  const idStr = normalizeId(roomId);

  try {
    const room = await db.collection(COLLECTION).findOne({ _id: roomId });
    if (room) return room;
  } catch (e) {
    // Fallback for in-memory DB
  }

  // Fallback: search by code (6-char string)
  if (typeof roomId === 'string' && roomId.length === 6) {
    return await db.collection(COLLECTION).findOne({ code: roomId });
  }

  return null;
}

/**
 * Get room by code
 * @param {string} code - 6-character room code
 * @returns {object|null}
 */
export async function getRoomByCode(code) {
  const db = getDb();
  return db.collection(COLLECTION).findOne({ code });
}

/**
 * List available rooms (waiting for players)
 * @param {number} limit - Max rooms to return
 * @returns {array}
 */
export async function listAvailableRooms(limit = 20) {
  const db = getDb();

  try {
    const col = db.collection(COLLECTION);
    // Only list public rooms that are waiting for players
    const rooms = await col.find({ status: 'waiting', isPrivate: { $ne: true } }).toArray?.();

    if (!rooms) {
      // Fallback for in-memory (manually filter)
      const all = col.find ? await col.find().toArray?.() : [];
      return all.filter((r) => r.status === 'waiting' && !r.isPrivate).slice(0, limit);
    }

    return rooms.slice(0, limit).map((r) => ({
      _id: r._id,
      name: r.name || r.gameName,
      code: r.code,
      gameName: r.gameName,
      hostId: r.hostId,
      currentPlayers: r.currentPlayers,
      maxPlayers: r.maxPlayers,
      createdAt: r.createdAt
    }));
  } catch (err) {
    console.error('Error listing rooms:', err);
    return [];
  }
}

/**
 * Add player to room
 * @param {string} roomId - Room ID
 * @param {string} playerId - Player ID
 * @param {string} nickname - Player nickname
 * @returns {object} - Updated room
 */
export async function addPlayerToRoom(roomId, playerId, nickname = 'Unknown') {
  const db = getDb();
  const idStr = normalizeId(roomId);

  try {
    const room = await getRoomById(roomId);
    if (!room) throw new Error('Room not found');

    if (room.currentPlayers >= room.maxPlayers) {
      throw new Error('Room is full');
    }

    if (room.players.some((p) => String(p.playerId) === String(playerId))) {
      throw new Error('Player already in room');
    }

    room.players.push({
      playerId: String(playerId),
      nickname: nickname,
      joinedAt: new Date(),
      isReady: false
    });
    room.currentPlayers = room.players.length;
    room.updatedAt = new Date();

    // Update in DB
    await db
      .collection(COLLECTION)
      .updateOne(
        { _id: roomId },
        { $set: { players: room.players, currentPlayers: room.currentPlayers, updatedAt: room.updatedAt } }
      );

    return room;
  } catch (err) {
    // Suppress "already in room" error logging - it's expected behavior
    if (!err.message?.includes('already in room')) {
      console.error('Error adding player to room:', err);
    }
    throw err;
  }
}

/**
 * Remove player from room
 * @param {string} roomId - Room ID
 * @param {string} playerId - Player ID
 * @returns {boolean} - True if room should be deleted (host left, empty)
 */
export async function removePlayerFromRoom(roomId, playerId) {
  const db = getDb();

  try {
    const room = await getRoomById(roomId);
    if (!room) return false;

    // Remove player
    room.players = room.players.filter((p) => String(p.playerId) !== String(playerId));
    room.currentPlayers = room.players.length;
    room.updatedAt = new Date();

    // If host left, delete room
    if (String(room.hostId) === String(playerId)) {
      await db.collection(COLLECTION).deleteOne({ _id: roomId });
      return true;
    }

    // If room empty, delete it
    if (room.players.length === 0) {
      await db.collection(COLLECTION).deleteOne({ _id: roomId });
      return true;
    }

    // Update room
    await db
      .collection(COLLECTION)
      .updateOne({ _id: roomId }, { $set: { players: room.players, currentPlayers: room.currentPlayers, updatedAt: room.updatedAt } });

    return false;
  } catch (err) {
    console.error('Error removing player from room:', err);
    return false;
  }
}

/**
 * Set player ready status
 * @param {string} roomId - Room ID
 * @param {string} playerId - Player ID
 * @param {boolean} readyStatus - Ready or not
 */
export async function setPlayerReady(roomId, playerId, readyStatus) {
  const db = getDb();

  try {
    const room = await getRoomById(roomId);
    if (!room) throw new Error('Room not found');

    const player = room.players.find((p) => String(p.playerId) === String(playerId));
    if (!player) throw new Error('Player not in room');

    player.isReady = readyStatus;
    room.updatedAt = new Date();

    await db.collection(COLLECTION).updateOne({ _id: roomId }, { $set: { players: room.players, updatedAt: room.updatedAt } });

    return room;
  } catch (err) {
    console.error('Error setting player ready:', err);
    throw err;
  }
}

/**
 * Start game in room
 * @param {string} roomId - Room ID
 */
export async function startGame(roomId) {
  const db = getDb();

  try {
    const room = await getRoomById(roomId);
    if (!room) throw new Error('Room not found');

    // No longer require all players to be ready - just start the game
    // The creator can start with 2+ players present (validation done in route)

    room.status = 'in_progress';
    room.gameState = {
      round: 1,
      startedAt: new Date()
    };
    room.updatedAt = new Date();

    await db
      .collection(COLLECTION)
      .updateOne({ _id: roomId }, { $set: { status: room.status, gameState: room.gameState, updatedAt: room.updatedAt } });

    return room;
  } catch (err) {
    console.error('Error starting game:', err);
    throw err;
  }
}

/**
 * Finish game and record results
 * @param {string} roomId - Room ID
 * @param {array} results - Array of {playerId, score, place}
 */
export async function finishGame(roomId, results) {
  const db = getDb();

  try {
    const room = await getRoomById(roomId);
    if (!room) throw new Error('Room not found');

    room.status = 'finished';
    room.gameState = {
      ...room.gameState,
      finishedAt: new Date(),
      results
    };
    room.updatedAt = new Date();

    await db
      .collection(COLLECTION)
      .updateOne({ _id: roomId }, { $set: { status: room.status, gameState: room.gameState, updatedAt: room.updatedAt } });

    return room;
  } catch (err) {
    console.error('Error finishing game:', err);
    throw err;
  }
}

/**
 * Delete room
 * @param {string} roomId - Room ID
 */
export async function deleteRoom(roomId) {
  const db = getDb();
  try {
    await db.collection(COLLECTION).deleteOne({ _id: roomId });
  } catch (err) {
    console.error('Error deleting room:', err);
  }
}

/**
 * Get available game names
 * @returns {array}
 */
export function getAvailableGames() {
  return GAMES;
}

/**
 * Clean up expired rooms (older than 30 min, status waiting)
 */
export async function cleanupExpiredRooms() {
  const db = getDb();
  const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);

  try {
    const res = await db.collection(COLLECTION).deleteMany({
      status: 'waiting',
      createdAt: { $lt: thirtyMinutesAgo }
    });
    if (res.deletedCount > 0) {
      console.log(`🧹 Cleaned up ${res.deletedCount} expired rooms`);
    }
  } catch (err) {
    console.error('Error cleaning up rooms:', err);
  }
}
