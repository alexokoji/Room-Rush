/**
 * StateManager.js - Global game state management
 * Reactive state updates with observer pattern
 */

export class StateManager {
  static instance = null;

  constructor() {
    if (StateManager.instance) {
      return StateManager.instance;
    }

    // Global state object
    this.state = {
      // Player
      currentPlayer: null, // { _id, nickname, stats, cosmetics, joinedAt }
      currentToken: null,
      currentRefreshToken: null,

      // Room
      currentRoom: null, // { _id, code, hostId, gameName, maxPlayers, players, state }
      currentRoomNamespace: null, // Socket.io namespace instance

      // Lobby
      availableRooms: [], // List of rooms browsable from lobby
      onlinePlayers: [],

      // UI
      currentScreen: 'login', // login, lobby, room, game, results
      isLoading: false,
      error: null,

      // Game
      gameState: null,
      gameData: {
        selectedGame: null,
        difficulty: 'normal',
        timeLimit: 60,
        settings: {}
      }
    };

    // Observers: array of callbacks for state changes
    this.observers = new Map(); // path -> Set<callback>

    StateManager.instance = this;
  }

  /**
   * Get or create singleton instance
   */
  static getInstance() {
    if (!StateManager.instance) {
      new StateManager();
    }
    return StateManager.instance;
  }

  /**
   * Get a value from state (deep path support)
   * @param {string} path - State path (e.g., 'currentPlayer.nickname')
   * @param {any} defaultValue - Default if not found
   * @returns {any}
   */
  get(path, defaultValue = null) {
    const keys = path.split('.');
    let value = this.state;

    for (const key of keys) {
      if (value && typeof value === 'object' && key in value) {
        value = value[key];
      } else {
        return defaultValue;
      }
    }

    return value !== undefined ? value : defaultValue;
  }

  /**
   * Set a value in state (triggers observers)
   * @param {string} path - State path
   * @param {any} value - New value
   * @param {boolean} merge - Merge if object (default: true)
   */
  set(path, value, merge = true) {
    const keys = path.split('.');
    const lastKey = keys.pop();

    // Navigate to parent
    let obj = this.state;
    for (const key of keys) {
      if (!(key in obj)) {
        obj[key] = {};
      }
      obj = obj[key];
    }

    // Get old value
    const oldValue = obj[lastKey];

    // Set or merge
    if (merge && typeof oldValue === 'object' && typeof value === 'object') {
      obj[lastKey] = { ...oldValue, ...value };
    } else {
      obj[lastKey] = value;
    }

    // Notify observers
    this._notifyObservers(path, obj[lastKey], oldValue);
  }

  /**
   * Batch update multiple state values
   * @param {object} updates - Map of path -> value
   */
  batch(updates) {
    Object.entries(updates).forEach(([path, value]) => {
      this.set(path, value);
    });
  }

  /**
   * Subscribe to state changes
   * @param {string} path - State path (supports wildcards: 'currentPlayer.*', '*')
   * @param {function} callback - Called on change
   * @returns {function} - Unsubscribe function
   */
  watch(path, callback) {
    if (!this.observers.has(path)) {
      this.observers.set(path, new Set());
    }
    this.observers.get(path).add(callback);

    // Return unsubscribe function
    return () => {
      this.observers.get(path).delete(callback);
    };
  }

  /**
   * One-time reaction to state change
   * @param {string} path - State path
   * @param {function} callback - Called once on change
   */
  watchOnce(path, callback) {
    const unwatch = this.watch(path, (newValue, oldValue) => {
      unwatch();
      callback(newValue, oldValue);
    });
  }

  /**
   * Subscribe to all state changes
   * @param {function} callback
   * @returns {function} - Unsubscribe function
   */
  watchAll(callback) {
    return this.watch('*', callback);
  }

  /**
   * Reset to initial state
   */
  reset() {
    this.state = {
      currentPlayer: null,
      currentToken: null,
      currentRefreshToken: null,
      currentRoom: null,
      currentRoomNamespace: null,
      availableRooms: [],
      onlinePlayers: [],
      currentScreen: 'login',
      isLoading: false,
      error: null,
      gameState: null,
      gameData: {
        selectedGame: null,
        difficulty: 'normal',
        timeLimit: 60,
        settings: {}
      }
    };
    this._notifyObservers('*', this.state, null);
  }

  /**
   * Get entire state (for debugging)
   * @returns {object}
   */
  getState() {
    return JSON.parse(JSON.stringify(this.state));
  }

  /**
   * Notify observers of state changes
   * @private
   */
  _notifyObservers(path, newValue, oldValue) {
    const pathParts = path.split('.');
    const exactPath = path;
    const parentPath = pathParts.slice(0, -1).join('.');
    const wildcard = pathParts[0] + '.*';

    // Notify exact path observers
    if (this.observers.has(exactPath)) {
      this.observers.get(exactPath).forEach((callback) => {
        try {
          callback(newValue, oldValue);
        } catch (err) {
          console.error(`Error in observer for ${exactPath}:`, err);
        }
      });
    }

    // Notify wildcard observers
    if (this.observers.has(wildcard)) {
      this.observers.get(wildcard).forEach((callback) => {
        try {
          callback(newValue, oldValue);
        } catch (err) {
          console.error(`Error in observer for ${wildcard}:`, err);
        }
      });
    }

    // Notify global observers
    if (this.observers.has('*')) {
      this.observers.get('*').forEach((callback) => {
        try {
          callback(newValue, oldValue, path);
        } catch (err) {
          console.error(`Error in global observer:`, err);
        }
      });
    }
  }
}

// Export singleton instance
export const stateManager = new StateManager();
