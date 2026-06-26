import { newsService } from "../../services/newsService.js";
import { helpers } from "../../utils/helpers.js";

window.newsController = function() {
    return {
        news: [],
        loading: true,
        searchQuery: '',
        currentPage: 1,
        totalPages: 1,
        limit: 6,
        helpers: helpers,
        
        async init() {
            await this.fetchNews();
        },
        
        async fetchNews() {
            this.loading = true;
            try {
                const offset = (this.currentPage - 1) * this.limit;
                const data = await newsService.getNews({
                    limit: this.limit,
                    offset: offset,
                    search: this.searchQuery
                });
                this.news = data || [];
                this.totalPages = this.news.length === this.limit ? this.currentPage + 1 : this.currentPage;
            } catch (error) {
                console.error("Failed to load news catalog:", error);
            } finally {
                this.loading = false;
            }
        },
        
        async changePage() {
            await this.fetchNews();
        }
    };
};
