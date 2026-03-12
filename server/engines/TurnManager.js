/**
 * TurnManager.js - Advanced turn management with timeouts and queuing
 */

export class TurnManager {
  constructor(gameEngine) {
    this.engine = gameEngine;
    this.turnQueue = []; // Pending actions during turn
    this.turnTimeoutMs = 0;
    this.turnTimer = null;
  }

  /**
   * Start turn for a player
   * @param {string} playerId - Player ID
   * @param {number} timeoutMs - Turn timeout in milliseconds
   */
  startTurn(playerId, timeoutMs = 30000) {
    this.turnQueue = [];
    this.turnTimeoutMs = timeoutMs;

    if (timeoutMs > 0) {
      this._setTurnTimeout(timeoutMs);
    }
  }

  /**
   * Queue action during turn
   * @param {string} playerId - Player ID  
   * @param {string} action - Action name
   * @param {object} payload - Action data
   * @returns {object} - Result
   */
  queueAction(playerId, action, payload) {
    const result = this.engine.handleAction(playerId, action, payload);

    if (result.valid) {
      this.turnQueue.push({
        playerId,
        action,
        payload,
        timestamp: Date.now(),
        result: result.result
      });
    }

    return result;
  }

  /**
   * End current turn
   * @returns {array} - Queue of executed actions
   */
  endTurn() {
    this._clearTurnTimeout();
    const queue = this.turnQueue;
    this.turnQueue = [];
    return queue;
  }

  /**
   * Skip current turn
   */
  skipTurn() {
    this.endTurn();
    this.engine._nextTurn();
  }

  /**
   * Set turn timeout
   * @private
   */
  _setTurnTimeout(ms) {
    this._clearTurnTimeout();
    this.turnTimer = setTimeout(() => {
      this._onTurnTimeout();
    }, ms);
  }

  /**
   * Clear turn timeout
   * @private
   */
  _clearTurnTimeout() {
    if (this.turnTimer) {
      clearTimeout(this.turnTimer);
      this.turnTimer = null;
    }
  }

  /**
   * Handle turn timeout
   * @private
   */
  _onTurnTimeout() {
    console.log('⏱️ Turn timeout');
    this.skipTurn();
  }

  /**
   * Get turn stats
   * @returns {object}
   */
  getStats() {
    return {
      queuedActions: this.turnQueue.length,
      timeoutMs: this.turnTimeoutMs,
      isActive: this.turnTimer !== null
    };
  }
}
