import { authService } from '../services/authService.js';
import { userService } from '../services/userService.js';
import { tokenManager } from '../scripts/tokenManager.js';
import { CONFIG } from '../config.js';
import { storage } from '../utils/storage.js';
import { notifications } from '../utils/notifications.js';

export const authStore = {
    user: storage.get(CONFIG.STORAGE_KEYS.USER_DATA, null),
    isAuthenticated: !!tokenManager.getAccessToken(),
    
    initSession() {
        const token = tokenManager.getAccessToken();
        if (token && !tokenManager.isTokenExpired(token)) {
            this.isAuthenticated = true;
            const payload = tokenManager.decodeToken(token);
            if (payload && (!this.user || this.user.id !== payload.user_id)) {
                this.refreshProfile(payload.user_id);
            }
        } else {
            this.clearSessionState();
        }
    },
    
    async login(email, password) {
        try {
            if (window.Alpine) window.Alpine.store('app').setLoading(true);
            const data = await authService.login(email, password);
            tokenManager.setTokens(data.access_token, data.refresh_token);
            this.isAuthenticated = true;
            
            // Extract user id from new access token
            const payload = tokenManager.decodeToken(data.access_token);
            const userProfile = await userService.getUserProfile(payload.user_id);
            
            this.user = userProfile;
            storage.set(CONFIG.STORAGE_KEYS.USER_DATA, userProfile);
            
            notifications.success(`Welcome back, ${userProfile.first_name}!`);
            
            // Redirect based on role
            setTimeout(() => {
                const urlParams = new URLSearchParams(window.location.search);
                const redirect = urlParams.get('redirect');
                if (redirect) {
                    window.location.href = decodeURIComponent(redirect);
                } else if (userProfile.role === 'admin') {
                    window.location.href = CONFIG.PATHS.ADMIN_DASHBOARD;
                } else {
                    window.location.href = CONFIG.PATHS.DASHBOARD;
                }
            }, 1000);
        } catch (err) {
            notifications.error(err.message || "Login failed");
            throw err;
        } finally {
            if (window.Alpine) window.Alpine.store('app').setLoading(false);
        }
    },
    
    async logout() {
        try {
            const refreshToken = tokenManager.getRefreshToken();
            if (refreshToken) {
                await authService.logout(refreshToken).catch(() => {});
            }
        } finally {
            this.clearSessionState();
            notifications.info("Logged out successfully");
            setTimeout(() => {
                window.location.href = CONFIG.PATHS.HOME;
            }, 500);
        }
    },
    
    async refreshProfile(userId) {
        try {
            const profile = await userService.getUserProfile(userId || tokenManager.getUserId());
            this.user = profile;
            storage.set(CONFIG.STORAGE_KEYS.USER_DATA, profile);
        } catch (err) {
            console.error("Failed to refresh user profile:", err);
        }
    },
    
    clearSessionState() {
        tokenManager.clearTokens();
        this.user = null;
        this.isAuthenticated = false;
    }
};

// Auto-register inside Alpine if Alpine is already loaded
if (window.Alpine) {
    window.Alpine.store('auth', authStore);
}
