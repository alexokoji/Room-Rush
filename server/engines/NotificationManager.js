/**
 * NotificationManager.js - Real-time notifications and alerts
 */

class NotificationManager {
  constructor() {
    this.notifications = new Map(); // userId -> []
  }

  /**
   * Create a notification
   * @param {string} userId - Player ID
   * @param {string} type - Notification type (achievement, level_up, friend_request, etc)
   * @param {object} data - Notification data {title, message, icon, action}
   * @returns {object} Notification object
   */
  createNotification(userId, type, data) {
    const notification = {
      id: Math.random().toString(36).substr(2, 9),
      userId,
      type,
      title: data.title || 'Notification',
      message: data.message || '',
      icon: data.icon || '📢',
      action: data.action || null,
      createdAt: new Date(),
      read: false,
      expiresAt: new Date(Date.now() + (data.expireHours || 24) * 60 * 60 * 1000)
    };

    if (!this.notifications.has(userId)) {
      this.notifications.set(userId, []);
    }

    this.notifications.get(userId).push(notification);

    // Keep only last 50 notifications
    if (this.notifications.get(userId).length > 50) {
      this.notifications.get(userId).shift();
    }

    return notification;
  }

  /**
   * Get unread notifications for user
   * @param {string} userId - Player ID
   * @returns {array} Unread notifications
   */
  getUnreadNotifications(userId) {
    if (!this.notifications.has(userId)) return [];

    const now = new Date();
    const notifications = this.notifications.get(userId)
      .filter(n => !n.read && n.expiresAt > now);

    return notifications;
  }

  /**
   * Mark notification as read
   * @param {string} userId - Player ID
   * @param {string} notificationId - Notification ID
   */
  markAsRead(userId, notificationId) {
    if (!this.notifications.has(userId)) return;

    const notification = this.notifications.get(userId)
      .find(n => n.id === notificationId);

    if (notification) {
      notification.read = true;
    }
  }

  /**
   * Get notification types with icons
   * @returns {object} Type definitions
   */
  static getNotificationTypes() {
    return {
      achievement_unlocked: {
        icon: '🎖️',
        title: 'Achievement Unlocked',
        color: '#6dd5a0'
      },
      level_up: {
        icon: '⬆️',
        title: 'Level Up!',
        color: '#ffd700'
      },
      tier_reached: {
        icon: '👑',
        title: 'Tier Reached',
        color: '#9bdcff'
      },
      streak: {
        icon: '🔥',
        title: 'Streak',
        color: '#ff6b6b'
      },
      milestone: {
        icon: '🎯',
        title: 'Milestone',
        color: '#a066ff'
      },
      friend_request: {
        icon: '👋',
        title: 'Friend Request',
        color: '#9bdcff'
      },
      match_invite: {
        icon: '🎮',
        title: 'Game Invite',
        color: '#6dd5a0'
      },
      room_waiting: {
        icon: '⏳',
        title: 'Room Waiting',
        color: '#9bdcff'
      },
      seasonal_event: {
        icon: '🎉',
        title: 'Seasonal Event',
        color: '#ffd700'
      },
      daily_reward: {
        icon: '🎁',
        title: 'Daily Reward',
        color: '#6dd5a0'
      }
    };
  }

  /**
   * Trigger common notification events
   */
  static createAchievementNotification(userId, achievementName, achievementIcon) {
    const manager = new NotificationManager();
    return manager.createNotification(userId, 'achievement_unlocked', {
      title: 'Achievement Unlocked!',
      message: `You unlocked: ${achievementName}`,
      icon: achievementIcon,
      expireHours: 6
    });
  }

  static createLevelUpNotification(userId, newLevel, rewards) {
    const manager = new NotificationManager();
    return manager.createNotification(userId, 'level_up', {
      title: `Level ${newLevel}!`,
      message: `You earned ${rewards.coins} coins!`,
      icon: '⬆️',
      action: { type: 'view_profile' },
      expireHours: 12
    });
  }

  static createStreakNotification(userId, streak) {
    const manager = new NotificationManager();
    return manager.createNotification(userId, 'streak', {
      title: `${streak} Win Streak!`,
      message: 'Keep it up!',
      icon: '🔥',
      expireHours: 24
    });
  }
}

export const notificationManager = new NotificationManager();
