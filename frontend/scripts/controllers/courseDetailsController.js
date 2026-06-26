import { CONFIG } from "../../config.js";
import { courseService } from "../../services/courseService.js";
import { enrollmentService } from "../../services/enrollmentService.js";
import { helpers } from "../../utils/helpers.js";
import { notifications } from "../../utils/notifications.js";

window.courseDetailsController = function() {
    return {
        course: null,
        loading: true,
        enrolling: false,
        unenrolling: false,
        isEnrolled: false,
        helpers: helpers,
        
        async init() {
            const slug = helpers.getQueryParam('slug');
            if (slug) {
                await this.loadCourse(slug);
            } else {
                this.loading = false;
            }
        },
        
        async loadCourse(slug) {
            this.loading = true;
            try {
                this.course = await courseService.getCourseBySlug(slug);
                
                // SEO Dynamic Updates
                helpers.updateMetaTags({
                    title: `${this.course.title} - MG Academy`,
                    description: this.course.description,
                    canonical: `${CONFIG.APP_BASE_URL}/pages/course-details.html?slug=${this.course.slug}`,
                    image: helpers.getMediaUrl(this.course.thumbnail_url),
                    url: `${CONFIG.APP_BASE_URL}/pages/course-details.html?slug=${this.course.slug}`
                });
                
                helpers.injectSchema({
                    "@context": "https://schema.org",
                    "@type": "Course",
                    "name": this.course.title,
                    "description": this.course.description,
                    "provider": {
                        "@type": "Organization",
                        "name": "MG Academy",
                        "sameAs": CONFIG.APP_BASE_URL
                    },
                    "image": [
                        helpers.getMediaUrl(this.course.thumbnail_url)
                    ],
                    "offers": {
                        "@type": "Offer",
                        "price": this.course.price,
                        "priceCurrency": "USD"
                    }
                });

                // Check if already enrolled
                const authStore = window.Alpine?.store('auth');
                if (authStore && authStore.isAuthenticated) {
                    const enrollments = await enrollmentService.getMyEnrollments().catch(() => []);
                    this.isEnrolled = enrollments.some(e => e.course_id === this.course.id);
                }
            } catch (error) {
                notifications.error("Failed to load course details.");
            } finally {
                this.loading = false;
            }
        },
        
        async enroll() {
            if (!this.course) return;
            this.enrolling = true;
            try {
                await enrollmentService.enrollSelf(this.course.id);
                this.isEnrolled = true;
                notifications.success("Successfully enrolled! Redirecting to dashboard...");
                setTimeout(() => {
                    window.location.href = CONFIG.PATHS.DASHBOARD;
                }, 2000);
            } catch (error) {
                notifications.error(error.message || "Enrollment failed. Already enrolled?");
            } finally {
                this.enrolling = false;
            }
        },

        goToEnrollments() {
            window.location.href = CONFIG.PATHS.ENROLLMENTS;
        },

        confirmUnenroll() {
            if (!this.course) return;
            notifications.confirm({
                title: 'Unenroll from Course',
                message: `Are you sure you want to unenroll from "${this.course.title}"? This action cannot be undone.`,
                onConfirm: async () => {
                    await this.unenroll();
                }
            });
        },

        async unenroll() {
            if (!this.course) return;
            this.unenrolling = true;
            try {
                await enrollmentService.unenrollSelf(this.course.id);
                this.isEnrolled = false;
                notifications.success("You have been unenrolled from this course.");
            } catch (error) {
                notifications.error(error.message || "Failed to unenroll.");
            } finally {
                this.unenrolling = false;
            }
        }
    };
};
