/**
 * Validation Service
 * Provides validation functions for data models
 * Based on contract specifications from parameter-operations.json and session-operations.json
 */

export class ValidationService {
    /**
     * Validate a complete parameter object
     * @param {Object} parameter - Parameter to validate
     * @returns {Object} Validation result { isValid, errors }
     */
    static validateParameter(parameter) {
        const errors = [];

        // Required fields validation
        if (!parameter.id) {
            errors.push('Parameter ID is required');
        }

        if (!parameter.type) {
            errors.push('Parameter type is required');
        } else if (!['text', 'image'].includes(parameter.type)) {
            errors.push('Parameter type must be "text" or "image"');
        }

        if (parameter.content === undefined || parameter.content === null) {
            errors.push('Parameter content is required');
        }

        // Type-specific validation
        if (parameter.type === 'text') {
            const contentValidation = this.validateParameterContent('text', parameter.content);
            if (!contentValidation.isValid) {
                errors.push(...contentValidation.errors);
            }
        } else if (parameter.type === 'image') {
            const contentValidation = this.validateParameterContent('image', parameter.content, parameter.altText);
            if (!contentValidation.isValid) {
                errors.push(...contentValidation.errors);
            }
        }

        // Category validation
        if (parameter.category !== null && parameter.category !== undefined) {
            if (!['strengths', 'weaknesses'].includes(parameter.category)) {
                errors.push('Parameter category must be "strengths", "weaknesses", or null');
            }
        }

        // Position validation
        if (parameter.position) {
            const positionValidation = this.validatePosition(parameter.position);
            if (!positionValidation.isValid) {
                errors.push(...positionValidation.errors);
            }
        }

        // Timestamp validation
        if (parameter.createdAt && !this.isValidTimestamp(parameter.createdAt)) {
            errors.push('Invalid createdAt timestamp');
        }

        if (parameter.updatedAt && !this.isValidTimestamp(parameter.updatedAt)) {
            errors.push('Invalid updatedAt timestamp');
        }

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    /**
     * Validate parameter content based on type
     * @param {string} type - Parameter type ('text' or 'image')
     * @param {string} content - Content to validate
     * @param {string} [altText] - Alt text (required for images)
     * @returns {Object} Validation result { isValid, errors }
     */
    static validateParameterContent(type, content, altText = null) {
        const errors = [];

        if (type === 'text') {
            // Text content validation
            if (typeof content !== 'string') {
                errors.push('Text content must be a string');
            } else {
                if (content.length === 0) {
                    errors.push('Text content cannot be empty');
                } else if (content.length > 100) {
                    errors.push('Text content cannot exceed 100 characters');
                }
            }
        } else if (type === 'image') {
            // Image content validation
            if (typeof content !== 'string') {
                errors.push('Image content must be a string (data URL)');
            } else {
                if (!this.isValidDataURL(content)) {
                    errors.push('Image content must be a valid data URL');
                }
            }

            // Alt text validation for images
            if (!altText || typeof altText !== 'string') {
                errors.push('Alt text is required for image parameters');
            } else if (altText.length > 200) {
                errors.push('Alt text cannot exceed 200 characters');
            }
        }

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    /**
     * Validate position coordinates
     * @param {Object} position - Position object
     * @returns {Object} Validation result { isValid, errors }
     */
    static validatePosition(position) {
        const errors = [];

        if (!position || typeof position !== 'object') {
            errors.push('Position must be an object');
            return { isValid: false, errors };
        }

        // X coordinate validation
        if (position.x === undefined || position.x === null) {
            errors.push('Position x coordinate is required');
        } else if (typeof position.x !== 'number' || position.x < 0) {
            errors.push('Position x coordinate must be a non-negative number');
        }

        // Y coordinate validation
        if (position.y === undefined || position.y === null) {
            errors.push('Position y coordinate is required');
        } else if (typeof position.y !== 'number' || position.y < 0) {
            errors.push('Position y coordinate must be a non-negative number');
        }

        // Z-index validation (optional)
        if (position.zIndex !== undefined && position.zIndex !== null) {
            if (typeof position.zIndex !== 'number') {
                errors.push('Position zIndex must be a number');
            }
        }

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    /**
     * Validate session data
     * @param {Object} session - Session object to validate
     * @returns {Object} Validation result { isValid, errors }
     */
    static validateSession(session) {
        const errors = [];

        // Required fields
        if (!session.id) {
            errors.push('Session ID is required');
        }

        if (!session.version) {
            errors.push('Session version is required');
        } else if (!this.isValidVersion(session.version)) {
            errors.push('Session version must follow semver format (e.g., "1.0.0")');
        }

        // Parameters validation
        if (!Array.isArray(session.parameters)) {
            errors.push('Session parameters must be an array');
        } else {
            if (session.parameters.length > 100) {
                errors.push('Session cannot have more than 100 parameters');
            }

            // Validate each parameter
            session.parameters.forEach((param, index) => {
                const paramValidation = this.validateParameter(param);
                if (!paramValidation.isValid) {
                    errors.push(`Parameter ${index + 1}: ${paramValidation.errors.join(', ')}`);
                }
            });
        }

        // Categories validation
        if (!Array.isArray(session.categories)) {
            errors.push('Session categories must be an array');
        } else {
            const categoryValidation = this.validateCategories(session.categories);
            if (!categoryValidation.isValid) {
                errors.push(...categoryValidation.errors);
            }
        }

        // Settings validation
        if (session.settings) {
            const settingsValidation = this.validateSettings(session.settings);
            if (!settingsValidation.isValid) {
                errors.push(...settingsValidation.errors);
            }
        }

        // Metadata validation
        if (session.metadata) {
            const metadataValidation = this.validateMetadata(session.metadata);
            if (!metadataValidation.isValid) {
                errors.push(...metadataValidation.errors);
            }
        }

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    /**
     * Validate categories array
     * @param {Array} categories - Categories to validate
     * @returns {Object} Validation result { isValid, errors }
     */
    static validateCategories(categories) {
        const errors = [];

        if (categories.length !== 2) {
            errors.push('Session must have exactly 2 categories');
        }

        const requiredIds = ['strengths', 'weaknesses'];
        const foundIds = categories.map(cat => cat.id);

        requiredIds.forEach(id => {
            if (!foundIds.includes(id)) {
                errors.push(`Missing required category: ${id}`);
            }
        });

        categories.forEach((category, index) => {
            if (!category.id || !category.label) {
                errors.push(`Category ${index + 1} must have id and label`);
            }

            if (!Array.isArray(category.parameters)) {
                errors.push(`Category ${index + 1} parameters must be an array`);
            }

            if (!category.dropZone || typeof category.dropZone !== 'object') {
                errors.push(`Category ${index + 1} must have dropZone configuration`);
            }

            if (!category.stats || typeof category.stats !== 'object') {
                errors.push(`Category ${index + 1} must have stats object`);
            }
        });

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    /**
     * Validate settings object
     * @param {Object} settings - Settings to validate
     * @returns {Object} Validation result { isValid, errors }
     */
    static validateSettings(settings) {
        const errors = [];

        // Theme validation
        if (settings.theme && !['light', 'dark', 'auto'].includes(settings.theme)) {
            errors.push('Theme must be "light", "dark", or "auto"');
        }

        // Boolean settings validation
        const booleanSettings = ['animationsEnabled', 'soundEnabled', 'accessibilityMode', 'autoSave'];
        booleanSettings.forEach(setting => {
            if (settings[setting] !== undefined && typeof settings[setting] !== 'boolean') {
                errors.push(`${setting} must be a boolean value`);
            }
        });

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    /**
     * Validate metadata object
     * @param {Object} metadata - Metadata to validate
     * @returns {Object} Validation result { isValid, errors }
     */
    static validateMetadata(metadata) {
        const errors = [];

        // Timestamp validations
        const timestampFields = ['createdAt', 'lastModified', 'lastBackup'];
        timestampFields.forEach(field => {
            if (metadata[field] !== undefined && metadata[field] !== null) {
                if (!this.isValidTimestamp(metadata[field])) {
                    errors.push(`${field} must be a valid timestamp`);
                }
            }
        });

        // Numeric validations
        if (metadata.totalActions !== undefined && (!Number.isInteger(metadata.totalActions) || metadata.totalActions < 0)) {
            errors.push('totalActions must be a non-negative integer');
        }

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    /**
     * Check if string is a valid data URL
     * @param {string} dataURL - Data URL to validate
     * @returns {boolean} True if valid data URL
     */
    static isValidDataURL(dataURL) {
        if (typeof dataURL !== 'string') {
            return false;
        }

        // Basic data URL format check
        const dataURLPattern = /^data:([a-zA-Z0-9][a-zA-Z0-9\/+]*);base64,([a-zA-Z0-9+/]+=*)$/;
        return dataURLPattern.test(dataURL);
    }

    /**
     * Check if value is a valid timestamp
     * @param {*} timestamp - Timestamp to validate
     * @returns {boolean} True if valid timestamp
     */
    static isValidTimestamp(timestamp) {
        return typeof timestamp === 'number' &&
               timestamp > 0 &&
               timestamp <= Date.now() + 86400000; // Allow future dates within 24 hours
    }

    /**
     * Check if string is a valid semantic version
     * @param {string} version - Version string to validate
     * @returns {boolean} True if valid semver
     */
    static isValidVersion(version) {
        if (typeof version !== 'string') {
            return false;
        }

        const semverPattern = /^\d+\.\d+\.\d+$/;
        return semverPattern.test(version);
    }

    /**
     * Validate file size
     * @param {number} sizeInBytes - File size in bytes
     * @param {number} maxSizeInBytes - Maximum allowed size
     * @returns {Object} Validation result { isValid, errors }
     */
    static validateFileSize(sizeInBytes, maxSizeInBytes = 5 * 1024 * 1024) { // 5MB default
        const errors = [];

        if (typeof sizeInBytes !== 'number' || sizeInBytes < 0) {
            errors.push('File size must be a non-negative number');
        } else if (sizeInBytes > maxSizeInBytes) {
            const maxSizeMB = (maxSizeInBytes / (1024 * 1024)).toFixed(1);
            errors.push(`File size cannot exceed ${maxSizeMB}MB`);
        }

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    /**
     * Validate MIME type for images
     * @param {string} mimeType - MIME type to validate
     * @returns {Object} Validation result { isValid, errors }
     */
    static validateImageMimeType(mimeType) {
        const errors = [];
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

        if (typeof mimeType !== 'string') {
            errors.push('MIME type must be a string');
        } else if (!allowedTypes.includes(mimeType.toLowerCase())) {
            errors.push(`MIME type must be one of: ${allowedTypes.join(', ')}`);
        }

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    /**
     * Get validation error messages in user-friendly format
     * @param {Array} errors - Array of error messages
     * @returns {string} Formatted error message
     */
    static formatErrors(errors) {
        if (!Array.isArray(errors) || errors.length === 0) {
            return '';
        }

        if (errors.length === 1) {
            return errors[0];
        }

        return `Multiple validation errors:\n• ${errors.join('\n• ')}`;
    }

    /**
     * Quick validation for common use cases
     * @param {string} type - Type of validation ('parameter', 'session', 'position')
     * @param {*} data - Data to validate
     * @returns {boolean} True if valid
     */
    static isValid(type, data) {
        switch (type) {
            case 'parameter':
                return this.validateParameter(data).isValid;
            case 'session':
                return this.validateSession(data).isValid;
            case 'position':
                return this.validatePosition(data).isValid;
            default:
                return false;
        }
    }
}

export default ValidationService;