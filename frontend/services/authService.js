import { apiClient } from './apiClient.js';

export const authService = {
    async login(email, password) {
        const formData = new URLSearchParams();
        formData.append('username', email);
        formData.append('password', password);
        
        return await apiClient.post('/login/', formData, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });
    },
    
    async logout(refreshToken) {
        return await apiClient.post('/login/logout', { 
            refresh_token: refreshToken 
        });
    },
    
    async refreshTokens(refreshToken) {
        return await apiClient.post('/login/refresh', { 
            refresh_token: refreshToken 
        });
    }
};

window.authService = authService;
