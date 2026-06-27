import { enrollmentService } from "../../services/enrollmentService.js";
import { certificateService } from "../../services/certificateService.js";
import { helpers } from "../../utils/helpers.js";
import { CONFIG } from "../../config.js";

window.dashboardController = function() {
    return {
        enrollments: [],
        enrollmentCount: 0,
        certsCount: 0,
        activeStatus: 'Active',
        loading: true,
        helpers: helpers,
        CONFIG: CONFIG,
        
        async init() {
            try {
                const [enrollmentsData, certsData] = await Promise.all([
                    enrollmentService.getMyEnrollments().catch(() => []),
                    certificateService.getMyCertificates().catch(() => [])
                ]);
                
                this.enrollments = enrollmentsData || [];
                this.enrollmentCount = this.enrollments.length;
                this.certsCount = (certsData || []).filter(c => c.status === 'valid').length;
                
                const user = window.Alpine.store('auth').user;
                if (user) {
                    this.activeStatus = user.is_active ? 'Active' : 'Suspended';
                }
            } catch (error) {
                console.error("Failed to load student dashboard stats:", error);
            } finally {
                this.loading = false;
            }
        }
    };
};
