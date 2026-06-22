export const validators = {
    isEmail(value) {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(String(value).toLowerCase());
    },
    
    isPhone(value) {
        // Broad phone number check supporting international prefixes and 7-15 digits
        const regex = /^\+?[0-9\s\-()]{7,15}$/;
        return regex.test(String(value));
    },
    
    isNotEmpty(value) {
        return value !== null && value !== undefined && String(value).trim().length > 0;
    },
    
    isMinLength(value, min) {
        return String(value).length >= min;
    },
    
    isValidPassword(value) {
        // Password must be at least 6 characters
        return String(value).length >= 6;
    },
    
    isValidPrice(value) {
        const number = parseFloat(value);
        return !isNaN(number) && number >= 0;
    }
};

window.validators = validators;
