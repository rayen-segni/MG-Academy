import { newsService } from "../../services/newsService.js";
import { helpers } from "../../utils/helpers.js";
import { notifications } from "../../utils/notifications.js";
import { initDragDropSupport } from "../../utils/dragDropHelper.js";

window.adminNewsController = function() {
    return {
        articles: [],
        loading: true,
        formOpen: false,
        editMode: false,
        searchQuery: '',
        currentPage: 1,
        totalPages: 1,
        limit: 10,
        helpers: helpers,
        coverFile: null,
        coverFileName: '',
        positionType: 'bottom',
        aboveArticleId: '',
        formData: {
            title: '',
            slug: '',
            content: '',
            cover_image: '',
            display_order: 0,
            published: false
        },
        
        ...initDragDropSupport({ itemsKey: 'articles', updateServiceFn: newsService.updateNews.bind(newsService), entityName: 'news' }),
        
        async init() {
            await this.fetchNews();
        },
        
        async fetchNews() {
            this.loading = true;
            try {
                const offset = (this.currentPage - 1) * this.limit;
                const data = await newsService.getNewsAdmin({
                    limit: this.limit,
                    offset: offset,
                    search: this.searchQuery || undefined
                });
                this.articles = data || [];
                this.totalPages = this.articles.length === this.limit ? this.currentPage + 1 : this.currentPage;
            } catch (error) {
                notifications.error("Failed to load news records database.");
            } finally {
                this.loading = false;
            }
        },
        
        openCreateModal() {
            this.editMode = false;
            this.coverFile = null;
            this.coverFileName = '';
            this.positionType = 'bottom';
            this.aboveArticleId = '';
            this.formData = {
                title: '',
                slug: '',
                content: '',
                cover_image: '',
                display_order: 0,
                published: false
            };
            this.formOpen = true;
        },
        
        openEditModal(item) {
            this.editMode = true;
            this.coverFile = null;
            this.coverFileName = '';
            
            const currentIdx = this.articles.findIndex(a => a.id === item.id);
            if (currentIdx !== -1 && currentIdx < this.articles.length - 1) {
                this.positionType = 'above';
                this.aboveArticleId = this.articles[currentIdx + 1].id;
            } else {
                this.positionType = 'bottom';
                this.aboveArticleId = '';
            }

            this.formData = { ...item };
            this.formOpen = true;
        },
        
        async submitForm() {
            try {
                window.Alpine.store('app').setLoading(true);
                
                if (this.coverFile) {
                    try {
                        let uploadSlug = this.formData.slug;
                        if (!uploadSlug && this.formData.title) {
                            const normalized = this.formData.title.toLowerCase().replace(/[\s\_]+/g, '-').replace(/[^a-z0-9\-]+/g, '').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
                            const day = new Date().getDate();
                            uploadSlug = `${normalized}-${day}`;
                        }
                        const url = await helpers.uploadFile(this.coverFile, uploadSlug, 'news');
                        this.formData.cover_image = url;
                    } catch (err) {
                        notifications.error("Cover image upload failed.");
                        return;
                    }
                }
                
                let finalDisplayOrder = 1;
                if (this.positionType === 'bottom') {
                    const maxOrder = this.articles.reduce((max, a) => a.display_order > max ? a.display_order : max, 0);
                    finalDisplayOrder = maxOrder + 1;
                } else if (this.positionType === 'above' && this.aboveArticleId) {
                    const targetArticle = this.articles.find(a => a.id == this.aboveArticleId);
                    if (targetArticle) {
                        finalDisplayOrder = targetArticle.display_order;
                    }
                }

                const payload = {
                    title: this.formData.title,
                    content: this.formData.content,
                    cover_image: this.formData.cover_image,
                    display_order: finalDisplayOrder,
                    published: this.formData.published
                };

                let savedArticle = null;
                if (this.editMode) {
                    savedArticle = await newsService.updateNews(this.formData.slug, payload);
                    notifications.success("News article updated.");
                } else {
                    savedArticle = await newsService.createNews(payload);
                    notifications.success("News article successfully published/drafted.");
                }
                
                // Insert/reorder local list and synchronize display orders
                let list = [...this.articles];
                if (this.editMode) {
                    list = list.filter(a => a.id !== savedArticle.id);
                }
                
                if (this.positionType === 'above' && this.aboveArticleId) {
                    const insertIndex = list.findIndex(a => a.id == this.aboveArticleId);
                    if (insertIndex !== -1) {
                        list.splice(insertIndex, 0, savedArticle);
                    } else {
                        list.push(savedArticle);
                    }
                } else {
                    list.push(savedArticle);
                }
                
                list.forEach((article, idx) => {
                    const offset = (this.currentPage - 1) * this.limit;
                    article.display_order = offset + idx + 1;
                });
                
                const promises = list.map(article => 
                    newsService.updateNews(article.slug, { display_order: article.display_order })
                );
                await Promise.all(promises);
                
                this.formOpen = false;
                await this.fetchNews();
            } catch (error) {
                notifications.error(error.message || "Failed to save news article.");
            } finally {
                window.Alpine.store('app').setLoading(false);
            }
        },
        
        confirmDelete(slug) {
            window.dispatchEvent(new CustomEvent('open-modal', {
                detail: {
                    title: 'Delete News Article',
                    message: `Are you sure you want to permanently delete news article slug: "${slug}"?`,
                    onConfirm: async () => {
                        try {
                            window.Alpine.store('app').setLoading(true);
                            await newsService.deleteNews(slug);
                            notifications.success("Article deleted successfully.");
                            await this.fetchNews();
                        } catch (error) {
                            notifications.error(error.message || "Failed to delete article.");
                        } finally {
                            window.Alpine.store('app').setLoading(false);
                        }
                    }
                }
            }));
        },
        
        async changePage() {
            await this.fetchNews();
        }
    };
};
