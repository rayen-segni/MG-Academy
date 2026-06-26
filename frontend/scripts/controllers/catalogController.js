import { courseService } from "../../services/courseService.js";
import { helpers } from "../../utils/helpers.js";

window.catalogController = function() {
    return {
        courses: [],
        loading: true,
        searchQuery: '',
        currentPage: 1,
        totalPages: 1,
        limit: 6,
        helpers: helpers,
        
        async init() {
            await this.fetchCourses();
        },
        
        async fetchCourses() {
            this.loading = true;
            try {
                const offset = (this.currentPage - 1) * this.limit;
                const data = await courseService.getCourses({
                    limit: this.limit,
                    offset: offset,
                    search: this.searchQuery
                });
                this.courses = data || [];
                // Simple local pagination calculation since backend does not return total count
                this.totalPages = this.courses.length === this.limit ? this.currentPage + 1 : this.currentPage;
            } catch (error) {
                console.error("Failed to load catalog courses:", error);
            } finally {
                this.loading = false;
            }
        },
        
        async changePage() {
            await this.fetchCourses();
        }
    };
};
