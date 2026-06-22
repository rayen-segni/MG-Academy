import { storage } from './storage.js';

const TRANSLATIONS = {
    en: {
        explore_catalog: "Explore Catalog",
        verify_cert: "Verify Certificate",
        about_us: "About Us",
        contact_support: "Contact Support",
        slogan: "Unlock Unlimited Knowledge",
        hero_title: "Empower Your Career with MG-Academy",
        hero_desc: "High-quality courses designed by industrial experts. Learn at your own pace, get recognized certificates, and stay updated."
    },
    es: {
        explore_catalog: "Explorar Catálogo",
        verify_cert: "Verificar Certificado",
        about_us: "Sobre Nosotros",
        contact_support: "Contacto Soporte",
        slogan: "Desbloquea Conocimiento Ilimitado",
        hero_title: "Potencia tu Carrera con MG-Academy",
        hero_desc: "Cursos de alta calidad diseñados por expertos de la industria. Aprenda a su propio ritmo, obtenga certificados y manténgase actualizado."
    }
};

export const i18n = {
    locale: storage.get('mg_locale', 'en'),
    
    setLocale(newLocale) {
        if (TRANSLATIONS[newLocale]) {
            this.locale = newLocale;
            storage.set('mg_locale', newLocale);
            
            // Set dynamic html lang tag
            document.documentElement.setAttribute('lang', newLocale);
            
            // Reload page to re-render translate bindings
            window.location.reload();
        }
    },
    
    t(key) {
        return TRANSLATIONS[this.locale]?.[key] || TRANSLATIONS['en']?.[key] || key;
    }
};

window.i18n = i18n;
