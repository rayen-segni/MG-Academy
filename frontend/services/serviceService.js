import { apiClient } from './apiClient.js';

export const serviceService = {
    async getServices() {
        return await apiClient.get('/service/');
    }
};

window.serviceService = serviceService;
