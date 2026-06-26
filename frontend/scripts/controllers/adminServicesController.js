import { serviceService } from "../../services/serviceService.js";
import { helpers } from "../../utils/helpers.js";
import { notifications } from "../../utils/notifications.js";
import { initDragDropSupport } from "../../utils/dragDropHelper.js";

window.adminServicesController = function() {
    return {
        services: [],
        loading: true,
        formOpen: false,
        editMode: false,
        searchQuery: '',
        currentPage: 1,
        totalPages: 1,
        limit: 20,
        helpers: helpers,

        // Cover image file state
        coverFile: null,
        coverFileName: '',

        formData: {
            id: null,
            title: '',
            description: '',
            cover_image: '',
            display_order: 0,
        },

        // Spread drag-drop mixin (uses 'services' as the items array key)
        // We override saveOrderToDb below because services use id (not slug)
        ...initDragDropSupport({
            itemsKey: 'services',
            updateServiceFn: (id, data) => serviceService.updateService(id, data),
            entityName: 'service'
        }),

        // Override: drag helper calls updateServiceFn(item.slug, ...) but services use id
        async saveOrderToDb() {
            try {
                notifications.info('Updating service display order...');
                const promises = this.services.map(item =>
                    serviceService.updateService(item.id, { display_order: item.display_order })
                );
                await Promise.all(promises);
                notifications.success('Service display order updated successfully.');
            } catch (error) {
                notifications.error('Failed to save updated service order.');
                console.error(error);
            }
        },

        async init() {
            await this.fetchServices();
        },

        get filteredServices() {
            if (!this.searchQuery.trim()) return this.services;
            const q = this.searchQuery.toLowerCase();
            return this.services.filter(s =>
                s.title.toLowerCase().includes(q) ||
                s.description.toLowerCase().includes(q)
            );
        },

        async fetchServices() {
            this.loading = true;
            try {
                const offset = (this.currentPage - 1) * this.limit;
                const data = await serviceService.getServices({ limit: this.limit, offset });
                this.services = data || [];
                this.totalPages = this.services.length === this.limit ? this.currentPage + 1 : this.currentPage;
            } catch (error) {
                notifications.error('Failed to load services.');
            } finally {
                this.loading = false;
            }
        },

        openCreateModal() {
            this.editMode = false;
            this.coverFile = null;
            this.coverFileName = '';
            const maxOrder = this.services.reduce((m, s) => s.display_order > m ? s.display_order : m, 0);
            this.formData = {
                id: null,
                title: '',
                description: '',
                cover_image: '',
                display_order: maxOrder + 1,
            };
            this.formOpen = true;
        },

        openEditModal(service) {
            this.editMode = true;
            this.coverFile = null;
            this.coverFileName = '';
            this.formData = { ...service };
            this.formOpen = true;
        },

        async submitForm() {
            try {
                window.Alpine.store('app').setLoading(true);

                // Upload cover image if a file was selected
                if (this.coverFile) {
                    try {
                        const slugBase = this.formData.title
                            ? this.formData.title.toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]+/g, '').replace(/-+/g, '-').replace(/^-+|-+$/g, '')
                            : 'service';
                        const url = await helpers.uploadFile(this.coverFile, slugBase, 'services');
                        this.formData.cover_image = url;
                    } catch (err) {
                        notifications.error('Cover image upload failed.');
                        return;
                    }
                }

                const payload = {
                    title: this.formData.title,
                    description: this.formData.description,
                    cover_image: this.formData.cover_image,
                    display_order: parseInt(this.formData.display_order) || 0,
                };

                if (this.editMode) {
                    await serviceService.updateService(this.formData.id, payload);
                    notifications.success('Service updated successfully.');
                } else {
                    await serviceService.createService(payload);
                    notifications.success('Service created successfully.');
                }

                this.formOpen = false;
                await this.fetchServices();
            } catch (error) {
                notifications.error(error.message || `Failed to ${this.editMode ? 'update' : 'create'} service.`);
            } finally {
                window.Alpine.store('app').setLoading(false);
            }
        },

        confirmDelete(service) {
            window.dispatchEvent(new CustomEvent('open-modal', {
                detail: {
                    title: 'Delete Service',
                    message: `Are you sure you want to permanently delete "${service.title}"? This removes it from the public services page.`,
                    onConfirm: async () => {
                        try {
                            window.Alpine.store('app').setLoading(true);
                            await serviceService.deleteService(service.id);
                            notifications.success('Service deleted successfully.');
                            await this.fetchServices();
                        } catch (error) {
                            notifications.error(error.message || 'Failed to delete service.');
                        } finally {
                            window.Alpine.store('app').setLoading(false);
                        }
                    }
                }
            }));
        },

        async changePage() {
            await this.fetchServices();
        }
    };
};
