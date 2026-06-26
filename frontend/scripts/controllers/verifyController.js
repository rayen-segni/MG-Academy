import { certificateService } from "../../services/certificateService.js";
import { helpers } from "../../utils/helpers.js";
import { notifications } from "../../utils/notifications.js";

window.verifyController = function() {
    return {
        code: '',
        loading: false,
        result: null,
        helpers: helpers,
        
        async init() {
            const queryCode = helpers.getQueryParam('code');
            if (queryCode) {
                this.code = queryCode;
                await this.verify();
            }
        },
        
        async verify() {
            if (!this.code.trim()) {
                notifications.error("Please enter a verification code.");
                return;
            }
            this.loading = true;
            this.result = null;
            try {
                this.result = await certificateService.verifyCertificate(this.code.trim());
                notifications.success("Certificate successfully parsed.");
            } catch (error) {
                notifications.error(error.message || "Failed to verify certificate code. Not found?");
            } finally {
                this.loading = false;
            }
        }
    };
};
