import { certificateService } from "../../services/certificateService.js";
import { enrollmentService } from "../../services/enrollmentService.js";
import { helpers } from "../../utils/helpers.js";
import { notifications } from "../../utils/notifications.js";
import { CONFIG } from "../../config.js";

window.adminCertificatesController = function() {
    return {
        certificates: [],
        enrollments: [],
        selectedEnrollmentIndex: '',
        loading: true,
        modalOpen: false,
        modalPhase: 1, // 1: Select/Generate QR, 2: Show QR & upload PDF option, 3: Upload PDF later
        issuedCert: null,
        selectedCert: null,
        pdfUrlInput: '',
        currentPage: 1,
        totalPages: 1,
        limit: 10,
        helpers: helpers,
        pdfFile: null,
        pdfFileName: '',
        searchQuery: '',
        
        get filteredCertificates() {
            if (!this.searchQuery.trim()) {
                return this.certificates;
            }
            const query = this.searchQuery.toLowerCase().trim();
            return this.certificates.filter(cert => {
                const titleMatch = cert.course_title && cert.course_title.toLowerCase().includes(query);
                const userIdMatch = cert.user_id && String(cert.user_id).includes(query);
                const firstNameMatch = cert.user_first_name && cert.user_first_name.toLowerCase().includes(query);
                const lastNameMatch = cert.user_last_name && cert.user_last_name.toLowerCase().includes(query);
                const fullNameMatch = cert.user_first_name && cert.user_last_name && (cert.user_first_name + ' ' + cert.user_last_name).toLowerCase().includes(query);
                return titleMatch || userIdMatch || firstNameMatch || lastNameMatch || fullNameMatch;
            });
        },
        
        async init() {
            await this.fetchCertificates();
        },
        
        async fetchCertificates() {
            this.loading = true;
            try {
                const offset = (this.currentPage - 1) * this.limit;
                const data = await certificateService.getCertificates({
                    limit: this.limit,
                    offset: offset
                });
                this.certificates = data || [];
                this.totalPages = this.certificates.length === this.limit ? this.currentPage + 1 : this.currentPage;
            } catch (error) {
                notifications.error("Failed to load certificate registries.");
            } finally {
                this.loading = false;
            }
        },
        
        async openIssueModal() {
            this.selectedEnrollmentIndex = '';
            this.pdfUrlInput = '';
            this.pdfFile = null;
            this.pdfFileName = '';
            this.enrollments = [];
            this.modalPhase = 1;
            this.issuedCert = null;
            this.selectedCert = null;
            window.Alpine.store('app').setLoading(true);
            try {
                const data = await enrollmentService.getEnrollments({ limit: 1000 });
                this.enrollments = data || [];
                this.modalOpen = true;
            } catch (error) {
                notifications.error("Failed to load enrollments for selection.");
            } finally {
                window.Alpine.store('app').setLoading(false);
            }
        },
        
        async openUploadPdfModal(cert) {
            this.selectedCert = cert;
            this.pdfUrlInput = '';
            this.pdfFile = null;
            this.pdfFileName = '';
            this.modalPhase = 3;
            this.modalOpen = true;
        },
        
        async issueCertificate() {
            if (this.selectedEnrollmentIndex === '') {
                notifications.error("Please select an enrollment.");
                return;
            }
            const selected = this.enrollments[this.selectedEnrollmentIndex];
            try {
                window.Alpine.store('app').setLoading(true);
                
                // Phase 1: Generate certificate ONLY (no PDF attached yet)
                const data = await certificateService.issueCertificate(
                    selected.user_id, 
                    selected.course_id,
                    null
                );
                
                notifications.success("Certificate and QR code generated successfully.");
                this.issuedCert = data;
                this.modalPhase = 2; // Transition to Phase 2
            } catch (error) {
                notifications.error(error.message || "Failed to issue certificate.");
            } finally {
                window.Alpine.store('app').setLoading(false);
            }
        },
        
        async uploadPdfToCertificate() {
            const cert = this.modalPhase === 2 ? this.issuedCert : this.selectedCert;
            if (!cert) {
                notifications.error("No certificate selected.");
                return;
            }
            
            if (!this.pdfFile && !this.pdfUrlInput) {
                notifications.error("Please select a PDF file or enter a valid URL.");
                return;
            }
            
            try {
                window.Alpine.store('app').setLoading(true);
                
                let uploadedUrl = this.pdfUrlInput;
                if (this.pdfFile) {
                    try {
                        uploadedUrl = await helpers.uploadFile(this.pdfFile, null, 'certificates');
                    } catch (err) {
                        notifications.error("PDF upload failed.");
                        return;
                    }
                }
                
                await certificateService.updateCertificate(
                    cert.user_id,
                    cert.course_id,
                    null,
                    uploadedUrl
                );
                
                notifications.success("PDF Certificate uploaded successfully.");
                this.modalOpen = false;
                await this.fetchCertificates();
            } catch (error) {
                notifications.error(error.message || "Failed to upload PDF certificate.");
            } finally {
                window.Alpine.store('app').setLoading(false);
            }
        },
        
        async toggleStatus(cert) {
            const newStatus = cert.status === 'valid' ? 'revoked' : 'valid';
            try {
                window.Alpine.store('app').setLoading(true);
                await certificateService.updateCertificate(
                    cert.user_id,
                    cert.course_id,
                    newStatus
                );
                notifications.success(`Certificate status toggled to ${newStatus}.`);
                await this.fetchCertificates();
            } catch (error) {
                notifications.error(error.message || "Failed to update certificate status.");
            } finally {
                window.Alpine.store('app').setLoading(false);
            }
        },
        
        async changePage() {
            await this.fetchCertificates();
        },

        async downloadQRCode(cert) {
            const email = cert.user_email || 'user';
            const slug = cert.course_slug || 'course';
            const filename = `${email}-${slug}.png`;
            const apiRoot = CONFIG.API_BASE_URL.replace('/v1', '');
            const url = cert.certification_url.startsWith('http') 
                ? cert.certification_url 
                : `${apiRoot}/${cert.certification_url}`;

            try {
                const response = await fetch(url);
                const blob = await response.blob();
                const blobUrl = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = blobUrl;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(blobUrl);
            } catch (err) {
                console.error('Failed to download QR code', err);
                window.open(url, '_blank');
            }
        },

        async deleteCertificate(cert) {
            if (!confirm("Are you sure you want to delete this certificate entirely? This will also remove the QR code image and PDF files from the server.")) {
                return;
            }

            try {
                window.Alpine.store('app').setLoading(true);
                await certificateService.deleteCertificate(cert.user_id, cert.course_id);
                notifications.success("Certificate deleted successfully.");
                await this.fetchCertificates();
            } catch (error) {
                notifications.error(error.message || "Failed to delete certificate.");
            } finally {
                window.Alpine.store('app').setLoading(false);
            }
        }
    };
};
