import { io } from 'socket.io-client';

const TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJwbGF5ZXJJZCI6IjE3NzE3NzU1NDY1OTh1OGl5d24iLCJpYXQiOjE3NzE3NzU1NTQsImV4cCI6MTc3MTg2MTk1NH0.uYEx_vA6005HHVKuNia3Upiyzp5vocBUhad-AP5BhaU';

const socket = io('http://localhost:3000', {
  auth: {
    token: TOKEN
  }
});

socket.on('connect', () => {
  console.log('✅ Socket connected:', socket.id);
  
  socket.emit('join_lobby', { nickname: 'TestPlayer' }, (response) => {
    console.log('Lobby join response:', response);
  });
});

socket.on('lobby_state', (data) => {
  console.log('📡 Lobby state received:', data);
});

socket.on('player_joined', (data) => {
  console.log('👤 Player joined:', data);
});

socket.on('disconnect', () => {
  console.log('❌ Socket disconnected');
});

socket.on('error', (err) => {
  console.error('❌ Socket error:', err);
});

setTimeout(() => {
  socket.disconnect();
  process.exit(0);
}, 3000);
