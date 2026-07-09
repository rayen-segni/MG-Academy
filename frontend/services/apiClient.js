import { CONFIG } from '../config.js';
import { tokenManager } from '../scripts/tokenManager.js';

let isRefreshing = false;
let refreshSubscribers = [];

function subscribeTokenRefresh(cb) {
    refreshSubscribers.push(cb);
}

function onRefreshed(token) {
    refreshSubscribers.forEach(cb => cb(token));
    refreshSubscribers = [];
}

export const apiClient = {
    async request(path, options = {}) {
        const url = `${CONFIG.API_BASE_URL}${path}`;
        
        options.headers = options.headers || {};
        
        let token = tokenManager.getAccessToken();
        
        // Proactive token refresh if active session has expired
        if (token && tokenManager.isTokenExpired(token)) {
            try {
                token = await this.refreshTokenFlow();
            } catch (err) {
                tokenManager.clearTokens();
                window.location.href = CONFIG.PATHS.LOGIN;
                throw new Error("Session expired. Please log in again.");
            }
        }
        
        if (token) {
            options.headers['Authorization'] = `Bearer ${token}`;
        }
        
        // Encode JSON payloads automatically unless body is FormData or has specific header override
        if (!(options.body instanceof FormData) && 
            !options.headers['Content-Type'] && 
            options.method !== 'GET') {
            options.headers['Content-Type'] = 'application/json';
            if (options.body && typeof options.body === 'object') {
                options.body = JSON.stringify(options.body);
            }
        }
        
        try {
            const response = await fetch(url, options);
            
            // Reactive token refresh handling if backend rejects token with 401 Unauthorized
            if (response.status === 401 && !path.includes('/login')) {
                try {
                    const newToken = await this.refreshTokenFlow();
                    options.headers['Authorization'] = `Bearer ${newToken}`;
                    // Retry request
                    return await this.request(path, options);
                } catch (refreshErr) {
                    tokenManager.clearTokens();
                    window.location.href = CONFIG.PATHS.LOGIN;
                    throw new Error("Authentication session failed. Redirecting.");
                }
            }
            
            // Handle error response messages
            if (!response.ok) {
                let errorMessage = `HTTP error! status: ${response.status}`;
                let errBody = null;
                try {
                    errBody = await response.json();
                    if (errBody && errBody.detail) {
                        errorMessage = typeof errBody.detail === 'string' 
                            ? errBody.detail 
                            : (errBody.detail.message || JSON.stringify(errBody.detail));
                    }
                } catch {}
                const error = new Error(errorMessage);
                error.status = response.status;
                if (errBody && errBody.detail) {
                    error.detail = errBody.detail;
                }
                throw error;
            }
            
            if (response.status === 204) {
                return null;
            }
            
            return await response.json();
        } catch (error) {
            console.error(`API Client [${options.method || 'GET'}] ${path} Error:`, error);
            throw error;
        }
    },
    
    async refreshTokenFlow() {
        if (isRefreshing) {
            return new Promise(resolve => {
                subscribeTokenRefresh(token => {
                    resolve(token);
                });
            });
        }
        
        isRefreshing = true;
        
        const refreshToken = tokenManager.getRefreshToken();
        if (!refreshToken) {
            isRefreshing = false;
            throw new Error("No refresh token found.");
        }
        
        try {
            const response = await fetch(`${CONFIG.API_BASE_URL}/login/refresh`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ refresh_token: refreshToken })
            });
            
            if (!response.ok) {
                throw new Error("Failed to refresh token.");
            }
            
            const data = await response.json();
            tokenManager.setTokens(data.access_token, data.refresh_token);
            
            isRefreshing = false;
            onRefreshed(data.access_token);
            
            return data.access_token;
        } catch (error) {
            isRefreshing = false;
            tokenManager.clearTokens();
            throw error;
        }
    },
    
    get(path, options = {}) {
        return this.request(path, { ...options, method: 'GET' });
    },
    
    post(path, body, options = {}) {
        return this.request(path, { ...options, method: 'POST', body });
    },
    
    put(path, body, options = {}) {
        return this.request(path, { ...options, method: 'PUT', body });
    },
    
    patch(path, body, options = {}) {
        return this.request(path, { ...options, method: 'PATCH', body });
    },
    
    delete(path, options = {}) {
        return this.request(path, { ...options, method: 'DELETE' });
    }
};

window.apiClient = apiClient;
