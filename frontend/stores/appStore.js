import { helpers } from '../utils/helpers.js';

export const appStore = {
    isLoading: false,
    toasts: [],
    
    setLoading(state) {
        this.isLoading = state;
    },
    
    addToast(message, type = 'info', duration = 4000) {
        const id = Date.now() + Math.random().toString(36).substring(2, 9);
        this.toasts.push({ id, message, type });
        
        setTimeout(() => {
            this.removeToast(id);
        }, duration);
    },
    
    removeToast(id) {
        this.toasts = this.toasts.filter(toast => toast.id !== id);
    },
    
    async loadLayout(selector, url) {
        await helpers.loadComponent(selector, url);
    }
};

// Auto-register inside Alpine if Alpine is already loaded
if (window.Alpine) {
    window.Alpine.store('app', appStore);
}
