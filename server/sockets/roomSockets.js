/**
 * roomSockets.js - Socket.io /room/:roomId namespace handler
 * Manages real-time room state and game communication
 */

import {
  getRoomById,
  addPlayerToRoom,
  removePlayerFromRoom,
  setPlayerReady,
  startGame,
  finishGame,
  getAvailableGames
} from '../managers/RoomManager.js';
import { updateLastLogin } from '../models/Player.js';
import { gamePluginManager } from '../engines/GamePluginManager.js';
import { scoreTracker } from '../engines/ScoreTracker.js';

const rooms = new Map(); // roomId -> Set<socketId>

export function setupRoomSockets(io) {
  io.of(/^\/room\/[a-zA-Z0-9_-]+$/).on('connection', async (socket) => {
    const roomId = socket.nsp.name.replace('/room/', '');
    console.log(`👤 Player ${socket.data.player?._id || 'anonymous'} connected to room ${roomId}`);

    if (!rooms.has(roomId)) {
      rooms.set(roomId, new Set());
    }
    rooms.get(roomId).add(socket.id);

    try {
      const room = await getRoomById(roomId);
      if (!room) {
        socket.emit('error', { message: 'Room not found' });
        socket.disconnect();
        return;
      }

      // Send initial room state
      socket.emit('room:state', {
        _id: room._id,
        code: room.code,
        gameName: room.gameName,
        hostId: room.hostId,
        players: room.players,
        maxPlayers: room.maxPlayers,
        status: room.status,
        gameState: room.gameState,
        settings: room.settings
      });

      // Notify others
      socket.broadcast.emit('player:joined', {
        playerId: socket.data.player?._id,
        nickname: socket.data.player?.nickname,
        currentPlayers: room.players.length
      });
    } catch (err) {
      console.error('Error in room setup:', err);
      socket.emit('error', { message: 'Server error' });
    }

    // Player ready event
    socket.on('player:ready', async (data) => {
      try {
        const { ready } = data || {};
        if (socket.data.player) {
          const updatedRoom = await setPlayerReady(roomId, socket.data.player._id, ready === true);
          socket.emit('room:updated', {
            players: updatedRoom.players,
            status: updatedRoom.status
          });
          socket.broadcast.emit('player:ready_changed', {
            playerId: socket.data.player._id,
            nickname: socket.data.player.nickname,
            ready
          });
        }
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // Start game (host only)
    socket.on('game:start', async (data) => {
      try {
        const room = await getRoomById(roomId);
        if (!room) throw new Error('Room not found');
        if (String(room.hostId) !== String(socket.data.player?._id)) {
          throw new Error('Only host can start game');
        }

        // Validate all players are ready
        if (!room.players.every((p) => p.isReady)) {
          throw new Error('Not all players are ready');
        }

        // Update room status
        const updatedRoom = await startGame(roomId);
        
        // Create game engine instance with full player setup
        const players = room.players.map((p) => ({
          playerId: p.playerId,
          nickname: p.nickname,
          isReady: true
        }));
        
        const game = gamePluginManager.createGame(roomId, room.gameName, players);
        game.initialize(players);
        game.start();

        // Create match record
        scoreTracker.createMatch(roomId, room.gameName, players);

        const gameState = game.getState();
        const currentPlayer = game.getCurrentPlayer();

        // Emit to all players in namespace
        io.of(`/room/${roomId}`).emit('game:started', {
          gameName: room.gameName,
          gameState,
          currentPlayer,
          players
        });

        console.log(`🎮 Game started in room ${roomId}: ${room.gameName}`);
      } catch (err) {
        console.error('Error starting game:', err);
        socket.emit('game:start_failed', { error: err.message });
      }
    });

    // Game action (forward to other players)
    socket.on('game:action', (data) => {
      try {
        const game = gamePluginManager.getGame(roomId);
        if (!game) {
          socket.emit('error', { message: 'Game not found' });
          return;
        }

        const { action, payload } = data || {};
        const result = game.handleAction(socket.data.player._id, action, payload);

        if (!result.valid) {
          socket.emit('game:action_rejected', {
            action,
            reason: result.error
          });
          return;
        }

        // Get updated game state
        const gameState = game.getState();
        const currentPlayer = game.getCurrentPlayer();

        // Broadcast action accepted to all players with updated state
        io.of(`/room/${roomId}`).emit('game:action_accepted', {
          playerId: socket.data.player._id,
          action,
          payload,
          result: result.result,
          gameState,
          currentPlayer
        });

        console.log(`✅ Action ${action} accepted in room ${roomId}`);

        // If game finished, send results
        if (game.state.status === 'finished') {
          const match = scoreTracker.finalizeMatch(roomId, game.state.winner);
          io.of(`/room/${roomId}`).emit('game:finished', {
            match,
            results: game.state.players.map((p) => ({
              playerId: p.playerId,
              playerNickname: p.nickname,
              score: p.score,
              place: 1 // TODO: calculate place based on scores
            }))
          });
          gamePluginManager.removeGame(roomId);
          console.log(`🏁 Game finished in room ${roomId}`);
        }
      } catch (err) {
        console.error('Game action error:', err);
        socket.emit('error', { message: err.message });
      }
    });

    // Game finished
    socket.on('game:finish', async (data) => {
      try {
        const { results } = data || {};
        if (!results) throw new Error('Results required');

        const updatedRoom = await finishGame(roomId, results);
        socket.broadcast.emit('game:finished', {
          results,
          gameState: updatedRoom.gameState
        });
        socket.emit('game:finished', {
          results,
          gameState: updatedRoom.gameState
        });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // Chat message
    socket.on('chat:message', (data) => {
      if (!socket.data.player) {
        socket.emit('error', { message: 'Must be authenticated' });
        return;
      }

      const { message } = data || {};
      if (!message || message.trim().length === 0) return;

      socket.broadcast.emit('chat:message', {
        playerId: socket.data.player._id,
        nickname: socket.data.player.nickname,
        message: message.substring(0, 200),
        timestamp: new Date()
      });
    });

    // Disconnect
    socket.on('disconnect', async () => {
      console.log(`❌ Player ${socket.data.player?._id || 'anonymous'} disconnected from room ${roomId}`);

      const roomSet = rooms.get(roomId);
      if (roomSet) {
        roomSet.delete(socket.id);
        if (roomSet.size === 0) {
          rooms.delete(roomId);
        }
      }

      if (socket.data.player) {
        try {
          await removePlayerFromRoom(roomId, socket.data.player._id);
        } catch (err) {
          console.error('Error removing player from room:', err);
        }

        socket.broadcast.emit('player:left', {
          playerId: socket.data.player._id,
          nickname: socket.data.player.nickname
        });
      }
    });
  });
}
