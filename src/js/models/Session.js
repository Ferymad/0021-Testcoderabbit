import { ValidationService } from '../services/ValidationService.js';

export class Session {
    constructor(id = null, name = 'New Session', description = '') {
        this.id = id || this.generateId();
        this.name = name;
        this.description = description;
        this.parameters = [];
        this.categories = [];
        this.actions = [];
        this.settings = this.getDefaultSettings();
        this.metadata = {
            version: '1.0.0',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            lastAccessedAt: new Date().toISOString(),
            parameterCount: 0,
            categoryCount: 0,
            actionCount: 0,
            autoSaveEnabled: true,
            autoSaveInterval: 30000
        };
        this.isActive = true;
        this.isDirty = false;
    }

    generateId() {
        return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    getDefaultSettings() {
        return {
            theme: 'light',
            animations: {
                enabled: true,
                duration: 300,
                easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
                reduceMotion: false
            },
            dragDrop: {
                enabled: true,
                visualFeedback: true,
                snapToGrid: false,
                gridSize: 20,
                autoSort: false
            },
            accessibility: {
                highContrast: false,
                screenReaderEnabled: false,
                keyboardNavigation: true,
                focusVisible: true
            },
            storage: {
                autoSave: true,
                saveInterval: 30000,
                maxStorageSize: 5 * 1024 * 1024,
                compressionEnabled: true
            },
            export: {
                includeMetadata: true,
                includeImages: false,
                format: 'json',
                compression: false
            },
            ui: {
                showGrid: false,
                showTooltips: true,
                compactMode: false,
                sidebarCollapsed: false
            }
        };
    }

    static createDefault() {
        const session = new Session();
        session.name = 'Parameter Categorization Session';
        session.description = 'Categorize parameters into strengths and weaknesses';

        const strengthsCategory = {
            id: 'strengths',
            name: 'Strengths',
            description: 'Positive aspects and advantages',
            color: '#34C759',
            position: { x: 100, y: 100 }
        };

        const weaknessesCategory = {
            id: 'weaknesses',
            name: 'Weaknesses',
            description: 'Areas for improvement and challenges',
            color: '#FF3B30',
            position: { x: 500, y: 100 }
        };

        session.categories = [strengthsCategory, weaknessesCategory];
        session.metadata.categoryCount = 2;
        session.markDirty();

        return session;
    }

    addParameter(parameter) {
        const validation = ValidationService.validateParameter(parameter);
        if (!validation.isValid) {
            throw new Error(`Invalid parameter: ${validation.errors.join(', ')}`);
        }

        if (this.parameters.find(p => p.id === parameter.id)) {
            throw new Error(`Parameter ${parameter.id} already exists in session`);
        }

        this.parameters.push(parameter);
        this.metadata.parameterCount = this.parameters.length;
        this.markDirty();
        this.updateTimestamp();

        return this;
    }

    removeParameter(parameterId) {
        const initialLength = this.parameters.length;
        this.parameters = this.parameters.filter(p => p.id !== parameterId);

        if (this.parameters.length === initialLength) {
            throw new Error(`Parameter ${parameterId} not found in session`);
        }

        this.categories.forEach(category => {
            if (category.parameters) {
                category.parameters = category.parameters.filter(p => p.id !== parameterId);
            }
        });

        this.metadata.parameterCount = this.parameters.length;
        this.markDirty();
        this.updateTimestamp();

        return this;
    }

    addCategory(category) {
        const validation = ValidationService.validateCategory(category);
        if (!validation.isValid) {
            throw new Error(`Invalid category: ${validation.errors.join(', ')}`);
        }

        if (this.categories.find(c => c.id === category.id)) {
            throw new Error(`Category ${category.id} already exists in session`);
        }

        this.categories.push(category);
        this.metadata.categoryCount = this.categories.length;
        this.markDirty();
        this.updateTimestamp();

        return this;
    }

    removeCategory(categoryId) {
        const initialLength = this.categories.length;
        this.categories = this.categories.filter(c => c.id !== categoryId);

        if (this.categories.length === initialLength) {
            throw new Error(`Category ${categoryId} not found in session`);
        }

        this.metadata.categoryCount = this.categories.length;
        this.markDirty();
        this.updateTimestamp();

        return this;
    }

    addAction(action) {
        if (!action || !action.type) {
            throw new Error('Invalid action object');
        }

        this.actions.push({
            ...action,
            timestamp: new Date().toISOString(),
            sessionId: this.id
        });

        this.metadata.actionCount = this.actions.length;
        this.updateTimestamp();

        return this;
    }

    updateSettings(newSettings) {
        const mergedSettings = this.deepMerge(this.settings, newSettings);
        const validation = this.validateSettings(mergedSettings);

        if (!validation.isValid) {
            throw new Error(`Invalid settings: ${validation.errors.join(', ')}`);
        }

        this.settings = mergedSettings;
        this.markDirty();
        this.updateTimestamp();

        return this;
    }

    validateSettings(settings) {
        const errors = [];

        if (settings.animations && typeof settings.animations.duration !== 'number') {
            errors.push('Animation duration must be a number');
        }

        if (settings.storage && typeof settings.storage.saveInterval !== 'number') {
            errors.push('Save interval must be a number');
        }

        if (settings.dragDrop && typeof settings.dragDrop.gridSize !== 'number') {
            errors.push('Grid size must be a number');
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    deepMerge(target, source) {
        const result = { ...target };

        for (const key in source) {
            if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
                result[key] = this.deepMerge(target[key] || {}, source[key]);
            } else {
                result[key] = source[key];
            }
        }

        return result;
    }

    markDirty() {
        this.isDirty = true;
        this.metadata.autoSaveEnabled = this.settings.storage.autoSave;
    }

    markClean() {
        this.isDirty = false;
    }

    updateTimestamp() {
        this.metadata.updatedAt = new Date().toISOString();
        this.metadata.lastAccessedAt = new Date().toISOString();
    }

    getStats() {
        const uncategorizedParams = this.parameters.filter(p => !p.categoryId).length;
        const categorizedParams = this.parameters.length - uncategorizedParams;

        return {
            totalParameters: this.parameters.length,
            categorizedParameters: categorizedParams,
            uncategorizedParameters: uncategorizedParams,
            totalCategories: this.categories.length,
            totalActions: this.actions.length,
            categorizationProgress: this.parameters.length > 0
                ? Math.round((categorizedParams / this.parameters.length) * 100)
                : 0,
            lastUpdated: this.metadata.updatedAt,
            sessionAge: Date.now() - new Date(this.metadata.createdAt).getTime()
        };
    }

    export(format = 'json', options = {}) {
        const exportData = {
            session: this.toJSON(),
            format,
            exportedAt: new Date().toISOString(),
            options
        };

        if (!options.includeMetadata) {
            delete exportData.session.metadata;
        }

        if (!options.includeActions) {
            delete exportData.session.actions;
        }

        return exportData;
    }

    clone(newName = null) {
        const cloneData = this.toJSON();
        const clone = Session.fromJSON(cloneData);

        clone.id = clone.generateId();
        clone.name = newName || `${this.name} (Copy)`;
        clone.metadata.createdAt = new Date().toISOString();
        clone.metadata.updatedAt = new Date().toISOString();
        clone.actions = [];
        clone.metadata.actionCount = 0;
        clone.markDirty();

        return clone;
    }

    reset() {
        this.parameters = [];
        this.actions = [];
        this.metadata.parameterCount = 0;
        this.metadata.actionCount = 0;
        this.metadata.updatedAt = new Date().toISOString();
        this.markDirty();

        return this;
    }

    toJSON() {
        return {
            id: this.id,
            name: this.name,
            description: this.description,
            parameters: this.parameters.map(p => p.toJSON ? p.toJSON() : p),
            categories: this.categories.map(c => c.toJSON ? c.toJSON() : c),
            actions: this.actions,
            settings: this.settings,
            metadata: this.metadata,
            isActive: this.isActive,
            isDirty: this.isDirty
        };
    }

    static fromJSON(data) {
        const session = new Session(data.id, data.name, data.description);

        session.parameters = data.parameters || [];
        session.categories = data.categories || [];
        session.actions = data.actions || [];
        session.settings = { ...session.getDefaultSettings(), ...data.settings };
        session.metadata = { ...session.metadata, ...data.metadata };
        session.isActive = data.isActive !== undefined ? data.isActive : true;
        session.isDirty = data.isDirty || false;

        return session;
    }
}