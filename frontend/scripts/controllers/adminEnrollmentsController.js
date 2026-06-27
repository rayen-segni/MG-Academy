import { enrollmentService } from "../../services/enrollmentService.js";
import { userService } from "../../services/userService.js";
import { courseService } from "../../services/courseService.js";
import { certificateService } from "../../services/certificateService.js";
import { helpers } from "../../utils/helpers.js";
import { notifications } from "../../utils/notifications.js";

window.adminEnrollmentsController = function() {
    return {
        enrollments: [],
        activeUsers: [],
        publishedCourses: [],
        selectedUserId: '',
        selectedCourseId: '',
        loading: true,
        modalOpen: false,
        currentPage: 1,
        totalPages: 1,
        limit: 10,
        helpers: helpers,
        searchQuery: '',
        
        get filteredEnrollments() {
            if (!this.searchQuery.trim()) {
                return this.enrollments;
            }
            const query = this.searchQuery.toLowerCase().trim();
            return this.enrollments.filter(item => {
                const titleMatch = item.course_title && item.course_title.toLowerCase().includes(query);
                const userIdMatch = item.user_id && String(item.user_id).includes(query);
                const firstNameMatch = item.user_first_name && item.user_first_name.toLowerCase().includes(query);
                const lastNameMatch = item.user_last_name && item.user_last_name.toLowerCase().includes(query);
                const fullNameMatch = item.user_first_name && item.user_last_name && (item.user_first_name + ' ' + item.user_last_name).toLowerCase().includes(query);
                const emailMatch = item.user_email && item.user_email.toLowerCase().includes(query);
                return titleMatch || userIdMatch || firstNameMatch || lastNameMatch || fullNameMatch || emailMatch;
            });
        },
        
        async init() {
            await this.fetchEnrollments();
        },
        
        async fetchEnrollments() {
            this.loading = true;
            try {
                const offset = (this.currentPage - 1) * this.limit;
                const data = await enrollmentService.getEnrollments({
                    limit: this.limit,
                    offset: offset
                });
                this.enrollments = data || [];
                this.totalPages = this.enrollments.length === this.limit ? this.currentPage + 1 : this.currentPage;
            } catch (error) {
                notifications.error("Failed to load platform enrollments database.");
            } finally {
                this.loading = false;
            }
        },
        
        async openEnrollModal() {
            this.selectedUserId = '';
            this.selectedCourseId = '';
            this.activeUsers = [];
            this.publishedCourses = [];
            window.Alpine.store('app').setLoading(true);
            try {
                const [usersData, coursesData] = await Promise.all([
                    userService.getUsersList({ limit: 1000 }),
                    courseService.getCourses({ limit: 1000 })
                ]);
                this.activeUsers = (usersData || []).filter(u => u.is_active && u.role !== 'admin');
                this.publishedCourses = (coursesData || []).filter(c => c.is_published);
                this.modalOpen = true;
            } catch (error) {
                notifications.error("Failed to load users or courses list.");
            } finally {
                window.Alpine.store('app').setLoading(false);
            }
        },
        
        async enrollStudent() {
            if (!this.selectedUserId || !this.selectedCourseId) {
                notifications.error("Please select both a student and a course.");
                return;
            }
            try {
                window.Alpine.store('app').setLoading(true);
                await enrollmentService.enrollStudent(parseInt(this.selectedUserId), parseInt(this.selectedCourseId));
                notifications.success("Student successfully enrolled in course.");
                this.modalOpen = false;
                await this.fetchEnrollments();
            } catch (error) {
                notifications.error(error.message || "Failed to execute manual enrollment.");
            } finally {
                window.Alpine.store('app').setLoading(false);
            }
        },
        
        confirmUnenroll(userId, courseId) {
            window.dispatchEvent(new CustomEvent('open-modal', {
                detail: {
                    title: 'Cancel Enrollment',
                    message: `Are you sure you want to unenroll student ID ${userId} from course ID ${courseId}?`,
                    onConfirm: async () => {
                        try {
                            window.Alpine.store('app').setLoading(true);
                            await enrollmentService.unenrollStudent(userId, courseId);
                            notifications.success("Student unenrolled successfully.");
                            await this.fetchEnrollments();
                        } catch (error) {
                            notifications.error(error.message || "Failed to drop enrollment.");
                        } finally {
                            window.Alpine.store('app').setLoading(false);
                        }
                    }
                }
            }));
        },
        
        confirmIssueCertificate(userId, courseId, userName, courseTitle) {
            window.dispatchEvent(new CustomEvent('open-modal', {
                detail: {
                    title: 'Issue Certificate',
                    message: `Are you sure you want to issue a certificate to ${userName} for the course "${courseTitle}"?`,
                    onConfirm: async () => {
                        try {
                            window.Alpine.store('app').setLoading(true);
                            await certificateService.issueCertificate(userId, courseId);
                            notifications.success("Certificate issued successfully! You can manage it on the Certificates page.");
                        } catch (error) {
                            notifications.error(error.message || "Failed to issue certificate. Does it already exist?");
                        } finally {
                            window.Alpine.store('app').setLoading(false);
                        }
                    }
                }
            }));
        },

        async changePage() {
            await this.fetchEnrollments();
        }
    };
};
