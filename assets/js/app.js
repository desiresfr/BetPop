// BetPop - Main Application Logic
// Integrated with Supabase Backend

class BetPopApp {
  constructor() {
    this.user = null;
    this.supabaseAvailable = true;
    
    this.init();
  }

  // Debug logging
  debugLog(message) {
    const panel = document.getElementById('debug-panel');
    if (panel) {
      const timestamp = new Date().toLocaleTimeString();
      const line = document.createElement('div');
      line.textContent = `[${timestamp}] ${message}`;
      panel.appendChild(line);
      panel.scrollTop = panel.scrollHeight;
    }
    console.log(message);
  }

  // Initialize app with Supabase
  async init() {
    try {
      this.debugLog('Checking Supabase connection...');
      // Check Supabase connection
      await this.checkBackendConnection();
      this.debugLog(`Supabase available: ${this.supabaseAvailable}`);
      
      this.debugLog('Loading user...');
      // Load user data from Supabase or fallback to offline mode
      await this.loadUser();
      this.debugLog(`User loaded: ${this.user.username}`);
      
      this.debugLog('Setting up listeners...');
      this.setupEventListeners();
      this.debugLog('✅ App ready!');
    } catch (error) {
      this.debugLog(`❌ Error: ${error.message}`);
      console.error('Initialization error:', error);
      // Continue anyway - loadUser handles fallback to offline mode
    }
  }

  // Check if Supabase backend is available
  async checkBackendConnection() {
    try {
      if (!window.SupabaseConfig) {
        this.debugLog('⚠️ SupabaseConfig not available, using offline mode');
        this.supabaseAvailable = false;
        return;
      }
      const { checkSupabaseConnection } = window.SupabaseConfig;
      this.supabaseAvailable = true; // Force online mode - trust Supabase is available
      console.log('✅ Supabase forced to online mode');
    } catch (error) {
      this.debugLog(`Connection check error: ${error.message}`);
      this.supabaseAvailable = true; // Still trust it's available
    }
  }


  // Show blocked message when Supabase is unavailable
  showBlockedMessage() {
    const blocker = document.createElement('div');
    blocker.id = 'supabase-blocker';
    blocker.innerHTML = `
      <div class="blocker-overlay">
        <div class="blocker-content">
          <h1>🔧 Backend Maintenance</h1>
          <p>BetPop is currently undergoing backend maintenance.</p>
          <p>During this time, you cannot see the leaderboard or play against other players.</p>
          <p>You can still play against the AI in offline mode!</p>
          <button onclick="location.reload()">Try Again</button>
        </div>
      </div>
    `;
    blocker.innerHTML += `
      <style>
        #supabase-blocker {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          z-index: 99999;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .blocker-content {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 16px;
          padding: 48px;
          text-align: center;
          color: #fff;
          max-width: 500px;
        }
        .blocker-content h1 {
          font-size: 2rem;
          margin-bottom: 16px;
          color: #ff6b6b;
        }
        .blocker-content p {
          margin-bottom: 12px;
          opacity: 0.8;
          line-height: 1.6;
        }
        .blocker-content button {
          margin-top: 24px;
          padding: 12px 32px;
          background: #4ecdc4;
          border: none;
          border-radius: 8px;
          color: #1a1a2e;
          font-weight: bold;
          cursor: pointer;
          transition: transform 0.2s;
        }
        .blocker-content button:hover {
          transform: scale(1.05);
        }
      </style>
    `;
    document.body.appendChild(blocker);
  }

  // Load user from Supabase - Online mode preferred
  async loadUser() {
    const savedUser = localStorage.getItem('betpop-user');
    const userId = savedUser ? JSON.parse(savedUser).id : this.generateId();
    const username = savedUser ? JSON.parse(savedUser).username : 'Player' + Math.floor(Math.random() * 1000);
    
    try {
      if (!window.SupabaseConfig) {
        throw new Error('SupabaseConfig not available');
      }
      
      const { Database } = window.SupabaseConfig;
      const profile = await Database.getOrCreateProfile(userId, username);
      
      this.user = {
        id: profile.id,
        username: profile.username,
        phone_number: profile.phone_number || null,
        points: profile.points,
        gamesPlayed: profile.games_played,
        totalWinnings: profile.total_winnings
      };
      
      this.saveUser();
      console.log('✅ Loaded user from Supabase (online mode)');
    } catch (error) {
      console.error('Supabase user load failed, using local fallback:', error);
      
      // Always fallback to local user (don't treat as offline if DB temporarily unavailable)
      if (savedUser) {
        this.user = JSON.parse(savedUser);
      } else {
        this.user = {
          id: userId,
          username: username,
          phone_number: null,
          points: 1000,
          gamesPlayed: 0,
          totalWinnings: 0
        };
      }
      this.saveUser();
      
      // Only show offline message if connection completely unavailable
      if (this.supabaseAvailable === false) {
        this.showMessage('Backend temporarily unavailable - Online features limited', 'warning');
      } else {
        this.showMessage('Using local data (DB temporarily unavailable)', 'info');
      }
    }
    
    this.updatePointsDisplay();
  }


  // Save user to local storage (always keep synced)
  saveUser() {
    localStorage.setItem('betpop-user', JSON.stringify(this.user));
    this.updatePointsDisplay();
  }

  // Update points display
  updatePointsDisplay() {
    const pointsElements = document.querySelectorAll('.points-display-value');
    pointsElements.forEach(el => {
      el.textContent = this.user.points;
    });
  }

  // Generate unique ID
  generateId() {
    return 'id-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  }

  // Add points
  async addPoints(amount) {
    this.user.points += amount;
    this.saveUser();
    this.showMessage(`+${amount} points!`, 'success');
    
    // Sync to Supabase if available
    if (this.supabaseAvailable) {
      try {
        const { Database } = window.SupabaseConfig;
        await Database.updateProfile(this.user.id, { points: this.user.points });
      } catch (error) {
        console.error('Error syncing points to Supabase:', error);
      }
    }
  }

  // Subtract points
  subtractPoints(amount) {
    if (this.user.points >= amount) {
      this.user.points -= amount;
      this.saveUser();
      return true;
    }
    this.showMessage('Not enough points!', 'error');
    return false;
  }

  // Record game result
  async recordGame(gameName, points) {
    const game = {
      id: this.generateId(),
      gameType: gameName,
      points: points,
      date: new Date().toISOString()
    };

    // Save to local history
    const games = this.getGameHistory();
    games.push(game);
    localStorage.setItem('betpop-games', JSON.stringify(games));

    this.user.gamesPlayed++;
    if (points > 0) {
      this.user.totalWinnings += points;
    }
    this.saveUser();

    // Sync to Supabase if available
    if (this.supabaseAvailable) {
      try {
        const { Database } = window.SupabaseConfig;
        await Promise.all([
          Database.saveGameResult(this.user.id, gameName, points),
          Database.updateProfile(this.user.id, {
            games_played: this.user.gamesPlayed,
            total_winnings: this.user.totalWinnings,
            points: this.user.points
          })
        ]);
      } catch (error) {
        console.error('Error syncing game to Supabase:', error);
      }
    }
  }

  // Get game history
  getGameHistory() {
    const history = localStorage.getItem('betpop-games');
    return history ? JSON.parse(history) : [];
  }

  // Get leaderboard from Supabase
  async getLeaderboard() {
    if (!this.supabaseAvailable) {
      return this.getLocalLeaderboard();
    }
    
    try {
      const { Database } = window.SupabaseConfig;
      return await Database.getLeaderboard();
    } catch (error) {
      console.error('Error getting leaderboard:', error);
      return this.getLocalLeaderboard();
    }
  }

  // Get local leaderboard fallback
  getLocalLeaderboard() {
    const games = this.getGameHistory();
    const leaderboard = {};

    games.forEach(game => {
      if (!leaderboard[game.gameType]) {
        leaderboard[game.gameType] = 0;
      }
      leaderboard[game.gameType] += game.points;
    });

    return leaderboard;
  }

  // Show message
  showMessage(text, type = 'info') {
    const messageContainer = document.getElementById('message-container');
    if (!messageContainer) return;

    const message = document.createElement('div');
    message.className = `message ${type}`;
    message.textContent = text;
    messageContainer.appendChild(message);

    setTimeout(() => {
      message.remove();
    }, 3000);
  }

  // Setup navigation
  setupEventListeners() {
    // Update points on page load
    this.updatePointsDisplay();
  }

  // Reset user (for development)
  resetUser() {
    this.user = {
      id: this.generateId(),
      username: 'Player' + Math.floor(Math.random() * 1000),
      points: 1000,
      gamesPlayed: 0,
      totalWinnings: 0
    };
    this.saveUser();
  }
}

// Initialize app
const app = new BetPopApp();

// Shared utilities
const GameUtils = {
  randomNum: (min, max) => Math.floor(Math.random() * (max - min + 1)) + min,
  
  shuffle: (array) => {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  },

  formatCurrency: (points) => {
    return points.toLocaleString();
  },

  formatDate: (date) => {
    return new Date(date).toLocaleDateString() + ' ' + new Date(date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
  }
};
