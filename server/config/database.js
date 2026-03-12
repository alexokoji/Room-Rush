import { MongoClient } from 'mongodb';

let _client = null;
let _inMemory = null;

function createInMemoryDb() {
  const store = new Map();
  return {
    collection(name) {
      if (!store.has(name)) store.set(name, []);
      const arr = store.get(name);
      return {
        async findOne(query) {
          return arr.find((doc) => {
            return Object.keys(query).every((k) => {
              if (k === '_id') return String(doc._id) === String(query._id);
              // Support array queries (e.g. { refreshTokens: token })
              if (Array.isArray(doc[k])) return doc[k].includes(query[k]);
              return doc[k] === query[k];
            });
          }) || null;
        },
        find(query = {}) {
          const results = arr.filter((doc) => {
            return Object.keys(query).every((k) => {
              if (k === '_id') return String(doc._id) === String(query._id);
              // Support comparison operators like { createdAt: { $lt: date } }
              if (query[k] && typeof query[k] === 'object' && !Array.isArray(query[k])) {
                const op = Object.keys(query[k])[0];
                const val = query[k][op];
                if (op === '$lt') return doc[k] < val;
                if (op === '$lte') return doc[k] <= val;
                if (op === '$gt') return doc[k] > val;
                if (op === '$gte') return doc[k] >= val;
                if (op === '$eq') return doc[k] === val;
                if (op === '$ne') return doc[k] !== val;
              }
              if (Array.isArray(doc[k])) return doc[k].includes(query[k]);
              return doc[k] === query[k];
            });
          });
          return {
            toArray: async () => results,
            async toArray() {
              return results;
            }
          };
        },
        async insertOne(doc) {
          const toInsert = { ...doc };
          if (!toInsert._id) toInsert._id = String(Date.now()) + Math.random().toString(36).slice(2, 8);
          arr.push(toInsert);
          return { insertedId: toInsert._id };
        },
        async updateOne(filter, update) {
          const idx = arr.findIndex((doc) => Object.keys(filter).every((k) => doc[k] === filter[k]));
          if (idx === -1) return { matchedCount: 0 };
          const doc = arr[idx];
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
        },
        async deleteMany(query = {}) {
          const before = arr.length;
          for (let i = arr.length - 1; i >= 0; i--) {
            const matches = Object.keys(query).every((k) => {
              if (query[k] && typeof query[k] === 'object') {
                const op = Object.keys(query[k])[0];
                const val = query[k][op];
                if (op === '$lt') return arr[i][k] < val;
                if (op === '$lte') return arr[i][k] <= val;
                if (op === '$gt') return arr[i][k] > val;
                if (op === '$gte') return arr[i][k] >= val;
              }
              return arr[i][k] === query[k];
            });
            if (matches) arr.splice(i, 1);
          }
          return { deletedCount: before - arr.length };
        },
        async deleteOne(query = {}) {
          const idx = arr.findIndex((doc) => Object.keys(query).every((k) => doc[k] === query[k]));
          if (idx === -1) return { deletedCount: 0 };
          arr.splice(idx, 1);
          return { deletedCount: 1 };
        },
        async countDocuments() {
          return arr.length;
        }
      };
    }
  };
}

export async function connectToDatabase(uri) {
  if (!_client) {
    if (!uri) {
      console.warn('MONGODB_URI not provided — using in-memory database for development');
      _inMemory = createInMemoryDb();
      return _inMemory;
    }
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
    });
    await client.connect();
    _client = client;
    console.log('✅ Connected to MongoDB');
  }
  return _client.db();
}

export function getDb() {
  if (_client) return _client.db();
  if (_inMemory) return _inMemory;
  throw new Error('Database not connected');
}

export async function closeDatabase() {
  if (_client) {
    await _client.close();
    _client = null;
  }
  _inMemory = null;
}
