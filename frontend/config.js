const BACKEND_BASE_URL = "https://mg-academy.onrender.com";

const getBasePath = () => {
    const path = window.location.pathname;
    const match = path.match(/^.*\/(frontend)\/?/);
    if (match) {
        return match[0].endsWith('/') ? match[0].slice(0, -1) : match[0];
    }
    return '';
};

const basePath = getBasePath();

export const CONFIG = {
    APP_BASE_URL: "https://mg-trainingcenter.com",
    MEDIA_BASE_URL: BACKEND_BASE_URL,
    API_BASE_URL: `${BACKEND_BASE_URL}/v1`,
    APP_NAME: "MG-Academy",
    PATHS: {
        HOME: basePath + "/index.html",
        LOGIN: basePath + "/pages/login.html",
        REGISTER: basePath + "/pages/register.html",
        DASHBOARD: basePath + "/pages/dashboard.html",
        PROFILE: basePath + "/pages/profile.html",
        ENROLLMENTS: basePath + "/pages/enrollments.html",
        ADMIN_DASHBOARD: basePath + "/admin/dashboard.html",
        ADMIN_ENROLLMENTS: basePath + "/admin/enrollments.html",
        ADMIN_SERVICES: basePath + "/admin/services.html",
        VERIFY_CERTIFICATE: basePath + "/pages/verify.html",
        SERVICES: basePath + "/pages/services.html",
        COURSE_DETAILS: basePath + "/pages/course-details.html"
    },
    STORAGE_KEYS: {
        ACCESS_TOKEN: "mg_access_token",
        REFRESH_TOKEN: "mg_refresh_token",
        USER_DATA: "mg_user_profile"
    }
};

// Fallback to window for non-module script access if needed
window.CONFIG = CONFIG;
