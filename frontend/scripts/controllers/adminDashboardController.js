import { courseService } from "../../services/courseService.js";
import { userService } from "../../services/userService.js";
import { certificateService } from "../../services/certificateService.js";
import { newsService } from "../../services/newsService.js";

window.adminDashboardController = function() {
    return {
        usersCount: 0,
        coursesCount: 0,
        certsCount: 0,
        newsCount: 0,
        
        async init() {
            try {
                const [users, courses, certs, news] = await Promise.all([
                    userService.getUsersList({ limit: 100000 }).catch(() => []),
                    courseService.getCourses({ limit: 100000 }).catch(() => []),
                    certificateService.getCertificates({ limit: 100000 }).catch(() => []),
                    newsService.getNewsAdmin({ limit: 100000 }).catch(() => [])
                ]);
                this.usersCount = users.filter(u => u.role !== 'admin').length || 0;
                this.coursesCount = courses.length || 0;
                this.certsCount = certs.length || 0;
                this.newsCount = news.length || 0;
            } catch (error) {
                console.error("Dashboard stats gather error:", error);
            }
        }
    };
};
