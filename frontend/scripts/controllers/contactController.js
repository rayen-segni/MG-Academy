import { notifications } from "../../utils/notifications.js";

window.contactController = function() {
    return {
        name: '',
        email: '',
        message: '',
        
        sendMessage() {
            notifications.success("Thank you! Your message has been sent to our staff.");
            this.name = '';
            this.email = '';
            this.message = '';
        }
    };
};
