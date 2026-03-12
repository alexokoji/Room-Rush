/**
 * DailyChallenge.js - Daily/Weekly challenges and events
 */

class DailyChallenge {
  constructor() {
    this.challenges = [];
    this.generateDailyChallenges();
  }

  /**
   * Generate daily challenges (resets at midnight UTC)
   */
  generateDailyChallenges() {
    const games = [
      'Tic Tac Toe', 'Rock Paper Scissors', 'Memory Match', 'Quiz Master',
      'Trivia Duel', 'Dice Roller', 'Higher or Lower', 'Number Guess',
      'Word Scramble', 'Coin Flip', 'Speed Clicking', 'Hangman',
      'Dice Race', 'Pattern Match', 'Quick Math', 'Number Memory',
      'Color Match', 'Reaction Test'
    ];

    this.challenges = [
      {
        id: 'daily_1',
        title: 'Daily Grind',
        description: 'Play 5 matches of any game',
        icon: '🎮',
        requirement: { type: 'matches', count: 5 },
        rewards: { coins: 250, xp: 150 },
        resetTime: this.getNextMidnight()
      },
      {
        id: 'daily_2',
        title: 'Winning Streak',
        description: 'Win 3 matches in a row',
        icon: '🔥',
        requirement: { type: 'win_streak', count: 3 },
        rewards: { coins: 500, xp: 300 },
        resetTime: this.getNextMidnight()
      },
      {
        id: 'daily_3',
        title: 'Game Master',
        description: `Win a match of ${games[Math.floor(Math.random() * games.length)]}`,
        icon: '👑',
        requirement: { type: 'win_specific_game', game: games[Math.floor(Math.random() * games.length)] },
        rewards: { coins: 350, xp: 200 },
        resetTime: this.getNextMidnight()
      },
      {
        id: 'daily_4',
        title: 'Speed King',
        description: 'Win a match in under 2 minutes',
        icon: '⚡',
        requirement: { type: 'quick_win', seconds: 120 },
        rewards: { coins: 300, xp: 180 },
        resetTime: this.getNextMidnight()
      },
      {
        id: 'daily_5',
        title: 'Comeback Kid',
        description: 'Win when you were behind',
        icon: '📈',
        requirement: { type: 'comeback_win' },
        rewards: { coins: 400, xp: 250 },
        resetTime: this.getNextMidnight()
      }
    ];

    return this.challenges;
  }

  /**
   * Get challenges for a player
   * @param {object} player - Player object with stats
   * @returns {array} Active challenges with progress
   */
  getActiveChallenges(player) {
    const playerProgress = player.dailyChallengeProgress || {};
    
    return this.challenges.map(challenge => {
      const progress = playerProgress[challenge.id] || { completed: false, progress: 0 };
      
      return {
        ...challenge,
        completed: progress.completed,
        progress: progress.progress,
        progressPercent: Math.min(100, Math.round((progress.progress / challenge.requirement.count) * 100))
      };
    });
  }

  /**
   * Check if challenge is completed
   * @param {string} challengeId - Challenge ID
   * @param {object} matchResult - Match result
   * @returns {boolean} Whether challenge was completed
   */
  checkCompletion(challengeId, matchResult) {
    const challenge = this.challenges.find(c => c.id === challengeId);
    if (!challenge) return false;

    const { type } = challenge.requirement;

    switch (type) {
      case 'matches':
        return matchResult.matches >= challenge.requirement.count;
      case 'win_streak':
        return matchResult.streak >= challenge.requirement.count;
      case 'win_specific_game':
        return matchResult.game === challenge.requirement.game && matchResult.won;
      case 'quick_win':
        return matchResult.won && matchResult.duration <= challenge.requirement.seconds;
      case 'comeback_win':
        return matchResult.won && matchResult.wasLosing;
      default:
        return false;
    }
  }

  /**
   * Get next reset time (midnight UTC)
   * @returns {Date}
   */
  getNextMidnight() {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    tomorrow.setUTCHours(0, 0, 0, 0);
    return tomorrow;
  }

  /**
   * Get weekly challenges
   * @returns {array} Weekly challenge definitions
   */
  getWeeklyChallenges() {
    return [
      {
        id: 'weekly_1',
        title: 'Weekly Champion',
        description: 'Win 25 matches this week',
        icon: '🏆',
        requirement: { type: 'weekly_wins', count: 25 },
        rewards: { coins: 2000, xp: 1000 },
        progress: 0
      },
      {
        id: 'weekly_2',
        title: 'Completionist',
        description: 'Play all 18 different games',
        icon: '🎯',
        requirement: { type: 'play_all_games', count: 18 },
        rewards: { coins: 1500, xp: 800 }
      },
      {
        id: 'weekly_3',
        title: 'Multi-Game Master',
        description: 'Win at least 5 different games',
        icon: '🌟',
        requirement: { type: 'win_different_games', count: 5 },
        rewards: { coins: 1200, xp: 600 }
      },
      {
        id: 'weekly_4',
        title: 'Endurance Champion',
        description: 'Play for 5 straight hours',
        icon: '⏱️',
        requirement: { type: 'playtime', minutes: 300 },
        rewards: { coins: 1000, xp: 500 }
      }
    ];
  }

  /**
   * Get seasonal event
   * @returns {object} Current seasonal event
   */
  getSeasonalEvent() {
    const month = new Date().getMonth();
    
    const events = {
      0: { name: 'Winter Wonderland', theme: 'snow', multiplier: 1.2, icon: '❄️' },
      1: { name: 'Love Month', theme: 'hearts', multiplier: 1.15, icon: '💝' },
      2: { name: 'Spring Awakening', theme: 'flowers', multiplier: 1.2, icon: '🌸' },
      3: { name: 'April Mayhem', theme: 'chaos', multiplier: 1.1, icon: '🎲' },
      4: { name: 'Summer Start', theme: 'sunny', multiplier: 1.3, icon: '☀️' },
      5: { name: 'Beach Bash', theme: 'beach', multiplier: 1.25, icon: '🏖️' },
      6: { name: 'Mid-Summer', theme: 'tropical', multiplier: 1.2, icon: '🌴' },
      7: { name: 'August Ascent', theme: 'climb', multiplier: 1.15, icon: '⛰️' },
      8: { name: 'Back to School', theme: 'study', multiplier: 1.1, icon: '📚' },
      9: { name: 'Spooky Season', theme: 'halloween', multiplier: 1.35, icon: '👻' },
      10: { name: 'Thankful Times', theme: 'harvest', multiplier: 1.2, icon: '🎃' },
      11: { name: 'Holiday Rush', theme: 'festive', multiplier: 1.4, icon: '🎄' }
    };

    return {
      ...events[month],
      month,
      active: true
    };
  }
}

export const dailyChallenge = new DailyChallenge();
