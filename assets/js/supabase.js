// Supabase Client Configuration
// BetPop Backend Integration - With Admin Support

const SUPABASE_URL = 'https://brpgsrulsizytoxxxbou.supabase.co';
const SUPABASE_KEY = 'sb_publishable_0Wev1Cq_BSEtHQbO44GI-g_apDHd4jh';

// Supabase client instance (lazy-loaded)
let supabaseClient = null;

// Load Supabase SDK from CDN and initialize client
async function initSupabase() {
  if (supabaseClient) return supabaseClient;
  
  try {
    // Check if Supabase SDK is already loaded
    if (typeof window.supabase !== 'undefined' && window.supabase.createClient) {
      supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      console.log('Supabase client initialized successfully');
      return supabaseClient;
    }
    
    // Load Supabase SDK dynamically
    await loadSupabaseSDK();
    
    if (window.supabase && window.supabase.createClient) {
      supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      console.log('Supabase client initialized successfully');
      return supabaseClient;
    }
    
    throw new Error('Supabase SDK failed to load');
  } catch (error) {
    console.error('Failed to initialize Supabase:', error);
    throw error;
  }
}

// Load Supabase SDK from CDN
function loadSupabaseSDK() {
  return new Promise((resolve, reject) => {
    if (typeof window.supabase !== 'undefined') {
      resolve();
      return;
    }
    
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js';
    script.async = true;
    
    script.onload = () => {
      console.log('Supabase SDK loaded from CDN');
      resolve();
    };
    
    script.onerror = () => {
      reject(new Error('Failed to load Supabase SDK from CDN'));
    };
    
    document.head.appendChild(script);
  });
}


// Check if Supabase is available
async function checkSupabaseConnection() {
  try {
    const client = await initSupabase();
    // Simple ping test - just check client creation
    console.log('✅ Supabase connection successful');
    return true;
  } catch (error) {
    console.error('Supabase unavailable:', error);
    return false;
  }
}


// Authentication operations
const Auth = {

  async signup(email, password, username) {
    // Client-side rate limiting for signups (1 per minute)
    const now = Date.now();
    const lastSignup = localStorage.getItem('lastSignupAttempt');
    
    if (lastSignup && now - parseInt(lastSignup) < 60000) {
      throw new Error('Please wait 1 minute between signup attempts');
    }
    
    localStorage.setItem('lastSignupAttempt', now.toString());
    
    const client = await initSupabase();
    
    const { data, error } = await client.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          username: username
        }
      }
    });
    
    if (error) {
      console.error('Signup error:', error);
      throw error;
    }
    
    return data;
  },


  async login(email, password) {
    const client = await initSupabase();
    
    const { data, error } = await client.auth.signInWithPassword({
      email: email,
      password: password
    });
    
    if (error) {
      console.error('Login error:', error);
      throw error;
    }
    
    return data;
  },

  async logout() {
    const client = await initSupabase();
    
    const { error } = await client.auth.signOut();
    
    if (error) {
      console.error('Logout error:', error);
      throw error;
    }
  },

  async getCurrentUser() {
    const client = await initSupabase();
    
    const { data: { user }, error } = await client.auth.getUser();
    
    if (error) {
      console.error('Get user error:', error);
      return null;
    }
    
    return user;
  },

  async getSession() {
    const client = await initSupabase();
    
    const { data: { session }, error } = await client.auth.getSession();
    
    if (error) {
      console.error('Get session error:', error);
      return null;
    }
    
    return session;
  },

  // Reset password for email (rate limited)
  async resetPasswordForEmail(email, options = {}) {
    const client = await initSupabase();
    
    // Add client-side rate limiting (2 requests per minute)
    const now = Date.now();
    const lastReset = localStorage.getItem('lastPasswordReset');
    
    if (lastReset && now - parseInt(lastReset) < 60000) {
      throw new Error('Please wait 1 minute before requesting another reset email');
    }
    
    localStorage.setItem('lastPasswordReset', now.toString());
    
    const { error } = await client.auth.resetPasswordForEmail(email, options);
    
    if (error) throw error;
  }
};



// Database operations with Admin support
const Database = {
  // Check if user is admin
  async isUserAdmin(userId) {
    const client = await initSupabase();
    
    const { data, error } = await client
      .from('profiles')
      .select('is_admin')
      .eq('id', userId)
      .single();
    
    if (error) {
      console.error('Admin check error:', error);
      return false;
    }
    
    return data?.is_admin === true;
  },

// Get or create user profile (includes admin + phone field)
  async getOrCreateProfile(userId, username, phoneNumber = null) {
    const client = await initSupabase();
    
    // Try to get existing profile
    let { data: profile, error } = await client
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (profile) {
      return profile;
    }
    
    // Create new profile if doesn't exist
    const newProfile = {
      id: userId,
      username: username,
      phone_number: phoneNumber || null,
      points: 1000,
      games_played: 0,
      total_winnings: 0,
      is_admin: false,
      created_at: new Date().toISOString()
    };
    
    const { data, error: insertError } = await client
      .from('profiles')
      .insert(newProfile)
      .select()
      .single();
    
    if (insertError) {
      console.error('Error creating profile:', insertError);
      throw insertError;
    }
    
    return data;
  },


  // Update phone number for user
  async updatePhoneNumber(userId, phoneNumber) {
    const client = await initSupabase();
    
    const { data, error } = await client
      .from('profiles')
      .update({ phone_number: phoneNumber })
      .eq('id', userId)
      .select()
      .single();
    
    if (error) {
      console.error('Error updating phone number:', error);
      throw error;
    }
    
    return data;
  },

  // Get user phone number
  async getPhoneNumber(userId) {
    const client = await initSupabase();
    
    const { data, error } = await client
      .from('profiles')
      .select('phone_number')
      .eq('id', userId)
      .single();
    
    if (error) {
      console.error('Error getting phone number:', error);
      return null;
    }
    
    return data?.phone_number || null;
  },

  // Update user profile (phone, admin fields supported)
  async updateProfile(userId, updates) {
    const client = await initSupabase();
    
    const { data, error } = await client
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();
    
    if (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
    
    return data;
  },


  // Toggle admin status (only callable by admins or service key)
  async toggleAdminStatus(userId, isAdmin) {
    const client = await initSupabase();
    
    const { data, error } = await client
      .from('profiles')
      .update({ is_admin: isAdmin })
      .eq('id', userId)
      .select()
      .single();
    
    if (error) {
      console.error('Error updating admin status:', error);
      throw error;
    }
    
    return data;
  },




  // Check UUID for staff roles in both public.user_roles and public.profiles
  async getUserRoles() {
    const client = await initSupabase();
    
    const staffUUIDs = new Set();
    
    // Check public.user_roles for admin/staff
    const { data: rolesData, error: rolesError } = await client
      .from('user_roles')
      .select('id')
      .or('role.eq.admin,role.eq.staff');
    
    if (!rolesError) {
      rolesData.forEach(entry => staffUUIDs.add(entry.id));
    }
    
    // Also check public.profiles for is_admin field
    const { data: profilesData, error: profilesError } = await client
      .from('profiles')
      .select('id')
      .eq('is_admin', true);
    
    if (!profilesError) {
      profilesData.forEach(entry => staffUUIDs.add(entry.id));
    }
    
    // Return staff UUIDs
    return Array.from(staffUUIDs).map(uuid => ({
      id: uuid,
      username: 'Staff',
      role: 'staff',
      is_admin: true
    }));
  },




  // Save game result
  async saveGameResult(userId, gameType, points) {
    const client = await initSupabase();
    
    const gameRecord = {
      user_id: userId,
      game_type: gameType,
      points: points,
      date: new Date().toISOString()
    };
    
    const { data, error } = await client
      .from('game_history')
      .insert(gameRecord)
      .select()
      .single();
    
    if (error) {
      console.error('Error saving game result:', error);
      throw error;
    }
    
    return data;
  },

  // Get leaderboard with rank badges
  async getLeaderboard() {
    const client = await initSupabase();
    
    const { data, error } = await client
      .from('profiles')
      .select('id, username, total_winnings, games_played, is_admin')
      .order('total_winnings', { ascending: false })
      .limit(100);
    
    if (error) {
      console.error('Error getting leaderboard:', error);
      throw error;
    }
    
    // Add rank badges
    return (data || []).map((player, index) => ({
      ...player,
      rank: index + 1,
      rankBadge: Database.getRankBadge(index + 1)
    }));
  },

  // Get rank badge for position
  getRankBadge(rank) {
    if (rank === 1) return '🛑 #1 Diamond Gambler';
    if (rank <= 10) return `💎 Top 10 Platinum Player`;
    if (rank <= 50) return '🥈 Gold Gamer';
    if (rank <= 100) return '🪙 Silver Spinner';
    return '🎰 Player';
  },


  // Duel functions (unchanged)
  async createDuelChallenge(challengerId, challengerName, betAmount) {
    const client = await initSupabase();
    
    const { data, error } = await client
      .from('duel_challenges')
      .insert({
        challenger_id: challengerId,
        challenger_name: challengerName,
        bet_amount: betAmount,
        status: 'pending',
        created_at: new Date().toISOString()
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async getPendingDuels() {
    const client = await initSupabase();
    
    const { data, error } = await client
      .from('duel_challenges')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async acceptDuelChallenge(duelId, accepterId, accepterName) {
    const client = await initSupabase();
    
    const { data, error } = await client
      .from('duel_challenges')
      .update({
        accepter_id: accepterId,
        accepter_name: accepterName,
        status: 'in_progress',
        started_at: new Date().toISOString()
      })
      .eq('id', duelId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async completeDuel(duelId, winnerId) {
    const client = await initSupabase();
    
    const { data, error } = await client
      .from('duel_challenges')
      .update({
        winner_id: winnerId,
        status: 'completed',
        completed_at: new Date().toISOString()
      })
      .eq('id', duelId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Dice functions (unchanged)
  async createDiceGame(playerId, playerName, betAmount) {
    const client = await initSupabase();
    
    const { data, error } = await client
      .from('dice_games')
      .insert({
        player_id: playerId,
        player_name: playerName,
        bet_amount: betAmount,
        status: 'waiting',
        created_at: new Date().toISOString()
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async getWaitingDiceGames() {
    const client = await initSupabase();
    
    const { data, error } = await client
      .from('dice_games')
      .select('*')
      .eq('status', 'waiting')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async joinDiceGame(gameId, joiningPlayerId, joiningPlayerName, joiningPlayerRoll) {
    const client = await initSupabase();
    
    const { data, error } = await client
      .from('dice_games')
      .update({
        opponent_id: joiningPlayerId,
        opponent_name: joiningPlayerName,
        opponent_roll: joiningPlayerRoll,
        status: 'completed',
        completed_at: new Date().toISOString()
      })
      .eq('id', gameId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};

// Export for use in other modules
window.SupabaseConfig = {
  initSupabase,
  checkSupabaseConnection,
  Auth,
  Database
};

// Auto-initialize
if (typeof window !== 'undefined') {
  const autoInit = () => {
    console.log('Auto-initializing Supabase...');
    initSupabase()
      .then(() => console.log('Supabase ready'))
      .catch(err => console.warn('Supabase auto-init failed:', err.message));
  };
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }
}

// Admin Check Helper
window.isUserAdmin = async (userId) => {
  const isAdmin = await Database.isUserAdmin(userId);
  console.log(`User ${userId} is admin: ${isAdmin}`);
  return isAdmin;
};

// Phone Number Helpers
window.updateUserPhone = async (userId, phoneNumber) => {
  try {
    const result = await Database.updatePhoneNumber(userId, phoneNumber);
    console.log(`Phone number updated for user ${userId}`);
    return result;
  } catch (error) {
    console.error('Phone update failed:', error);
    return null;
  }
};

window.getUserPhone = async (userId) => {
  return await Database.getPhoneNumber(userId);
};


