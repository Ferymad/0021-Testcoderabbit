/**
 * Parameter Entity Model
 * Represents a parameter (text or image) with validation rules
 * Based on parameter-operations.json contract
 */

import { ValidationService } from '../services/ValidationService.js';

export class Parameter {
    /**
     * Create a new Parameter instance
     * @param {Object} data - Parameter data
     * @param {string} data.type - Parameter type ('text' or 'image')
     * @param {string} data.content - Parameter content
     * @param {string} [data.altText] - Alt text for images (required for images)
     * @param {Object} [data.position] - Position coordinates
     * @param {string} [data.category] - Category assignment ('strengths', 'weaknesses', or null)
     * @param {Object} [data.metadata] - Additional metadata
     */
    constructor(data = {}) {
        // Generate unique ID if not provided
        this.id = data.id || this.generateId();

        // Required fields
        this.type = data.type;
        this.content = data.content;
        this.category = data.category || null;

        // Optional fields
        this.altText = data.altText || null;
        this.position = this.initializePosition(data.position);
        this.metadata = this.initializeMetadata(data.metadata);

        // Timestamps
        this.createdAt = data.createdAt || Date.now();
        this.updatedAt = data.updatedAt || Date.now();

        // Validate the parameter
        this.validate();
    }

    /**
     * Generate a unique ID for the parameter
     * @returns {string} UUID-like string
     */
    generateId() {
        return 'param_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * Initialize position with defaults
     * @param {Object} position - Position data
     * @returns {Object} Position object with x, y, zIndex
     */
    initializePosition(position = {}) {
        return {
            x: position.x || 0,
            y: position.y || 0,
            zIndex: position.zIndex || 1
        };
    }

    /**
     * Initialize metadata with defaults
     * @param {Object} metadata - Metadata object
     * @returns {Object} Metadata object
     */
    initializeMetadata(metadata = {}) {
        return {
            isExample: metadata.isExample || false,
            originalFileName: metadata.originalFileName || null,
            fileSize: metadata.fileSize || null,
            mimeType: metadata.mimeType || null,
            ...metadata
        };
    }

    /**
     * Validate parameter data according to contract specifications
     * @throws {Error} If validation fails
     */
    validate() {
        const validation = ValidationService.validateParameter(this);
        if (!validation.isValid) {
            throw new Error(`Parameter validation failed: ${validation.errors.join(', ')}`);
        }
    }

    /**
     * Update parameter content
     * @param {string} newContent - New content value
     * @param {string} [newAltText] - New alt text (for images)
     */
    updateContent(newContent, newAltText = null) {
        // Validate new content
        const validation = ValidationService.validateParameterContent(this.type, newContent, newAltText);
        if (!validation.isValid) {
            throw new Error(`Content validation failed: ${validation.errors.join(', ')}`);
        }

        this.content = newContent;
        if (newAltText !== null) {
            this.altText = newAltText;
        }
        this.updatedAt = Date.now();
    }

    /**
     * Update parameter position
     * @param {Object} newPosition - New position coordinates
     * @param {number} newPosition.x - X coordinate
     * @param {number} newPosition.y - Y coordinate
     * @param {number} [newPosition.zIndex] - Z-index for layering
     */
    updatePosition(newPosition) {
        // Validate position
        const validation = ValidationService.validatePosition(newPosition);
        if (!validation.isValid) {
            throw new Error(`Position validation failed: ${validation.errors.join(', ')}`);
        }

        this.position = {
            x: newPosition.x,
            y: newPosition.y,
            zIndex: newPosition.zIndex !== undefined ? newPosition.zIndex : this.position.zIndex
        };
        this.updatedAt = Date.now();
    }

    /**
     * Set parameter category
     * @param {string|null} categoryId - Category ID ('strengths', 'weaknesses', or null)
     */
    setCategory(categoryId) {
        // Validate category
        if (categoryId !== null && !['strengths', 'weaknesses'].includes(categoryId)) {
            throw new Error(`Invalid category: ${categoryId}`);
        }

        this.category = categoryId;
        this.updatedAt = Date.now();
    }

    /**
     * Update metadata
     * @param {Object} newMetadata - Metadata to update
     */
    updateMetadata(newMetadata) {
        this.metadata = { ...this.metadata, ...newMetadata };
        this.updatedAt = Date.now();
    }

    /**
     * Get parameter display name for UI
     * @returns {string} Display name
     */
    getDisplayName() {
        if (this.type === 'text') {
            return this.content.length > 30
                ? this.content.substring(0, 30) + '...'
                : this.content;
        } else if (this.type === 'image') {
            return this.altText || this.metadata.originalFileName || 'Image Parameter';
        }
        return 'Unknown Parameter';
    }

    /**
     * Get parameter size estimation for storage
     * @returns {number} Size in bytes
     */
    getSize() {
        let size = 0;

        // Content size (rough estimation)
        size += this.content.length * 2; // Unicode characters

        // Alt text size
        if (this.altText) {
            size += this.altText.length * 2;
        }

        // Metadata size
        size += JSON.stringify(this.metadata).length;

        // Base object overhead
        size += 200;

        return size;
    }

    /**
     * Check if parameter is an image
     * @returns {boolean} True if parameter is an image
     */
    isImage() {
        return this.type === 'image';
    }

    /**
     * Check if parameter is text
     * @returns {boolean} True if parameter is text
     */
    isText() {
        return this.type === 'text';
    }

    /**
     * Check if parameter is categorized
     * @returns {boolean} True if parameter has a category
     */
    isCategorized() {
        return this.category !== null;
    }

    /**
     * Check if parameter is in specific category
     * @param {string} categoryId - Category to check
     * @returns {boolean} True if parameter is in specified category
     */
    isInCategory(categoryId) {
        return this.category === categoryId;
    }

    /**
     * Get parameter for serialization (export/storage)
     * @returns {Object} Serializable parameter object
     */
    toJSON() {
        return {
            id: this.id,
            type: this.type,
            content: this.content,
            altText: this.altText,
            category: this.category,
            position: this.position,
            metadata: this.metadata,
            createdAt: this.createdAt,
            updatedAt: this.updatedAt
        };
    }

    /**
     * Create parameter from JSON data
     * @param {Object} json - JSON data
     * @returns {Parameter} Parameter instance
     */
    static fromJSON(json) {
        return new Parameter(json);
    }

    /**
     * Create text parameter
     * @param {string} content - Text content
     * @param {Object} options - Additional options
     * @returns {Parameter} New text parameter
     */
    static createText(content, options = {}) {
        return new Parameter({
            type: 'text',
            content: content,
            ...options
        });
    }

    /**
     * Create image parameter
     * @param {string} content - Image data URL
     * @param {string} altText - Alt text for accessibility
     * @param {Object} options - Additional options
     * @returns {Parameter} New image parameter
     */
    static createImage(content, altText, options = {}) {
        return new Parameter({
            type: 'image',
            content: content,
            altText: altText,
            ...options
        });
    }

    /**
     * Create example parameters for demo purposes
     * @returns {Array<Parameter>} Array of example parameters
     */
    static createExamples() {
        return [
            Parameter.createText('Strong communication skills', {
                metadata: { isExample: true },
                position: { x: 50, y: 50 }
            }),
            Parameter.createText('Team collaboration', {
                metadata: { isExample: true },
                position: { x: 150, y: 50 }
            }),
            Parameter.createText('Time management', {
                metadata: { isExample: true },
                position: { x: 250, y: 50 }
            }),
            Parameter.createText('Public speaking anxiety', {
                metadata: { isExample: true },
                position: { x: 50, y: 150 }
            }),
            Parameter.createText('Perfectionism', {
                metadata: { isExample: true },
                position: { x: 150, y: 150 }
            })
        ];
    }

    /**
     * Clone parameter with new ID
     * @returns {Parameter} Cloned parameter
     */
    clone() {
        const clonedData = this.toJSON();
        delete clonedData.id; // Remove ID to generate new one
        clonedData.createdAt = Date.now();
        clonedData.updatedAt = Date.now();
        return new Parameter(clonedData);
    }

    /**
     * Compare with another parameter for equality
     * @param {Parameter} other - Other parameter to compare
     * @returns {boolean} True if parameters are equal
     */
    equals(other) {
        if (!(other instanceof Parameter)) {
            return false;
        }

        return this.id === other.id &&
               this.type === other.type &&
               this.content === other.content &&
               this.altText === other.altText &&
               this.category === other.category;
    }

    /**
     * Get human-readable string representation
     * @returns {string} String representation
     */
    toString() {
        return `Parameter(${this.type}): ${this.getDisplayName()}`;
    }
}

// Export for use in other modules
export default Parameter;