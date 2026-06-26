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
                    title: `${this.article.title} - MG Academy News`,
                    description: this.article.content.substring(0, 160) + '...',
                    image: helpers.getMediaUrl(this.article.cover_image),
                    canonical: `${CONFIG.APP_BASE_URL}/pages/news-details.html?slug=${this.article.slug}`,
                    url: `${CONFIG.APP_BASE_URL}/pages/news-details.html?slug=${this.article.slug}`
                });
                
                const schemaData = {
                    "@context": "https://schema.org",
                    "@type": "NewsArticle",
                    "headline": this.article.title,
                    "image": [
                        helpers.getMediaUrl(this.article.cover_image)
                    ],
                    "datePublished": this.article.published_at || this.article.created_at,
                    "dateModified": this.article.updated_at,
                    "author": [{
                        "@type": "Organization",
                        "name": "MG Academy",
                        "url": `${CONFIG.APP_BASE_URL}/`
                    }]
                };
                helpers.injectSchema(schemaData);
            } catch (error) {
                notifications.error("Failed to load article content.");
            } finally {
                this.loading = false;
            }
        }
    };
};
