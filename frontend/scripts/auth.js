import { routeGuard } from './routeGuard.js';
import { tokenManager } from './tokenManager.js';

export function authBootstrap() {
    // Run route authorization check immediately
    const ok = routeGuard.checkCurrentRoute();
    if (!ok) return;

    // Initialize the Alpine auth store context if available
    if (window.Alpine) {
        const authStore = window.Alpine.store('auth');
        if (authStore) {
            authStore.initSession();
        }
    }
}

// Auto-bootstrap on load to run route guard checks immediately
authBootstrap();
