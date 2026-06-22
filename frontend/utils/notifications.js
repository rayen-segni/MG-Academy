export const notifications = {
    show(message, type = 'info', duration = 4000) {
        if (window.Alpine && window.Alpine.store('app')) {
            window.Alpine.store('app').addToast(message, type, duration);
        } else {
            console.log(`[Notification] [${type.toUpperCase()}]: ${message}`);
            window.dispatchEvent(new CustomEvent('toast-dispatch', { 
                detail: { message, type, duration } 
            }));
        }
    },
    
    success(message, duration) {
        this.show(message, 'success', duration);
    },
    
    error(message, duration) {
        this.show(message, 'error', duration);
    },
    
    warning(message, duration) {
        this.show(message, 'warning', duration);
    },
    
    info(message, duration) {
        this.show(message, 'info', duration);
    }
};

window.notifications = notifications;
