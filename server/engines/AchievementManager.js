/**
 * achievements.js - Player achievements system
 */

export class Achievement {
  constructor(id, name, description, icon, condition) {
    this.id = id;
    this.name = name;
    this.description = description;
    this.icon = icon; // emoji or image
    this.condition = condition; // function to check if unlocked
    this.rarity = 'common'; // common, rare, epic, legendary
  }
}

export class AchievementManager {
  constructor() {
    this.achievements = new Map();
    this.playerAchievements = new Map(); // playerId -> Set<achievementId>
    this._initializeAchievements();
  }

  _initializeAchievements() {
    // First Win
    this.register(
      new Achievement(
        'first_win',
        'First Win',
        'Win your first game',
        '🏆',
        (stats) => stats.wins >= 1
      )
    );

    // 10 Wins
    this.register(
      new Achievement(
        'ten_wins',
        '10 Wins',
        'Win 10 games',
        '💪',
        (stats) => stats.wins >= 10
      )
    );

    // 50 Wins
    this.register(
      new Achievement(
        'fifty_wins',
        '50 Wins',
        'Win 50 games',
        '👑',
        (stats) => stats.wins >= 50
      )
    );

    // 100 Matches
    this.register(
      new Achievement(
        'hundred_matches',
        'Century',
        'Play 100 games',
        '💯',
        (stats) => stats.totalMatches >= 100
      )
    );

    // Perfect Streak
    this.register(
      new Achievement(
        'perfect_streak',
        'Perfect Streak',
        'Win 5 games in a row',
        '🔥',
        (stats) => stats.winStreak >= 5
      )
    );

    // Master of Dice
    this.register(
      new Achievement(
        'master_of_dice',
        'Master of Dice',
        'Win 10 games of Dice games',
        '🎲',
        (stats) => stats.byGame?.['Dice Roller']?.won >= 10
      )
    );

    // Pattern Genius
    this.register(
      new Achievement(
        'pattern_genius',
        'Pattern Genius',
        'Reach level 20 in Pattern Match',
        '✨',
        (stats) => stats.bestLevels?.['Pattern Match'] >= 20
      )
    );

    // Speedster
    this.register(
      new Achievement(
        'speedster',
        'Speedster',
        'Get 100+ clicks in Speed Clicking',
        '⚡',
        (stats) => stats.maxClicks >= 100
      )
    );

    // Math Whiz
    this.register(
      new Achievement(
        'math_whiz',
        'Math Whiz',
        'Solve 50 math problems correctly',
        '🧮',
        (stats) => stats.mathSolved >= 50
      )
    );

    // Trivia Master
    this.register(
      new Achievement(
        'trivia_master',
        'Trivia Master',
        'Answer 100 trivia questions correctly',
        '🧠',
        (stats) => stats.triviaCorrect >= 100
      )
    );

    // Word Champion
    this.register(
      new Achievement(
        'word_champion',
        'Word Champion',
        'Unscramble 20 words correctly',
        '📝',
        (stats) => stats.wordsUnscrambled >= 20
      )
    );

    // High Roller
    this.register(
      new Achievement(
        'high_roller',
        'High Roller',
        'Score over 1000 points in a single game',
        '1️⃣',
        (stats) => stats.maxScore >= 1000
      )
    );

    // Play All
    this.register(
      new Achievement(
        'play_all',
        'Game Collector',
        'Play all 18 games',
        '🎮',
        (stats) => Object.keys(stats.byGame || {}).length >= 18
      )
    );
  }

  register(achievement) {
    this.achievements.set(achievement.id, achievement);
  }

  /**
   * Check and unlock achievements for player
   * @param {string} playerId - Player ID
   * @param {object} stats - Player stats
   * @returns {array} - Newly unlocked achievements
   */
  checkAndUnlock(playerId, stats) {
    if (!this.playerAchievements.has(playerId)) {
      this.playerAchievements.set(playerId, new Set());
    }

    const playerAchievements = this.playerAchievements.get(playerId);
    const newlyUnlocked = [];

    this.achievements.forEach((achievement) => {
      if (!playerAchievements.has(achievement.id)) {
        if (achievement.condition(stats)) {
          playerAchievements.add(achievement.id);
          newlyUnlocked.push(achievement);
        }
      }
    });

    return newlyUnlocked;
  }

  /**
   * Get player achievements
   * @param {string} playerId - Player ID
   * @returns {array} - Achievements
   */
  getPlayerAchievements(playerId) {
    const playerAchievementIds = this.playerAchievements.get(playerId) || new Set();
    return Array.from(playerAchievementIds).map((id) => this.achievements.get(id));
  }

  /**
   * Get all achievements
   * @returns {array}
   */
  getAllAchievements() {
    return Array.from(this.achievements.values());
  }
}

export const achievementManager = new AchievementManager();
