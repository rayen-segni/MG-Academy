import { enrollmentService } from "../../services/enrollmentService.js";
import { certificateService } from "../../services/certificateService.js";
import { helpers } from "../../utils/helpers.js";

window.enrollmentsController = function() {
    return {
        enrollments: [],
        certificates: [],
        loading: true,
        helpers: helpers,
        
        async init() {
            try {
                const [enrollmentsData, certsData] = await Promise.all([
                    enrollmentService.getMyEnrollments().catch(() => []),
                    certificateService.getMyCertificates().catch(() => [])
                ]);
                
                this.enrollments = enrollmentsData || [];
                this.certificates = certsData || [];
            } catch (error) {
                console.error("Failed to load student enrollments details:", error);
            } finally {
                this.loading = false;
            }
        },

        getCertificateForCourse(courseId) {
            return this.certificates.find(c => c.course_id === courseId && c.status === 'valid');
        }
    };
};
