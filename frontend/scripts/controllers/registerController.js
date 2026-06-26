import { CONFIG } from "../../config.js";
import { userService } from "../../services/userService.js";
import { validators } from "../../utils/validators.js";
import { notifications } from "../../utils/notifications.js";

window.registerController = function() {
    return {
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        password: '',
        
        async submitForm() {
            if (!validators.isNotEmpty(this.firstName) || !validators.isNotEmpty(this.lastName)) {
                notifications.error("Full name is required.");
                return;
            }
            if (!validators.isEmail(this.email)) {
                notifications.error("Please enter a valid email address.");
                return;
            }
            if (!validators.isPhone(this.phone)) {
                notifications.error("Please enter a valid phone number.");
                return;
            }
            if (!validators.isValidPassword(this.password)) {
                notifications.error("Password must be at least 6 characters.");
                return;
            }
            
            try {
                window.Alpine.store('app').setLoading(true);
                await userService.register({
                    first_name: this.firstName,
                    last_name: this.lastName,
                    email: this.email,
                    phone: this.phone,
                    password: this.password
                });
                notifications.success("Registration successful! Redirecting to login...");
                setTimeout(() => {
                    window.location.href = CONFIG.PATHS.LOGIN;
                }, 2000);
            } catch (error) {
                notifications.error(error.message || "Registration failed. Email already exists?");
            } finally {
                window.Alpine.store('app').setLoading(false);
            }
        }
    };
};
