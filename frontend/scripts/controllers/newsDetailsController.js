import { newsService } from "../../services/newsService.js";
import { helpers } from "../../utils/helpers.js";
import { notifications } from "../../utils/notifications.js";

window.newsDetailsController = function() {
    return {
        article: null,
        loading: true,
        helpers: helpers,
        
        async init() {
            const slug = helpers.getQueryParam('slug');
            if (slug) {
                await this.loadArticle(slug);
            } else {
                this.loading = false;
            }
        },
        
        async loadArticle(slug) {
            this.loading = true;
            try {
                this.article = await newsService.getNewsDetails(slug);
                
                // SEO Dynamic Updates
                helpers.updateMetaTags({
                    title: `${this.article.title} — MG-Academy`,
                    description: this.article.title,
                    canonical: `https://mg-trainingcenter.com/pages/news-details.html?slug=${this.article.slug}`,
                    image: this.article.cover_image
                });
                
                helpers.injectSchema({
                    "@context": "https://schema.org",
                    "@type": "NewsArticle",
                    "headline": this.article.title,
                    "image": [
                        this.article.cover_image || "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=600"
                    ],
                    "datePublished": this.article.published_at,
                    "author": [{
                        "@type": "Organization",
                        "name": "MG-Academy Staff",
                        "url": "https://mg-trainingcenter.com/"
                    }]
                });
            } catch (error) {
                notifications.error("Failed to load article content.");
            } finally {
                this.loading = false;
            }
        }
    };
};
