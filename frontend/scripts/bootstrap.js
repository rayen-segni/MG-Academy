import { CONFIG } from "../config.js";
import { storage } from "../utils/storage.js";
import { helpers } from "../utils/helpers.js";
import { validators } from "../utils/validators.js";
import { notifications } from "../utils/notifications.js";

import { tokenManager } from "./tokenManager.js";
import { routeGuard } from "./routeGuard.js";
import { apiClient } from "../services/apiClient.js";
import { authService } from "../services/authService.js";

import { appStore } from "../stores/appStore.js";
import { authStore } from "../stores/authStore.js";
import { themeStore } from "../stores/themeStore.js";
import { i18nStore } from "../stores/i18nStore.js";
import { authBootstrap } from "./auth.js";

// Register Alpine stores on initialization
document.addEventListener('alpine:init', () => {
    Alpine.store('app', appStore);
    Alpine.store('auth', authStore);
    Alpine.store('theme', themeStore);
    Alpine.store('i18n', i18nStore);

    // Initialize Language Manager
    i18nStore.init();

    // Initialize Theme Manager
    themeStore.init();

    // Bootstrap Auth (checks sessions and guards active route)
    authBootstrap();
});
