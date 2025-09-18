import { ValidationService } from '../services/ValidationService.js';

export class Category {
    constructor(id, name, description = '', color = '#007AFF', position = { x: 0, y: 0 }) {
        const validation = ValidationService.validateCategory({ id, name, description, color, position });
        if (!validation.isValid) {
            throw new Error(`Invalid category data: ${validation.errors.join(', ')}`);
        }

        this.id = id;
        this.name = name;
        this.description = description;
        this.color = color;
        this.position = position;
        this.parameters = [];
        this.dropZoneConfig = {
            width: 300,
            height: 200,
            borderRadius: 12,
            borderWidth: 2,
            borderStyle: 'dashed',
            borderColor: this.color,
            backgroundColor: `${this.color}10`,
            highlightColor: `${this.color}30`,
            acceptedTypes: ['parameter'],
            maxParameters: null
        };
        this.isActive = true;
        this.createdAt = new Date().toISOString();
        this.updatedAt = new Date().toISOString();
    }

    static createDefault(type = 'strengths') {
        const defaults = {
            strengths: {
                id: 'strengths',
                name: 'Strengths',
                description: 'Positive aspects and advantages',
                color: '#34C759',
                position: { x: 100, y: 100 }
            },
            weaknesses: {
                id: 'weaknesses',
                name: 'Weaknesses',
                description: 'Areas for improvement and challenges',
                color: '#FF3B30',
                position: { x: 500, y: 100 }
            },
            uncategorized: {
                id: 'uncategorized',
                name: 'Uncategorized',
                description: 'Parameters awaiting categorization',
                color: '#8E8E93',
                position: { x: 300, y: 300 }
            }
        };

        const config = defaults[type] || defaults.uncategorized;
        return new Category(config.id, config.name, config.description, config.color, config.position);
    }

    addParameter(parameter) {
        if (!parameter || typeof parameter.id === 'undefined') {
            throw new Error('Invalid parameter object');
        }

        if (this.parameters.find(p => p.id === parameter.id)) {
            throw new Error(`Parameter ${parameter.id} already exists in category ${this.name}`);
        }

        if (this.dropZoneConfig.maxParameters &&
            this.parameters.length >= this.dropZoneConfig.maxParameters) {
            throw new Error(`Category ${this.name} has reached maximum capacity`);
        }

        this.parameters.push(parameter);
        this.updatedAt = new Date().toISOString();
        return this;
    }

    removeParameter(parameterId) {
        const initialLength = this.parameters.length;
        this.parameters = this.parameters.filter(p => p.id !== parameterId);

        if (this.parameters.length === initialLength) {
            throw new Error(`Parameter ${parameterId} not found in category ${this.name}`);
        }

        this.updatedAt = new Date().toISOString();
        return this;
    }

    hasParameter(parameterId) {
        return this.parameters.some(p => p.id === parameterId);
    }

    getParameterCount() {
        return this.parameters.length;
    }

    updatePosition(x, y) {
        const validation = ValidationService.validatePosition({ x, y });
        if (!validation.isValid) {
            throw new Error(`Invalid position: ${validation.errors.join(', ')}`);
        }

        this.position = { x, y };
        this.updatedAt = new Date().toISOString();
        return this;
    }

    updateDropZoneConfig(config) {
        const allowedKeys = ['width', 'height', 'borderRadius', 'borderWidth', 'borderStyle',
                           'borderColor', 'backgroundColor', 'highlightColor', 'maxParameters'];

        const validConfig = {};
        for (const [key, value] of Object.entries(config)) {
            if (allowedKeys.includes(key)) {
                validConfig[key] = value;
            }
        }

        this.dropZoneConfig = { ...this.dropZoneConfig, ...validConfig };
        this.updatedAt = new Date().toISOString();
        return this;
    }

    setActive(isActive) {
        this.isActive = Boolean(isActive);
        this.updatedAt = new Date().toISOString();
        return this;
    }

    getDropZoneStyle() {
        const config = this.dropZoneConfig;
        return {
            width: `${config.width}px`,
            height: `${config.height}px`,
            borderRadius: `${config.borderRadius}px`,
            border: `${config.borderWidth}px ${config.borderStyle} ${config.borderColor}`,
            backgroundColor: config.backgroundColor,
            position: 'absolute',
            left: `${this.position.x}px`,
            top: `${this.position.y}px`,
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            boxSizing: 'border-box'
        };
    }

    getHighlightStyle() {
        return {
            ...this.getDropZoneStyle(),
            backgroundColor: this.dropZoneConfig.highlightColor,
            borderColor: this.color,
            transform: 'scale(1.02)',
            boxShadow: `0 8px 25px ${this.color}40`
        };
    }

    toJSON() {
        return {
            id: this.id,
            name: this.name,
            description: this.description,
            color: this.color,
            position: this.position,
            parameters: this.parameters.map(p => p.toJSON ? p.toJSON() : p),
            dropZoneConfig: this.dropZoneConfig,
            isActive: this.isActive,
            createdAt: this.createdAt,
            updatedAt: this.updatedAt
        };
    }

    static fromJSON(data) {
        const category = new Category(
            data.id,
            data.name,
            data.description,
            data.color,
            data.position
        );

        category.dropZoneConfig = { ...category.dropZoneConfig, ...data.dropZoneConfig };
        category.isActive = data.isActive !== undefined ? data.isActive : true;
        category.createdAt = data.createdAt || category.createdAt;
        category.updatedAt = data.updatedAt || category.updatedAt;

        if (data.parameters && Array.isArray(data.parameters)) {
            category.parameters = data.parameters;
        }

        return category;
    }
}