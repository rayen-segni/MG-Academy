import { apiClient } from './apiClient.js';

export const enrollmentService = {
    async enrollSelf(courseId) {
        return await apiClient.post('/enrollment/', { 
            course_id: courseId 
        });
    },
    
    async getMyEnrollments() {
        return await apiClient.get('/enrollment/');
    },
    
    async enrollStudent(userId, courseId) {
        return await apiClient.post('/enrollment/admin', { 
            user_id: userId, 
            course_id: courseId 
        });
    },
    
    async getEnrollments(params = {}) {
        const queryParams = new URLSearchParams();
        if (params.limit !== undefined) queryParams.append('limit', params.limit);
        if (params.offset !== undefined) queryParams.append('offset', params.offset);
        
        const queryString = queryParams.toString();
        const path = queryString ? `/enrollment/admin?${queryString}` : '/enrollment/admin';
        return await apiClient.get(path);
    },
    
    async unenrollStudent(userId, courseId) {
        return await apiClient.request('/enrollment/', {
            method: 'DELETE',
            body: { 
                user_id: userId, 
                course_id: courseId 
            }
        });
    }
};

window.enrollmentService = enrollmentService;
