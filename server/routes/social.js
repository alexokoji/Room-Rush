/**
 * routes/social.js - Friends, blocked players, and social interactions
 */

import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getDb } from '../config/database.js';

const router = express.Router();
const PLAYERS_COLLECTION = 'players';
const FRIENDS_COLLECTION = 'friendships';
const BLOCKS_COLLECTION = 'blocks';

/**
 * GET /api/social/friends/:playerId
 * Get list of player's friends
 */
router.get('/friends/:playerId', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const players = db.collection(PLAYERS_COLLECTION);
    const friendships = db.collection(FRIENDS_COLLECTION);

    const player = await players.findOne({ _id: req.params.playerId });
    if (!player) return res.status(404).json({ error: 'Player not found' });

    const friendIds = player.friends || [];
    const friends = await Promise.all(
      friendIds.map(async (id) => {
        const friend = await players.findOne({ _id: id });
        return friend ? {
          _id: friend._id,
          nickname: friend.nickname,
          level: friend.level || 1,
          online: false, // Would check Redis/presence system
          lastSeen: friend.lastSeenAt || null
        } : null;
      })
    );

    res.json({ friends: friends.filter(Boolean) });
  } catch (err) {
    console.error('Error getting friends:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * POST /api/social/friends/add/:targetPlayerId
 * Send friend request
 */
router.post('/friends/add/:targetPlayerId', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const playerId = req.user._id;
    const targetId = req.params.targetPlayerId;

    if (playerId === targetId) {
      return res.status(400).json({ error: 'Cannot friend yourself' });
    }

    const players = db.collection(PLAYERS_COLLECTION);
    const friendships = db.collection(FRIENDS_COLLECTION);

    // Check blocks
    const isBlocked = await friendships.findOne({
      $or: [
        { blocker: playerId, blocked: targetId, type: 'block' },
        { blocker: targetId, blocked: playerId, type: 'block' }
      ]
    });

    if (isBlocked) {
      return res.status(403).json({ error: 'Cannot add blocked player' });
    }

    // Check existing friendship
    const existing = await friendships.findOne({
      $or: [
        { player1: playerId, player2: targetId },
        { player1: targetId, player2: playerId }
      ]
    });

    if (existing) {
      return res.status(400).json({ error: 'Already friends or request pending' });
    }

    // Create friend request
    const friendship = {
      player1: playerId,
      player2: targetId,
      status: 'pending_' + playerId, // Indicates who sent it
      createdAt: new Date()
    };

    await friendships.insertOne(friendship);

    res.json({ 
      success: true, 
      message: 'Friend request sent',
      friendship 
    });
  } catch (err) {
    console.error('Error adding friend:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * POST /api/social/friends/accept/:requesterId
 * Accept friend request
 */
router.post('/friends/accept/:requesterId', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const userId = req.user._id;
    const requesterId = req.params.requesterId;

    const players = db.collection(PLAYERS_COLLECTION);
    const friendships = db.collection(FRIENDS_COLLECTION);

    const friendship = await friendships.findOne({
      $or: [
        { player1: requesterId, player2: userId, status: 'pending_' + requesterId },
        { player1: userId, player2: requesterId, status: 'pending_' + requesterId }
      ]
    });

    if (!friendship) {
      return res.status(404).json({ error: 'No pending request found' });
    }

    // Update friendship to accepted
    await friendships.updateOne(
      { _id: friendship._id },
      { $set: { status: 'accepted', acceptedAt: new Date() } }
    );

    // Add to friends arrays
    await players.updateOne(
      { _id: userId },
      { $addToSet: { friends: requesterId } }
    );

    await players.updateOne(
      { _id: requesterId },
      { $addToSet: { friends: userId } }
    );

    res.json({ 
      success: true, 
      message: 'Friend request accepted'
    });
  } catch (err) {
    console.error('Error accepting friend request:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * POST /api/social/friends/remove/:friendId
 * Remove friend
 */
router.post('/friends/remove/:friendId', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const playerId = req.user._id;
    const friendId = req.params.friendId;

    const players = db.collection(PLAYERS_COLLECTION);
    const friendships = db.collection(FRIENDS_COLLECTION);

    // Remove from friends arrays
    await players.updateOne(
      { _id: playerId },
      { $pull: { friends: friendId } }
    );

    await players.updateOne(
      { _id: friendId },
      { $pull: { friends: playerId } }
    );

    // Mark friendship as ended
    await friendships.updateOne(
      {
        $or: [
          { player1: playerId, player2: friendId },
          { player1: friendId, player2: playerId }
        ]
      },
      { $set: { status: 'ended', endedAt: new Date() } }
    );

    res.json({ success: true, message: 'Friend removed' });
  } catch (err) {
    console.error('Error removing friend:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * POST /api/social/block/:userId
 * Block a player
 */
router.post('/block/:userId', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const playerId = req.user._id;
    const targetId = req.params.userId;

    if (playerId === targetId) {
      return res.status(400).json({ error: 'Cannot block yourself' });
    }

    const players = db.collection(PLAYERS_COLLECTION);
    const friendships = db.collection(FRIENDS_COLLECTION);

    // Create block record
    const block = {
      blocker: playerId,
      blocked: targetId,
      type: 'block',
      createdAt: new Date()
    };

    await friendships.insertOne(block);

    // Remove from friends if they were
    await players.updateOne(
      { _id: playerId },
      { $pull: { friends: targetId } }
    );

    await players.updateOne(
      { _id: targetId },
      { $pull: { friends: playerId } }
    );

    res.json({ success: true, message: 'Player blocked' });
  } catch (err) {
    console.error('Error blocking player:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * GET /api/social/search/:query
 * Search for players by nickname
 */
router.get('/search/:query', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const query = req.params.query.trim();

    if (query.length < 2) {
      return res.status(400).json({ error: 'Query too short' });
    }

    const players = db.collection(PLAYERS_COLLECTION);
    
    const results = await players.find({
      nickname: { $regex: query, $options: 'i' }
    })
      .limit(20)
      .toArray();

    const filtered = results.map(p => ({
      _id: p._id,
      nickname: p.nickname,
      level: p.level || 1
    }));

    res.json({ results: filtered });
  } catch (err) {
    console.error('Error searching players:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
