import { apiClient } from './apiClient.js';

export const userService = {
    async register(userData) {
        return await apiClient.post('/user/', userData);
    },
    
    async createUserAdmin(userData) {
        return await apiClient.post('/user/admin', userData);
    },
    
    async getUserProfile(id) {
        return await apiClient.get(`/user/${id}`);
    },
    
    async getUsersList(params = {}) {
        const queryParams = new URLSearchParams();
        if (params.limit !== undefined) queryParams.append('limit', params.limit);
        if (params.offset !== undefined) queryParams.append('offset', params.offset);
        if (params.search !== undefined) queryParams.append('search', params.search);
        
        const queryString = queryParams.toString();
        const path = queryString ? `/user/?${queryString}` : '/user/';
        return await apiClient.get(path);
    },
    
    async updateUser(id, userData) {
        return await apiClient.patch(`/user/${id}`, userData);
    },
    
    async deleteUser(id) {
        return await apiClient.delete(`/user/${id}`);
    }
};

window.userService = userService;
