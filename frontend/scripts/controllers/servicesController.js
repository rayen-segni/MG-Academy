import { serviceService } from "../../services/serviceService.js";
import { helpers } from "../../utils/helpers.js";

window.servicesController = function() {
    return {
        services: [],
        loading: true,
        helpers: helpers,
        
        async init() {
            await this.fetchServices();
        },
        
        async fetchServices() {
            this.loading = true;
            try {
                // Fetch all services, ordered by display_order from the API
                const data = await serviceService.getServices({
                    limit: 100, // Fetch up to 100 to show all services on public page
                    offset: 0
                });
                this.services = data || [];
            } catch (error) {
                console.error("Failed to load services:", error);
            } finally {
                this.loading = false;
            }
        }
    };
};
