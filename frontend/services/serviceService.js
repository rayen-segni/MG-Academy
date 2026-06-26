import { apiClient } from './apiClient.js';

export const serviceService = {
    async getServices(params = {}) {
        const queryParams = new URLSearchParams();
        if (params.limit !== undefined) queryParams.append('limit', params.limit);
        if (params.offset !== undefined) queryParams.append('offset', params.offset);
        const queryString = queryParams.toString();
        const path = queryString ? `/service/?${queryString}` : '/service/';
        return await apiClient.get(path);
    },

    async createService(serviceData) {
        return await apiClient.post('/service/admin', serviceData);
    },

    async updateService(id, serviceData) {
        return await apiClient.patch(`/service/admin/${id}`, serviceData);
    },

    async deleteService(id) {
        return await apiClient.delete(`/service/admin/${id}`);
    }
};

window.serviceService = serviceService;
