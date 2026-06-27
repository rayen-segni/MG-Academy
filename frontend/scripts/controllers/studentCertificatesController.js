import { certificateService } from "../../services/certificateService.js";
import { helpers } from "../../utils/helpers.js";
import { CONFIG } from "../../config.js";
import { notifications } from "../../utils/notifications.js";

window.studentCertificatesController = function() {
    return {
        certificates: [],
        loading: true,
        helpers: helpers,
        CONFIG: CONFIG,
        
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

        async downloadCertificate(item) {
            if (!item.certificate_code) return;
            const downloadUrl = `${CONFIG.API_BASE_URL}/certificates/download/${item.certificate_code}`;
            
            try {
                const response = await fetch(downloadUrl);
                if (!response.ok) {
                    let errMsg = "Certificate PDF not found on disk.";
                    try {
                        const errJson = await response.json();
                        errMsg = errJson.detail || errMsg;
                    } catch(e) {}
                    throw new Error(errMsg);
                }
                
                const blob = await response.blob();
                const blobUrl = window.URL.createObjectURL(blob);
                
                // Get filename from header or fallback to course title
                const cd = response.headers.get('content-disposition');
                let filename = `${item.course_title.replace(/[\s\W\_]+/g, '-').toLowerCase()}-certificate.pdf`;
                if (cd) {
                    const match = cd.match(/filename="?([^";]+)"?/);
                    if (match && match[1]) {
                        filename = match[1];
                    }
                }

                const link = document.createElement('a');
                link.href = blobUrl;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(blobUrl);
                
                notifications.success("Certificate downloaded successfully.");
            } catch (err) {
                console.error("Failed to download PDF:", err);
                notifications.error(err.message || "Failed to download certificate PDF. It may not exist yet.");
            }
        }
    };
};
