import { userService } from "../../services/userService.js";
import { validators } from "../../utils/validators.js";
import { notifications } from "../../utils/notifications.js";

window.profileController = function() {
    return {
        firstName: '',
        lastName: '',
        phone: '',
        password: '',
        updating: false,
        
        init() {
            // Populate fields when store profile loads
            this.$watch('$store.auth.user', (user) => {
                if (user) {
                    this.firstName = user.first_name || '';
                    this.lastName = user.last_name || '';
                    this.phone = user.phone || '';
                }
            });
            
            if (window.Alpine.store('auth').user) {
                const user = window.Alpine.store('auth').user;
                this.firstName = user.first_name || '';
                this.lastName = user.last_name || '';
                this.phone = user.phone || '';
            }
        },
        
        async updateProfile() {
            const payload = {};
            if (validators.isNotEmpty(this.firstName)) payload.first_name = this.firstName;
            if (validators.isNotEmpty(this.lastName)) payload.last_name = this.lastName;
            if (validators.isNotEmpty(this.phone)) payload.phone = this.phone;
            if (validators.isNotEmpty(this.password)) {
                if (!validators.isValidPassword(this.password)) {
                    notifications.error("Password must be at least 6 characters.");
                    return;
                }
                payload.password = this.password;
            }
            
            this.updating = true;
            try {
                const userStore = window.Alpine.store('auth');
                const updated = await userService.updateUser(userStore.user.id, payload);
                userStore.user = updated;
                notifications.success("Profile details updated successfully!");
            } catch (error) {
                notifications.error(error.message || "Failed to update profile.");
            } finally {
                this.updating = false;
            }
        }
    };
};
