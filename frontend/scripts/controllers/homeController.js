import { serviceService } from "../../services/serviceService.js";
import { newsService } from "../../services/newsService.js";
import { helpers } from "../../utils/helpers.js";
import { notifications } from "../../utils/notifications.js";
import { validators } from "../../utils/validators.js";

window.homeController = function() {
    return {
        services: [],
        news: [],
        loadingServices: true,
        loadingNews: true,
        contactForm: {
            name: '',
            email: '',
            message: ''
        },
        sendingContact: false,
        helpers: helpers,
        
        async init() {
            this.fetchServices();
            this.fetchNews();
        },
        
        async fetchServices() {
            this.loadingServices = true;
            try {
                const data = await serviceService.getServices();
                this.services = data || [];
            } catch (error) {
                console.error("Failed to load services:", error);
            } finally {
                this.loadingServices = false;
            }
        },
        
        async fetchNews() {
            this.loadingNews = true;
            try {
                const data = await newsService.getNews({ limit: 2 });
                this.news = data || [];
            } catch (error) {
                console.error("Failed to load news:", error);
            } finally {
                this.loadingNews = false;
            }
        },
        
        async submitContact() {
            if (!this.contactForm.name || !this.contactForm.email || !this.contactForm.message) {
                notifications.show("Please fill out all fields.", "error");
                return;
            }
            if (!validators.email(this.contactForm.email)) {
                notifications.show("Please enter a valid email address.", "error");
                return;
            }
            
            this.sendingContact = true;
            try {
                // Mock contact submission delay
                await new Promise(resolve => setTimeout(resolve, 1000));
                notifications.show("Thank you! Your message has been sent successfully.", "success");
                this.contactForm.name = '';
                this.contactForm.email = '';
                this.contactForm.message = '';
            } catch (error) {
                notifications.show("Failed to send message. Please try again.", "error");
            } finally {
                this.sendingContact = false;
            }
        }
    };
};
