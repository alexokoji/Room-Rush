/**
 * GamePluginManager.js - Manages game registration and instantiation
 */

export class GamePluginManager {
  static instance = null;

  constructor() {
    if (GamePluginManager.instance) {
      return GamePluginManager.instance;
    }

    this.games = new Map(); // name -> gameClass
    this.instances = new Map(); // roomId -> gameInstance

    GamePluginManager.instance = this;
  }

  /**
   * Register a game plugin
   * @param {string} name - Unique game name
   * @param {class} GameClass - Extends GameEngine
   */
  register(name, GameClass) {
    if (this.games.has(name)) {
      console.warn(`⚠️ Game ${name} already registered, overwriting`);
    }
    this.games.set(name, GameClass);
    console.log(`📦 Registered game: ${name}`);
  }

  /**
   * Create game instance
   * @param {string} roomId - Room ID
   * @param {string} gameName - Game name
   * @param {array} players - Player list
   * @param {object} settings - Custom settings
   * @returns {GameEngine}
   */
  createGame(roomId, gameName, players, settings = {}) {
    if (!this.games.has(gameName)) {
      throw new Error(`Game not found: ${gameName}`);
    }

    const GameClass = this.games.get(gameName);
    const instance = new GameClass(settings);
    instance.initialize(players);

    this.instances.set(roomId, instance);
    console.log(`🎮 Created game instance: ${gameName} in room ${roomId}`);

    return instance;
  }

  /**
   * Get game instance
   * @param {string} roomId - Room ID
   * @returns {GameEngine|null}
   */
  getGame(roomId) {
    return this.instances.get(roomId) || null;
  }

  /**
   * Remove game instance
   * @param {string} roomId - Room ID
   */
  removeGame(roomId) {
    this.instances.delete(roomId);
  }

  /**
   * List available games
   * @returns {array}
   */
  listGames() {
    return Array.from(this.games.keys());
  }

  /**
   * Get game info
   * @param {string} gameName - Game name
   * @returns {object|null}
   */
  getGameInfo(gameName) {
    if (!this.games.has(gameName)) return null;
    const GameClass = this.games.get(gameName);
    const instance = new GameClass();
    return {
      name: instance.name,
      minPlayers: instance.minPlayers,
      maxPlayers: instance.maxPlayers,
      timePerTurn: instance.timePerTurn,
      asyncTurns: instance.asyncTurns
    };
  }

  /**
   * Clear all instances (for testing/cleanup)
   */
  clearAll() {
    this.instances.clear();
  }
}

// Export singleton
export const gamePluginManager = new GamePluginManager();
