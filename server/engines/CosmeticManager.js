/**
 * cosmetics.js - Cosmetics and customization system
 */

export class CosmeticManager {
  constructor() {
    this.cosmetics = new Map(); // id -> cosmetic config
    this.playerCosmetics = new Map(); // playerId -> Set<cosmeticId>
    this.playerActive = new Map(); // playerId -> { frameId, titleId, avatarId }
    this._initializeCosmetics();
  }

  _initializeCosmetics() {
    // Avatar Frames
    this.register({
      id: 'frame_gold',
      name: 'Gold Frame',
      category: 'frame',
      description: 'Prestigious golden frame',
      rarity: 'epic',
      cost: 10000
    });

    this.register({
      id: 'frame_diamond',
      name: 'Diamond Frame',
      category: 'frame',
      description: 'Rare diamond frame',
      rarity: 'legendary',
      cost: 50000
    });

    this.register({
      id: 'frame_fire',
      name: 'Fire Frame',
      category: 'frame',
      description: 'Flaming hot frame',
      rarity: 'epic',
      cost: 8000
    });

    // Titles
    this.register({
      id: 'title_winner',
      name: 'The Winner',
      category: 'title',
      description: 'For those who win a lot',
      rarity: 'rare',
      cost: 5000
    });

    this.register({
      id: 'title_legend',
      name: 'Legend',
      category: 'title',
      description: 'Reserved for true legends',
      rarity: 'legendary',
      cost: 100000
    });

    this.register({
      id: 'title_speedster',
      name: 'Speedster',
      category: 'title',
      description: 'For the fastest fingers',
      rarity: 'rare',
      cost: 5000
    });

    this.register({
      id: 'title_mastermind',
      name: 'Mastermind',
      category: 'title',
      description: 'For the sharpest minds',
      rarity: 'epic',
      cost: 15000
    });

    // Avatars
    this.register({
      id: 'avatar_robot',
      name: 'Robot Avatar',
      category: 'avatar',
      description: 'Sleek robot avatar',
      rarity: 'rare',
      cost: 5000,
      emoji: '🤖'
    });

    this.register({
      id: 'avatar_astronaut',
      name: 'Astronaut Avatar',
      category: 'avatar',
      description: 'Space explorer',
      rarity: 'epic',
      cost: 8000,
      emoji: '👨‍🚀'
    });

    this.register({
      id: 'avatar_ghost',
      name: 'Ghost Avatar',
      category: 'avatar',
      description: 'Spooky ghost',
      rarity: 'common',
      cost: 1000,
      emoji: '👻'
    });

    this.register({
      id: 'avatar_ninja',
      name: 'Ninja Avatar',
      category: 'avatar',
      description: 'Mysterious ninja',
      rarity: 'rare',
      cost: 5000,
      emoji: '🥷'
    });

    this.register({
      id: 'avatar_wizard',
      name: 'Wizard Avatar',
      category: 'avatar',
      description: 'Magical wizard',
      rarity: 'epic',
      cost: 8000,
      emoji: '🧙'
    });

    // Emotes
    this.register({
      id: 'emote_victory',
      name: 'Victory',
      category: 'emote',
      description: 'Victory dance',
      rarity: 'common',
      cost: 1000,
      emoji: '🎉'
    });

    this.register({
      id: 'emote_laugh',
      name: 'Laugh',
      category: 'emote',
      description: 'Good laugh',
      rarity: 'common',
      cost: 1000,
      emoji: '😂'
    });

    this.register({
      id: 'emote_crying',
      name: 'Crying',
      category: 'emote',
      description: 'Almost winning',
      rarity: 'common',
      cost: 1000,
      emoji: '😭'
    });
  }

  register(cosmetic) {
    this.cosmetics.set(cosmetic.id, cosmetic);
  }

  /**
   * Buy cosmetic for player
   * @param {string} playerId - Player ID
   * @param {string} cosmeticId - Cosmetic ID
   * @param {number} playerCoins - Player coins balance
   * @returns {object} - { success, message, newBalance }
   */
  buyCosmeticItem(playerId, cosmeticId, playerCoins) {
    const cosmetic = this.cosmetics.get(cosmeticId);
    if (!cosmetic) {
      return { success: false, message: 'Cosmetic not found' };
    }

    if (playerCoins < cosmetic.cost) {
      return { success: false, message: 'Insufficient coins' };
    }

    if (!this.playerCosmetics.has(playerId)) {
      this.playerCosmetics.set(playerId, new Set());
    }

    this.playerCosmetics.get(playerId).add(cosmeticId);

    return {
      success: true,
      message: `Purchased ${cosmetic.name}!`,
      newBalance: playerCoins - cosmetic.cost
    };
  }

  /**
   * Get player cosmetics
   * @param {string} playerId - Player ID
   * @returns {array}
   */
  getPlayerCosmetics(playerId) {
    const cosmeticIds = this.playerCosmetics.get(playerId) || new Set();
    return Array.from(cosmeticIds).map((id) => this.cosmetics.get(id));
  }

  /**
   * Equip cosmetic
   * @param {string} playerId - Player ID
   * @param {string} cosmeticId - Cosmetic ID
   * @param {boolean} equip - Equip or unequip
   */
  equipCosmetic(playerId, cosmeticId, equip = true) {
    const cosmetic = this.cosmetics.get(cosmeticId);
    if (!cosmetic) return false;

    if (!this.playerActive.has(playerId)) {
      this.playerActive.set(playerId, { frameId: null, titleId: null, avatarId: null });
    }

    const active = this.playerActive.get(playerId);

    if (equip) {
      if (cosmetic.category === 'frame') active.frameId = cosmeticId;
      else if (cosmetic.category === 'title') active.titleId = cosmeticId;
      else if (cosmetic.category === 'avatar') active.avatarId = cosmeticId;
    } else {
      if (cosmetic.category === 'frame') active.frameId = null;
      else if (cosmetic.category === 'title') active.titleId = null;
      else if (cosmetic.category === 'avatar') active.avatarId = null;
    }

    return true;
  }

  /**
   * Get player active cosmetics
   * @param {string} playerId - Player ID
   * @returns {object}
   */
  getPlayerActiveCosmetics(playerId) {
    return this.playerActive.get(playerId) || { frameId: null, titleId: null, avatarId: null };
  }

  /**
   * Get cosmetics by category
   * @param {string} category - Category (frame, title, avatar, emote)
   * @returns {array}
   */
  getCosmeticsByCategory(category) {
    return Array.from(this.cosmetics.values()).filter((c) => c.category === category);
  }

  /**
   * Get all cosmetics
   * @returns {array}
   */
  getAllCosmetics() {
    return Array.from(this.cosmetics.values());
  }
}

export const cosmeticManager = new CosmeticManager();
