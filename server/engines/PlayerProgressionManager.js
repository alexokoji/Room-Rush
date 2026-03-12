/**
 * PlayerProgressionManager.js - XP, Levels, Ranking System
 */

class PlayerProgressionManager {
  constructor() {
    this.XP_PER_LEVEL = 5000;
    this.BASE_XP_REWARDS = {
      win: 500,
      loss: 150,
      first_place: 300,
      completion: 100
    };
  }

  /**
   * Award XP to a player for match completion
   * @param {object} player - Player object
   * @param {object} matchResult - Result {won, placement, score, gameName}
   * @returns {object} {xpGained, leveledUp, newLevel, nextLevelXP}
   */
  awardXP(player, matchResult) {
    let xp = this.BASE_XP_REWARDS.completion;

    if (matchResult.won) {
      xp += this.BASE_XP_REWARDS.win;
    } else {
      xp += this.BASE_XP_REWARDS.loss;
    }

    if (matchResult.placement === 1) {
      xp += this.BASE_XP_REWARDS.first_place;
    }

    // Bonus multiplier based on difficulty
    const gameMultipliers = {
      'Quick Math': 1.2,
      'Hangman': 1.15,
      'Number Memory': 1.2,
      'Pattern Match': 1.15,
      'Word Scramble': 1.1
    };
    const multiplier = gameMultipliers[matchResult.gameName] || 1.0;
    xp = Math.round(xp * multiplier);

    // Add to player XP
    player.xp = (player.xp || 0) + xp;

    // Check level up
    const oldLevel = player.level || 1;
    const newLevel = this.calculateLevel(player.xp);
    const leveledUp = newLevel > oldLevel;

    if (leveledUp) {
      player.level = newLevel;
      // Award coins for leveling up
      const coinBonus = 500 * newLevel;
      player.coins = (player.coins || 0) + coinBonus;
    }

    return {
      xpGained: xp,
      leveledUp,
      oldLevel,
      newLevel,
      totalXP: player.xp,
      nextLevelXP: newLevel * this.XP_PER_LEVEL
    };
  }

  /**
   * Calculate level from total XP
   * @param {number} totalXP - Total XP earned
   * @returns {number} Level (minimum 1)
   */
  calculateLevel(totalXP) {
    return Math.max(1, Math.floor(totalXP / this.XP_PER_LEVEL) + 1);
  }

  /**
   * Get XP progress for next level
   * @param {number} totalXP - Total XP earned
   * @returns {object} {current, nextLevel, progress}
   */
  getXPProgress(totalXP) {
    const currentLevel = this.calculateLevel(totalXP);
    const xpForCurrentLevel = (currentLevel - 1) * this.XP_PER_LEVEL;
    const currentXP = totalXP - xpForCurrentLevel;
    const nextLevelXP = this.XP_PER_LEVEL;
    const progress = Math.min(100, Math.round((currentXP / nextLevelXP) * 100));

    return {
      currentXP,
      nextLevelXP,
      progress,
      currentLevel,
      totalXP
    };
  }

  /**
   * Calculate player rank from stats
   * @param {object} player - Player object
   * @returns {number} Rank score (higher is better)
   */
  calculateRankScore(player) {
    const wins = player.stats?.wins || 0;
    const matches = player.stats?.matchesPlayed || 1;
    const level = player.level || 1;
    const achievements = player.achievementsUnlocked || 0;

    const winRate = wins / matches;
    return Math.round(
      wins * 100 +           // Weight wins heavily
      (winRate * 50) +       // Win rate bonus
      (level * 200) +        // Level is important
      (achievements * 15)    // Achievement bonus
    );
  }

  /**
   * Get tier/badge based on level
   * @param {number} level - Player level
   * @returns {object} {name, icon, color, description}
   */
  getTierBadge(level) {
    if (level >= 100) return { name: 'Legendary', icon: '👑', color: '#ffd700', description: 'Ultimate player' };
    if (level >= 50) return { name: 'Master', icon: '⚡', color: '#6dd5a0', description: 'Expert player' };
    if (level >= 25) return { name: 'Elite', icon: '🏆', color: '#9bdcff', description: 'Advanced player' };
    if (level >= 10) return { name: 'Veteran', icon: '⭐', color: '#a066ff', description: 'Experienced player' };
    if (level >= 5) return { name: 'Adept', icon: '📈', color: '#6dd5a0', description: 'Skilled player' };
    return { name: 'Novice', icon: '🌱', color: '#9bdcff', description: 'New player' };
  }

  /**
   * Calculate rewards for a match
   * @param {object} matchResult - Match result object
   * @returns {object} {coins, xp, bonus}
   */
  calculateRewards(matchResult) {
    let coins = matchResult.won ? 150 : 50;
    let bonus = 0;

    if (matchResult.placement === 1) {
      coins += 100;
      bonus += 50; // Bonus XP multiplier
    }

    // Difficulty bonus
    const difficultGames = [
      'Quick Math', 'Hangman', 'Number Memory', 'Pattern Match', 'Word Scramble'
    ];
    if (difficultGames.includes(matchResult.gameName)) {
      coins += 25;
      bonus += 20;
    }

    return { coins, xp: bonus, bonus };
  }
}

export const playerProgressionManager = new PlayerProgressionManager();
