import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { connectToDatabase } from './config/database.js';
import { gamePluginManager } from './engines/GamePluginManager.js';
import { TicTacToe } from './games/TicTacToe.js';
import { RockPaperScissors } from './games/RockPaperScissors.js';
import { MemoryMatch } from './games/MemoryMatch.js';
import { QuizMaster } from './games/QuizMaster.js';
import { TriviaDuel } from './games/TriviaDuel.js';
import { DiceRoller } from './games/DiceRoller.js';
import { HigherLower } from './games/HigherLower.js';
import { NumberGuess } from './games/NumberGuess.js';
import { WordScramble } from './games/WordScramble.js';
import { CoinFlip } from './games/CoinFlip.js';
import { SpeedClicking } from './games/SpeedClicking.js';
import { Hangman } from './games/Hangman.js';
import { DiceRace } from './games/DiceRace.js';
import { PatternMatch } from './games/PatternMatch.js';
import { QuickMath } from './games/QuickMath.js';
import { NumberMemory } from './games/NumberMemory.js';
import { ColorMatch } from './games/ColorMatch.js';
import { ReactionTest } from './games/ReactionTest.js';
import authRoutes from './routes/auth.js';
import playersRoutes from './routes/players.js';
import roomsRoutes from './routes/rooms.js';
import leaderboardRoutes from './routes/leaderboards.js';
import achievementRoutes from './routes/achievements.js';
import cosmeticRoutes from './routes/cosmetics.js';
import progressionRoutes from './routes/progression.js';
import socialRoutes from './routes/social.js';
import { socketAuthMiddleware } from './middleware/socketAuth.js';
import { setupLobbySocket } from './sockets/lobbySockets.js';
import { setupRoomSockets } from './sockets/roomSockets.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

// Serve static frontend
app.use(express.static(path.join(__dirname, '..', 'public')));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: Date.now() });
});

const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*',
    methods: ['GET', 'POST']
  }
});

// Attach socket auth middleware
io.use((socket, next) => socketAuthMiddleware(socket, next));

// Setup lobby namespace
setupLobbySocket(io);

// Setup room namespaces
setupRoomSockets(io);

io.on('connection', (socket) => {
  console.log('socket connected', socket.id, socket.player ? `player:${socket.player.nickname}` : 'anonymous');
  socket.on('ping', (d) => socket.emit('pong', d || {}));
  socket.on('disconnect', (reason) => console.log('socket disconnected', socket.id, reason));
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/players', playersRoutes);
app.use('/api/rooms', roomsRoutes);
app.use('/api/leaderboards', leaderboardRoutes);
app.use('/api/achievements', achievementRoutes);
app.use('/api/cosmetics', cosmeticRoutes);
app.use('/api/progression', progressionRoutes);
app.use('/api/social', socialRoutes);

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    // Always attempt to initialize database helper; it will fallback to in-memory when URI is absent
    await connectToDatabase(process.env.MONGODB_URI);

    // Register game plugins
    gamePluginManager.register('Tic Tac Toe', TicTacToe);
    gamePluginManager.register('Rock Paper Scissors', RockPaperScissors);
    gamePluginManager.register('Memory Match', MemoryMatch);
    gamePluginManager.register('Quiz Master', QuizMaster);
    gamePluginManager.register('Trivia Duel', TriviaDuel);
    gamePluginManager.register('Dice Roller', DiceRoller);
    gamePluginManager.register('Higher or Lower', HigherLower);
    gamePluginManager.register('Number Guess', NumberGuess);
    gamePluginManager.register('Word Scramble', WordScramble);
    gamePluginManager.register('Coin Flip', CoinFlip);
    gamePluginManager.register('Speed Clicking', SpeedClicking);
    gamePluginManager.register('Hangman', Hangman);
    gamePluginManager.register('Dice Race', DiceRace);
    gamePluginManager.register('Pattern Match', PatternMatch);
    gamePluginManager.register('Quick Math', QuickMath);
    gamePluginManager.register('Number Memory', NumberMemory);
    gamePluginManager.register('Color Match', ColorMatch);
    gamePluginManager.register('Reaction Test', ReactionTest);
    console.log(`📦 Game plugins registered: ${gamePluginManager.listGames().join(', ')}`);


    server.listen(PORT, () => {
      console.log(`🚀 RoomRush dev server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server', err);
    process.exit(1);
  }
}

start();

export default app;
