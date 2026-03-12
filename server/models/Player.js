import { getDb } from '../config/database.js';

const COLLECTION = 'players';

function normalizeId(id) {
  return id && id._bsontype ? String(id) : String(id);
}

export async function findByNickname(nickname) {
  const db = getDb();
  return db.collection(COLLECTION).findOne({ nickname });
}

export async function findById(id) {
  const db = getDb();
  const idStr = normalizeId(id);
  const all = await db.collection(COLLECTION).findOne({});
  // Prefer direct lookup if underlying driver supports ObjectId queries
  try {
    return await db.collection(COLLECTION).findOne({ _id: id });
  } catch (e) {
    const col = db.collection(COLLECTION);
    // fallback: scan collection
    const docs = await col.find ? await col.find().toArray() : null;
    if (docs) return docs.find((d) => String(d._id) === idStr) || null;
    // final fallback: attempt generic findOne
    return db.collection(COLLECTION).findOne({ _id: idStr });
  }
}

export async function createPlayer(nickname) {
  const db = getDb();
  const doc = {
    nickname,
    joinedAt: new Date(),
    lastLogin: new Date(),
    stats: { totalGamesPlayed: 0, totalWins: 0, totalLosses: 0, currentXP: 0, currentCoins: 0, level: 1 },
    cosmetics: {},
    friends: [],
    refreshTokens: []
  };
  const res = await db.collection(COLLECTION).insertOne(doc);
  const insertedId = res && res.insertedId ? res.insertedId : (doc._id || String(Date.now()) );
  return { _id: insertedId, ...doc };
}

async function updateById(playerId, update) {
  const db = getDb();
  const idStr = normalizeId(playerId);
  try {
    return await db.collection(COLLECTION).updateOne({ _id: playerId }, update);
  } catch (e) {
    // fallback to scanning and replacing
    const col = db.collection(COLLECTION);
    if (col.find) {
      const docs = await col.find().toArray();
      const idx = docs.findIndex((d) => String(d._id) === idStr);
      if (idx === -1) return { matchedCount: 0 };
      const doc = docs[idx];
      if (update.$set) Object.assign(doc, update.$set);
      if (update.$addToSet) {
        Object.keys(update.$addToSet).forEach((k) => {
          doc[k] = doc[k] || [];
          if (!doc[k].includes(update.$addToSet[k])) doc[k].push(update.$addToSet[k]);
        });
      }
      if (update.$pull) {
        Object.keys(update.$pull).forEach((k) => {
          if (Array.isArray(doc[k])) doc[k] = doc[k].filter((v) => v !== update.$pull[k]);
        });
      }
      return { matchedCount: 1 };
    }
    return { matchedCount: 0 };
  }
}

export async function addRefreshToken(playerId, token) {
  return updateById(playerId, { $addToSet: { refreshTokens: token } });
}

export async function removeRefreshToken(playerId, token) {
  return updateById(playerId, { $pull: { refreshTokens: token } });
}

export async function findByRefreshToken(token) {
  const db = getDb();
  return db.collection(COLLECTION).findOne({ refreshTokens: token });
}

export async function updateLastLogin(playerId) {
  return updateById(playerId, { $set: { lastLogin: new Date() } });
}
