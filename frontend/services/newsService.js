import { apiClient } from './apiClient.js';

export const newsService = {
    async getNews(params = {}) {
        const queryParams = new URLSearchParams();
        if (params.limit !== undefined) queryParams.append('limit', params.limit);
        if (params.offset !== undefined) queryParams.append('offset', params.offset);
        if (params.search !== undefined) queryParams.append('search', params.search);
        
        const queryString = queryParams.toString();
        const path = queryString ? `/news/?${queryString}` : '/news/';
        return await apiClient.get(path);
    },
    
    async getNewsDetails(slug) {
        return await apiClient.get(`/news/${slug}`);
    },
    
    async getNewsAdmin(params = {}) {
        const queryParams = new URLSearchParams();
        if (params.limit !== undefined) queryParams.append('limit', params.limit);
        if (params.offset !== undefined) queryParams.append('offset', params.offset);
        if (params.search !== undefined) queryParams.append('search', params.search);
        
        const queryString = queryParams.toString();
        const path = queryString ? `/news/admin?${queryString}` : '/news/admin';
        return await apiClient.get(path);
    },
    
    async createNews(newsData) {
        return await apiClient.post('/news/admin', newsData);
    },
    
    async updateNews(slug, newsData) {
        return await apiClient.patch(`/news/admin/${slug}`, newsData);
    },
    
    async deleteNews(slug) {
        return await apiClient.delete(`/news/admin/${slug}`);
    }
};

window.newsService = newsService;
