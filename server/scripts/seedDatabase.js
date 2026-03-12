import dotenv from 'dotenv';
import { connectToDatabase } from '../config/database.js';

dotenv.config();

async function seed() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set in .env — cannot seed database');
    process.exit(1);
  }

  const db = await connectToDatabase(process.env.MONGODB_URI);

  const players = db.collection('players');
  const count = await players.countDocuments();
  if (count === 0) {
    console.log('Seeding sample player...');
    await players.insertOne({
      nickname: 'TestPlayer',
      joinedAt: new Date(),
      stats: { totalGamesPlayed: 0, totalWins: 0, currentXP: 0, currentCoins: 0 },
      cosmetics: {},
      friends: []
    });
    console.log('✅ Seed complete');
  } else {
    console.log('Database already seeded (players exist)');
  }
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seeding failed', err);
  process.exit(1);
});
