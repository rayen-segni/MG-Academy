import { apiClient } from './apiClient.js';

export const courseService = {
    async getCourses(params = {}) {
        const queryParams = new URLSearchParams();
        if (params.limit !== undefined) queryParams.append('limit', params.limit);
        if (params.offset !== undefined) queryParams.append('offset', params.offset);
        if (params.search !== undefined) queryParams.append('search', params.search);
        
        const queryString = queryParams.toString();
        const path = queryString ? `/course/?${queryString}` : '/course/';
        return await apiClient.get(path);
    },
    
    async getCourseBySlug(slug) {
        return await apiClient.get(`/course/${slug}`);
    },
    
    async createCourse(courseData) {
        return await apiClient.post('/course/', courseData);
    },
    
    async updateCourse(slug, courseData) {
        return await apiClient.patch(`/course/${slug}`, courseData);
    },
    
    async deleteCourse(slug) {
        return await apiClient.delete(`/course/${slug}`);
    }
};

window.courseService = courseService;
