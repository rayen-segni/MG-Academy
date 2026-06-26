import { validators } from "../../utils/validators.js";
import { notifications } from "../../utils/notifications.js";

window.loginController = function() {
    return {
        email: '',
        password: '',
        
        async submitForm() {
            if (!validators.isEmail(this.email)) {
                notifications.error("Please enter a valid email address.");
                return;
            }
            if (!validators.isNotEmpty(this.password)) {
                notifications.error("Password is required.");
                return;
            }
            
            try {
                await window.Alpine.store('auth').login(this.email, this.password);
            } catch (error) {
                // Handled inside store but can log here
                console.error("Login controller caught error:", error);
            }
        }
    };
};
