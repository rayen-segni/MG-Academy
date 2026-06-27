import { helpers } from '../utils/helpers.js';

export const i18nStore = {
    locale: 'en',
    dir: 'ltr',
    translations: null,
    languages: [
        { code: 'en', name: 'English', dir: 'ltr' },
        { code: 'fr', name: 'Français', dir: 'ltr' },
        { code: 'ar', name: 'العربية', dir: 'rtl' }
    ],

    async init() {
        const savedLocale = localStorage.getItem('mg_locale') || this.detectBrowserLanguage();
        await this.setLocale(savedLocale);
    },

    detectBrowserLanguage() {
        const lang = navigator.language || navigator.userLanguage;
        if (!lang) return 'en';
        const code = lang.split('-')[0].toLowerCase();
        return ['en', 'fr', 'ar'].includes(code) ? code : 'en';
    },

    async setLocale(locale) {
        if (!['en', 'fr', 'ar'].includes(locale)) {
            locale = 'en';
        }
        
        try {
            const basePath = helpers.getBasePath();
            const response = await fetch(`${basePath}/locales/${locale}.json`);
            if (!response.ok) throw new Error(`Could not load translations for ${locale}`);
            
            const data = await response.json();
            this.translations = data;
            this.locale = locale;
            
            const matchedLang = this.languages.find(l => l.code === locale);
            this.dir = matchedLang ? matchedLang.dir : 'ltr';
            
            // Apply language and text direction directly to the root document element
            document.documentElement.lang = this.locale;
            document.documentElement.dir = this.dir;
            
            // Persist the user language preference
            localStorage.setItem('mg_locale', this.locale);
        } catch (error) {
            console.error('Translation load error:', error);
            // Fallback if load fails but set state so loop is broken
            this.locale = locale;
            this.dir = locale === 'ar' ? 'rtl' : 'ltr';
            document.documentElement.lang = this.locale;
            document.documentElement.dir = this.dir;
        }
    },

    t(key) {
        if (!this.translations) return key;
        const parts = key.split('.');
        let current = this.translations;
        for (const part of parts) {
            if (current && current[part] !== undefined) {
                current = current[part];
            } else {
                return key;
            }
        }
        return current;
    }
};

// Auto-register inside Alpine if Alpine is already loaded
if (window.Alpine) {
    window.Alpine.store('i18n', i18nStore);
}
