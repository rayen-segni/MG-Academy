import { CONFIG } from '../config.js';
import { storage } from '../utils/storage.js';

export const tokenManager = {
    getAccessToken() {
        return storage.get(CONFIG.STORAGE_KEYS.ACCESS_TOKEN);
    },
    
    getRefreshToken() {
        return storage.get(CONFIG.STORAGE_KEYS.REFRESH_TOKEN);
    },
    
    setTokens(accessToken, refreshToken) {
        storage.set(CONFIG.STORAGE_KEYS.ACCESS_TOKEN, accessToken);
        storage.set(CONFIG.STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
    },
    
    clearTokens() {
        storage.remove(CONFIG.STORAGE_KEYS.ACCESS_TOKEN);
        storage.remove(CONFIG.STORAGE_KEYS.REFRESH_TOKEN);
        storage.remove(CONFIG.STORAGE_KEYS.USER_DATA);
    },
    
    decodeToken(token) {
        if (!token) return null;
        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            return JSON.parse(jsonPayload);
        } catch (e) {
            console.error("Token decoding error:", e);
            return null;
        }
    },
    
    isTokenExpired(token) {
        const payload = this.decodeToken(token);
        if (!payload || !payload.exp) return true;
        // exp is in seconds, Date.now() is in milliseconds. 
        // Add a 10 seconds buffer to refresh slightly early.
        return (Date.now() / 1000) >= (payload.exp - 10);
    },
    
    getUserRole() {
        const token = this.getAccessToken();
        const payload = this.decodeToken(token);
        return payload ? payload.role : null;
    },
    
    getUserId() {
        const token = this.getAccessToken();
        const payload = this.decodeToken(token);
        return payload ? payload.user_id : null;
    }
};

window.tokenManager = tokenManager;
