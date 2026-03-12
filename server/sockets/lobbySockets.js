import { updateLastLogin } from '../models/Player.js';
import { listAvailableRooms, getAvailableGames } from '../managers/RoomManager.js';

let lobbyPlayers = new Map();

export function setupLobbySocket(io) {
  const lobby = io.of('/lobby');

  lobby.on('connection', async (socket) => {
    console.log('[LOBBY] Player connected', socket.id, socket.player ? socket.player.nickname : 'anonymous');

    if (socket.player) {
      lobbyPlayers.set(socket.id, socket.player);
      await updateLastLogin(socket.player._id);
      lobby.emit('player_joined', {
        playerId: String(socket.player._id),
        nickname: socket.player.nickname,
        timestamp: Date.now(),
      });
    }

    socket.emit('lobby_state', {
      onlineCount: lobbyPlayers.size,
      players: Array.from(lobbyPlayers.values()).map((p) => ({
        playerId: String(p._id),
        nickname: p.nickname,
      })),
    });

    socket.on('disconnect', (reason) => {
      console.log('[LOBBY] Player disconnected', socket.id, reason);
      if (lobbyPlayers.has(socket.id)) {
        const p = lobbyPlayers.get(socket.id);
        lobbyPlayers.delete(socket.id);
        lobby.emit('player_left', {
          playerId: String(p._id),
          nickname: p.nickname,
          timestamp: Date.now(),
        });
      }
    });

    socket.on('list_rooms', async (cb) => {
      if (typeof cb === 'function') {
        try {
          const rooms = await listAvailableRooms();
          cb(null, rooms);
        } catch (err) {
          cb(err.message);
        }
      }
    });

    socket.on('list_games', (cb) => {
      if (typeof cb === 'function') {
        const games = getAvailableGames();
        cb(null, games);
      }
    });
  });
}

export function getLobbyOnlineCount() {
  return lobbyPlayers.size;
}
