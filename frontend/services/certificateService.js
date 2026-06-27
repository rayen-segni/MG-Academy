import { apiClient } from './apiClient.js';

export const certificateService = {
    async issueCertificate(userId, courseId, pdfUrl = null) {
        return await apiClient.post('/certificates/admin', {
            user_id: userId,
            course_id: courseId,
            pdf_url: pdfUrl
        });
    },
    
    async getCertificates(params = {}) {
        const queryParams = new URLSearchParams();
        if (params.limit !== undefined) queryParams.append('limit', params.limit);
        if (params.offset !== undefined) queryParams.append('offset', params.offset);
        
        const queryString = queryParams.toString();
        const path = queryString ? `/certificates/admin?${queryString}` : '/certificates/admin';
        return await apiClient.get(path);
    },
    
    async getMyCertificates() {
        return await apiClient.get('/certificates');
    },
    
    async verifyCertificate(code) {
        return await apiClient.get(`/certificates/api/verify/${code}`);
    },
    
    async updateCertificate(userId, courseId, status = null, pdfUrl = null) {
        const payload = { 
            user_id: userId, 
            course_id: courseId 
        };
        if (status !== null) payload.status = status;
        if (pdfUrl !== null) payload.pdf_url = pdfUrl;
        
        return await apiClient.patch('/certificates/admin', payload);
    },
    
    async deleteCertificate(userId, courseId) {
        return await apiClient.delete(`/certificates/admin/${userId}/${courseId}`);
    }
};

window.certificateService = certificateService;
