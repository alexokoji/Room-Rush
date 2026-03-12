/**
 * SocketManager.js - Singleton socket connection manager
 * Handles reconnection, event handling, and message queueing
 */

export class SocketManager {
  static instance = null;

  constructor() {
    if (SocketManager.instance) {
      return SocketManager.instance;
    }

    this.socket = null;
    this.isConnected = false;
    this.isAuthenticated = false;
    this.token = null;
    this.pendingMessages = [];
    this.listeners = new Map(); // event -> Set<handler>
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.reconnectDelay = 1000;

    SocketManager.instance = this;
  }

  /**
   * Get or create singleton instance
   */
  static getInstance() {
    if (!SocketManager.instance) {
      new SocketManager();
    }
    return SocketManager.instance;
  }

  /**
   * Connect with optional authentication
   * @param {string} token - JWT token for authentication
   */
  async connect(token = null) {
    return new Promise((resolve, reject) => {
      try {
        if (this.socket && this.isConnected) {
          resolve(this.socket);
          return;
        }

        this.token = token;
        const options = {};

        if (token) {
          options.auth = { token };
        }

        this.socket = window.io('http://localhost:3000', options);

        this.socket.on('connect', () => {
          this.isConnected = true;
          this.reconnectAttempts = 0;
          this.reconnectDelay = 1000;
          console.log(`✅ Socket connected: ${this.socket.id}`);
          this.emit('socket:connected', { socketId: this.socket.id });
          this._flushPendingMessages();
          resolve(this.socket);
        });

        this.socket.on('disconnect', (reason) => {
          this.isConnected = false;
          console.log(`❌ Socket disconnected: ${reason}`);
          this.emit('socket:disconnected', { reason });
          this._scheduleReconnect();
        });

        this.socket.on('error', (error) => {
          console.error('Socket error:', error);
          this.emit('socket:error', { error });
        });

        this.socket.on('auth_success', () => {
          this.isAuthenticated = true;
          console.log('✅ Socket authenticated');
          this.emit('socket:authenticated', {});
        });

        this.socket.on('auth_error', (error) => {
          this.isAuthenticated = false;
          console.error('Socket auth error:', error);
          this.emit('socket:auth_error', { error });
        });
      } catch (err) {
        console.error('Socket connection error:', err);
        reject(err);
      }
    });
  }

  /**
   * Connect to a specific namespace
   * @param {string} namespace - Socket.io namespace (e.g., '/lobby', '/room/123')
   * @param {string} token - JWT token
   * @returns {SocketIOClient}
   */
  connectToNamespace(namespace, token = null) {
    const options = {};
    if (token) {
      options.auth = { token };
    }

    const ns = window.io(namespace, options);
    return ns;
  }

  /**
   * Emit event to all listeners
   * @param {string} event - Event name
   * @param {any} data - Event data
   */
  emit(event, data = {}) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    const handlers = this.listeners.get(event);
    handlers.forEach((handler) => {
      try {
        handler(data);
      } catch (err) {
        console.error(`Error in listener for ${event}:`, err);
      }
    });
  }

  /**
   * Register event listener
   * @param {string} event - Event name
   * @param {function} handler - Handler function
   * @returns {function} - Unsubscribe function
   */
  on(event, handler) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(handler);

    // Return unsubscribe function
    return () => {
      this.listeners.get(event).delete(handler);
    };
  }

  /**
   * Send socket message, queue if not connected
   * @param {string} event - Event name
   * @param {any} data - Message data
   * @param {function} callback - Optional callback
   */
  send(event, data = {}, callback = null) {
    if (!this.socket) {
      console.warn(`⚠️ Socket not initialized, queueing message: ${event}`);
      this.pendingMessages.push({ event, data, callback });
      return;
    }

    if (callback) {
      this.socket.emit(event, data, callback);
    } else {
      this.socket.emit(event, data);
    }
  }

  /**
   * Send with acknowledgment (promise)
   * @param {string} event - Event name
   * @param {any} data - Message data
   * @returns {Promise}
   */
  request(event, data = {}) {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Socket not connected'));
        return;
      }
      this.socket.emit(event, data, (response) => {
        if (response && response.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      });
    });
  }

  /**
   * Listen to socket event and emit local event
   * @param {string} socketEvent - Socket event name
   * @param {string} localEvent - Local event name (optional, defaults to socketEvent)
   */
  relay(socketEvent, localEvent = null) {
    if (!this.socket) {
      console.warn(`⚠️ Socket not initialized, cannot relay ${socketEvent}`);
      return;
    }
    this.socket.on(socketEvent, (data) => {
      this.emit(localEvent || socketEvent, data);
    });
  }

  /**
   * Get current socket instance
   * @returns {SocketIOClient}
   */
  getSocket() {
    return this.socket;
  }

  /**
   * Check connection status
   * @returns {boolean}
   */
  isReady() {
    return this.isConnected && this.socket !== null;
  }

  /**
   * Disconnect socket
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.isAuthenticated = false;
    }
  }

  /**
   * Flush pending messages
   * @private
   */
  _flushPendingMessages() {
    while (this.pendingMessages.length > 0) {
      const { event, data, callback } = this.pendingMessages.shift();
      console.log(`📤 Flushing queued message: ${event}`);
      if (callback) {
        this.socket.emit(event, data, callback);
      } else {
        this.socket.emit(event, data);
      }
    }
  }

  /**
   * Schedule reconnection attempt
   * @private
   */
  _scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('❌ Max reconnection attempts reached');
      this.emit('socket:max_reconnect_failed', {});
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(this.reconnectDelay * (2 ** (this.reconnectAttempts - 1)), 30000);
    console.log(`🔄 Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

    setTimeout(() => {
      if (!this.isConnected && this.token) {
        this.connect(this.token).catch((err) => {
          console.error('Reconnection failed:', err);
        });
      }
    }, delay);
  }
}

// Export singleton instance
export const socketManager = new SocketManager();
