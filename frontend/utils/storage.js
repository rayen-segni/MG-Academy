export const storage = {
    get(key, defaultValue = null, useSession = false) {
        const store = useSession ? sessionStorage : localStorage;
        const value = store.getItem(key);
        if (value === null) return defaultValue;
        try {
            return JSON.parse(value);
        } catch {
            return value;
        }
    },
    
    set(key, value, useSession = false) {
        const store = useSession ? sessionStorage : localStorage;
        const serialized = typeof value === 'object' && value !== null ? JSON.stringify(value) : value;
        store.setItem(key, serialized);
    },
    
    remove(key, useSession = false) {
        const store = useSession ? sessionStorage : localStorage;
        store.removeItem(key);
    },
    
    clear(useSession = false) {
        const store = useSession ? sessionStorage : localStorage;
        store.clear();
    }
};

window.storage = storage;
