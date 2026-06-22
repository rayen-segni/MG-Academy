export const helpers = {
    formatPrice(value) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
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
    
    async loadComponent(containerSelector, componentUrl) {
        try {
            const response = await fetch(componentUrl);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const html = await response.text();
            const container = document.querySelector(containerSelector);
            if (container) {
                container.innerHTML = html;
                
                // Dispatch event to announce layout insertion, which helps wire nested Alpine states
                container.dispatchEvent(new CustomEvent('component-loaded', { 
                    bubbles: true, 
                    detail: { path: componentUrl } 
                }));
            }
        } catch (error) {
            console.error(`Error loading component from ${componentUrl}:`, error);
        }
    }
};

window.helpers = helpers;
