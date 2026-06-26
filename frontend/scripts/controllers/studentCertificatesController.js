import { certificateService } from "../../services/certificateService.js";
import { helpers } from "../../utils/helpers.js";
import { CONFIG } from "../../config.js";

window.studentCertificatesController = function() {
    return {
        certificates: [],
        loading: true,
        helpers: helpers,
        
        async init() {
            try {
                const data = await certificateService.getMyCertificates().catch(() => []);
                // Filter only valid certificates
                this.certificates = (data || []).filter(c => c.status === 'valid');
            } catch (error) {
                console.error("Failed to load student certificates:", error);
            } finally {
                this.loading = false;
            }
        },
        
        formatDate(dateString) {
            if (!dateString) return 'N/A';
            const date = new Date(dateString);
            return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
        },

        downloadCertificate(item) {
            if (!item.certificate_code) return;
            // Native download using standard HTTP headers from download endpoint
            const downloadUrl = `${CONFIG.API_BASE_URL}/certificates/download/${item.certificate_code}`;
            window.location.href = downloadUrl;
        }
    };
};
