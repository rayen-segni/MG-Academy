import { validators } from "../../utils/validators.js";
import { notifications } from "../../utils/notifications.js";

window.loginController = function() {
    return {
        email: '',
        password: '',
        isLockedOut: false,
        lockoutTimeLeft: 0,
        totalLockoutTime: 300,
        lockoutTimer: null,
        
        init() {
            const lockoutUntil = localStorage.getItem('login_lockout_until');
            const storedTotalTime = localStorage.getItem('login_lockout_total_time');
            if (lockoutUntil) {
                const now = Date.now();
                if (lockoutUntil > now) {
                    const timeLeft = Math.ceil((lockoutUntil - now) / 1000);
                    const totalTime = storedTotalTime ? parseInt(storedTotalTime) : 300;
                    this.totalLockoutTime = totalTime;
                    this.isLockedOut = true;
                    this.lockoutTimeLeft = timeLeft;
                    this.startCountdown(timeLeft);
                } else {
                    this.clearLockout();
                }
            }
        },

        startCountdown(seconds) {
            if (this.lockoutTimer) {
                clearInterval(this.lockoutTimer);
            }
            this.lockoutTimeLeft = seconds;
            this.lockoutTimer = setInterval(() => {
                this.lockoutTimeLeft--;
                if (this.lockoutTimeLeft <= 0) {
                    this.clearLockout();
                }
            }, 1000);
        },

        clearLockout() {
            if (this.lockoutTimer) {
                clearInterval(this.lockoutTimer);
                this.lockoutTimer = null;
            }
            this.isLockedOut = false;
            this.lockoutTimeLeft = 0;
            localStorage.removeItem('login_lockout_until');
            localStorage.removeItem('login_lockout_total_time');
        },

        formatTime(seconds) {
            const mins = Math.floor(seconds / 60);
            const secs = seconds % 60;
            return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        },
        
        async submitForm() {
            if (this.isLockedOut) return;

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
                console.error("Login controller caught error:", error);
                
                if (error.status === 429) {
                    let retryAfter = 300;
                    if (error.detail && typeof error.detail.retry_after === 'number') {
                        retryAfter = error.detail.retry_after;
                    }
                    
                    const lockoutUntil = Date.now() + (retryAfter * 1000);
                    localStorage.setItem('login_lockout_until', lockoutUntil);
                    localStorage.setItem('login_lockout_total_time', retryAfter);
                    
                    this.totalLockoutTime = retryAfter;
                    this.isLockedOut = true;
                    this.startCountdown(retryAfter);
                }
            }
        }
    };
};
