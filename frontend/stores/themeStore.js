// Immediate check on import to prevent theme flash (FOUC)
const initialPref = localStorage.getItem('mg_theme_preference') || 'system';
const isDarkInit = initialPref === 'dark' || 
    (initialPref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
if (isDarkInit) {
    document.documentElement.classList.add('dark');
} else {
    document.documentElement.classList.remove('dark');
}

export const themeStore = {
    preference: initialPref,
    mediaQuery: window.matchMedia('(prefers-color-scheme: dark)'),
    
    init() {
        // Run application on load
        this.applyTheme();
        
        // Listen to system preference changes dynamically
        this.mediaQuery.addEventListener('change', () => {
            if (this.preference === 'system') {
                this.applyTheme();
            }
        });
    },
    
    setTheme(pref) {
        if (pref !== 'light' && pref !== 'dark' && pref !== 'system') return;
        this.preference = pref;
        localStorage.setItem('mg_theme_preference', pref);
        this.applyTheme();
    },
    
    applyTheme() {
        const isDark = this.preference === 'dark' || 
            (this.preference === 'system' && this.mediaQuery.matches);
            
        if (isDark) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }
};

// Auto-register inside Alpine if Alpine is already loaded
if (window.Alpine) {
    window.Alpine.store('theme', themeStore);
}
