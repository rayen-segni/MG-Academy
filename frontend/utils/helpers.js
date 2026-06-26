import { CONFIG } from '../config.js';

export const helpers = {
    formatPrice(value) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
    },
    
    getMediaUrl(path) {
        if (!path) return '';
        try {
            const urlObj = new URL(path);
            // If it's an absolute URL but points to uploads, replace the origin
            if (urlObj.pathname.startsWith('/uploads')) {
                return CONFIG.MEDIA_BASE_URL + urlObj.pathname;
            }
            return path; // External URLs (like unsplash placeholders) remain intact
        } catch (e) {
            // It's a relative path
            if (path.startsWith('/uploads')) {
                return CONFIG.MEDIA_BASE_URL + path;
            }
            return path;
        }
    },
    
    formatDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    },
    
    getQueryParam(name) {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get(name);
    },
    
    getBasePath() {
        const path = window.location.pathname;
        const match = path.match(/^.*\/(frontend)\/?/);
        if (match) {
            return match[0].endsWith('/') ? match[0].slice(0, -1) : match[0];
        }
        return '';
    },

    async loadComponent(containerSelector, componentUrl) {
        try {
            const basePath = this.getBasePath();
            let targetUrl = componentUrl;
            if (componentUrl.startsWith('/')) {
                targetUrl = basePath + componentUrl;
            }
            
            const response = await fetch(targetUrl);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const html = await response.text();
            const container = document.querySelector(containerSelector);
            if (container) {
                container.innerHTML = html;
                
                // Rewrite absolute links if running under a subdirectory base path
                if (basePath) {
                    container.querySelectorAll('[href^="/"]').forEach(el => {
                        const href = el.getAttribute('href');
                        if (!href.startsWith(basePath)) {
                            el.setAttribute('href', basePath + href);
                        }
                    });
                    container.querySelectorAll('[src^="/"]').forEach(el => {
                        const src = el.getAttribute('src');
                        if (!src.startsWith(basePath)) {
                            el.setAttribute('src', basePath + src);
                        }
                    });
                }
                
                // Dispatch event to announce layout insertion, which helps wire nested Alpine states
                container.dispatchEvent(new CustomEvent('component-loaded', { 
                    bubbles: true, 
                    detail: { path: componentUrl } 
                }));
            }
        } catch (error) {
            console.error(`Error loading component from ${componentUrl}:`, error);
        }
    },

    injectSchema(schemaData) {
        try {
            const existingSchemas = document.querySelectorAll('script[type="application/ld+json"].dynamic-schema');
            existingSchemas.forEach(el => el.remove());
            
            const script = document.createElement('script');
            script.type = 'application/ld+json';
            script.className = 'dynamic-schema';
            script.text = JSON.stringify(schemaData);
            document.head.appendChild(script);
        } catch (e) {
            console.error("Schema injection error:", e);
        }
    },
    
    updateMetaTags(metaConfig = {}) {
        if (metaConfig.title) {
            document.title = metaConfig.title;
        }
        
        const setMeta = (name, content, isProperty = false) => {
            if (!content) return;
            const selector = isProperty ? `meta[property="${name}"]` : `meta[name="${name}"]`;
            let el = document.querySelector(selector);
            if (!el) {
                el = document.createElement('meta');
                if (isProperty) el.setAttribute('property', name);
                else el.setAttribute('name', name);
                document.head.appendChild(el);
            }
            el.setAttribute('content', content);
        };
        
        setMeta('description', metaConfig.description);
        setMeta('og:title', metaConfig.title || metaConfig.ogTitle, true);
        setMeta('og:description', metaConfig.description || metaConfig.ogDescription, true);
        setMeta('og:image', metaConfig.image || metaConfig.ogImage, true);
        setMeta('og:url', metaConfig.url || window.location.href, true);
        
        if (metaConfig.canonical) {
            let link = document.querySelector('link[rel="canonical"]');
            if (!link) {
                link = document.createElement('link');
                link.setAttribute('rel', 'canonical');
                document.head.appendChild(link);
            }
            link.setAttribute('href', metaConfig.canonical);
        }
    },

    async getCourseService() {
        if (window.courseService) return window.courseService;
        const basePath = this.getBasePath();
        const module = await import(basePath + '/services/courseService.js');
        return module.courseService;
    },
    async getServiceService() {
        if (window.serviceService) return window.serviceService;
        const basePath = this.getBasePath();
        const module = await import(basePath + '/services/serviceService.js');
        return module.serviceService;
    },
    async getNewsService() {
        if (window.newsService) return window.newsService;
        const basePath = this.getBasePath();
        const module = await import(basePath + '/services/newsService.js');
        return module.newsService;
    },

    async uploadFile(file, slug = null, folder = 'courses') {
        const formData = new FormData();
        formData.append('file', file);
        
        let url = `${CONFIG.API_BASE_URL}/upload`;
        const params = new URLSearchParams();
        params.append('folder', folder);
        if (slug) params.append('slug', encodeURIComponent(slug));
        url += `?${params.toString()}`;
        
        const response = await fetch(url, {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            throw new Error('Failed to upload file');
        }
        
        const data = await response.json();
        
        let resultUrl = data.url;
        try {
            const urlObj = new URL(resultUrl);
            resultUrl = urlObj.pathname;
        } catch (e) {
            // It's already relative
        }
        
        return resultUrl;
    }
};

window.helpers = helpers;

