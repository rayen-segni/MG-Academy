import { userService } from "../../services/userService.js";
import { notifications } from "../../utils/notifications.js";
import { CONFIG } from "../../config.js";

window.usersController = function() {
    return {
        users: [],
        loading: true,
        formOpen: false,
        editMode: false,
        searchQuery: '',
        currentPage: 1,
        totalPages: 1,
        limit: 10,
        formData: {
            id: '',
            first_name: '',
            last_name: '',
            email: '',
            phone: '',
            is_active: true,
            role_id: 2,
            password: ''
        },
        
        async init() {
            await this.fetchUsers();
        },
        
        async fetchUsers() {
            this.loading = true;
            try {
                const offset = (this.currentPage - 1) * this.limit;
                const data = await userService.getUsersList({
                    limit: this.limit,
                    offset: offset,
                    search: this.searchQuery
                });
                this.users = data || [];
                this.totalPages = this.users.length === this.limit ? this.currentPage + 1 : this.currentPage;
            } catch (error) {
                notifications.error("Failed to load user accounts list.");
            } finally {
                this.loading = false;
            }
        },
        
        openEditModal(user) {
            this.editMode = true;
            this.formData = {
                id: user.id,
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
                phone: user.phone || '',
                is_active: user.is_active,
                role_id: user.role === 'admin' ? 1 : 2,
                password: ''
            };
            this.formOpen = true;
        },
        
        openCreateModal() {
            this.editMode = false;
            this.formData = {
                id: '',
                first_name: '',
                last_name: '',
                email: '',
                phone: '',
                is_active: true,
                role_id: 2,
                password: ''
            };
            this.formOpen = true;
        },
        
        async submitForm() {
            try {
                window.Alpine.store('app').setLoading(true);
                if (this.editMode) {
                    const payload = {
                        first_name: this.formData.first_name,
                        last_name: this.formData.last_name,
                        email: this.formData.email,
                        phone: this.formData.phone,
                        is_active: this.formData.is_active,
                        role_id: parseInt(this.formData.role_id)
                    };
                    await userService.updateUser(this.formData.id, payload);
                    notifications.success("User profile updated successfully.");
                } else {
                    const payload = {
                        first_name: this.formData.first_name,
                        last_name: this.formData.last_name,
                        email: this.formData.email,
                        phone: this.formData.phone,
                        is_active: this.formData.is_active,
                        role_id: parseInt(this.formData.role_id),
                        password: this.formData.password
                    };
                    await userService.createUserAdmin(payload);
                    notifications.success("User account created successfully.");
                }
                this.formOpen = false;
                await this.fetchUsers();
            } catch (error) {
                notifications.error(error.message || `Failed to ${this.editMode ? 'update' : 'create'} user profile.`);
            } finally {
                window.Alpine.store('app').setLoading(false);
            }
        },
        
        confirmDelete(userId) {
            window.dispatchEvent(new CustomEvent('open-modal', {
                detail: {
                    title: 'Delete Account',
                    message: `Are you sure you want to permanently delete user account ID ${userId}? This action is irreversible.`,
                    onConfirm: async () => {
                        try {
                            window.Alpine.store('app').setLoading(true);
                            
                            const currentUser = window.Alpine.store('auth').user;
                            const deletingSelf = currentUser && currentUser.id === userId;
                            
                            await userService.deleteUser(userId);
                            notifications.success("Account deleted successfully.");
                            
                            if (deletingSelf) {
                                window.Alpine.store('auth').clearSessionState();
                                window.location.href = CONFIG.PATHS.HOME;
                            } else {
                                await this.fetchUsers();
                            }
                        } catch (error) {
                            notifications.error(error.message || "Failed to delete account.");
                        } finally {
                            window.Alpine.store('app').setLoading(false);
                        }
                    }
                }
            }));
        },
        
        async changePage() {
            await this.fetchUsers();
        }
    };
};
