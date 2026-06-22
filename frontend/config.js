export const CONFIG = {
    API_BASE_URL: "http://127.0.0.1:8000/v1",
    APP_NAME: "MG-Academy",
    PATHS: {
        HOME: "/index.html",
        LOGIN: "/pages/login.html",
        REGISTER: "/pages/register.html",
        DASHBOARD: "/pages/dashboard.html",
        PROFILE: "/pages/profile.html",
        ENROLLMENTS: "/pages/enrollments.html",
        ADMIN_DASHBOARD: "/admin/dashboard.html",
        VERIFY_CERTIFICATE: "/pages/verify.html"
    },
    STORAGE_KEYS: {
        ACCESS_TOKEN: "mg_access_token",
        REFRESH_TOKEN: "mg_refresh_token",
        USER_DATA: "mg_user_profile"
    }
};

// Fallback to window for non-module script access if needed
window.CONFIG = CONFIG;
