import { CONFIG } from '../config.js';
import { tokenManager } from './tokenManager.js';

export const routeGuard = {
    checkCurrentRoute() {
        const path = window.location.pathname;
        const token = tokenManager.getAccessToken();
        const role = tokenManager.getUserRole();
        
        // Match route constraints
        const isAdminRoute = path.includes('/admin/');
        const isStudentRoute = path.includes('/pages/dashboard.html') || 
                               path.includes('/pages/profile.html') || 
                               path.includes('/pages/enrollments.html');
        const isAuthPortalRoute = path.includes('/pages/login.html') || 
                                  path.includes('/pages/register.html');

        if (isAdminRoute) {
            if (!token || tokenManager.isTokenExpired(token)) {
                tokenManager.clearTokens();
                window.location.href = CONFIG.PATHS.LOGIN + `?redirect=${encodeURIComponent(window.location.search ? path + window.location.search : path)}`;
                return false;
            }
            if (role !== 'admin') {
                // Insufficient role: redirect to normal student workspace
                window.location.href = CONFIG.PATHS.DASHBOARD;
                return false;
            }
        } else if (isStudentRoute) {
            if (!token || tokenManager.isTokenExpired(token)) {
                tokenManager.clearTokens();
                window.location.href = CONFIG.PATHS.LOGIN + `?redirect=${encodeURIComponent(window.location.search ? path + window.location.search : path)}`;
                return false;
            }
            if (role === 'admin') {
                if (path.includes('/pages/dashboard.html')) {
                    window.location.href = CONFIG.PATHS.ADMIN_DASHBOARD;
                    return false;
                }
                if (path.includes('/pages/enrollments.html')) {
                    window.location.href = CONFIG.PATHS.ADMIN_ENROLLMENTS;
                    return false;
                }
            }
        } else if (isAuthPortalRoute) {
            // Avoid authenticating twice, redirect back to dashboards
            if (token && !tokenManager.isTokenExpired(token)) {
                if (role === 'admin') {
                    window.location.href = CONFIG.PATHS.ADMIN_DASHBOARD;
                } else {
                    window.location.href = CONFIG.PATHS.DASHBOARD;
                }
                return false;
            }
        }
        
        return true;
    }
};

window.routeGuard = routeGuard;
