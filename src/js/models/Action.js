import { ValidationService } from '../services/ValidationService.js';

export class Action {
    constructor(type, payload = {}, metadata = {}) {
        this.id = this.generateId();
        this.type = type;
        this.payload = payload;
        this.metadata = {
            timestamp: new Date().toISOString(),
            userId: 'user',
            sessionId: null,
            ...metadata
        };
        this.isReversible = this.getReversibilityStatus(type);
        this.status = 'pending';
        this.executionTime = null;
        this.error = null;
    }

    generateId() {
        return `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    static get TYPES() {
        return {
            PARAMETER_CREATE: 'parameter:create',
            PARAMETER_UPDATE: 'parameter:update',
            PARAMETER_DELETE: 'parameter:delete',
            PARAMETER_CATEGORIZE: 'parameter:categorize',
            PARAMETER_MOVE: 'parameter:move',
            CATEGORY_CREATE: 'category:create',
            CATEGORY_UPDATE: 'category:update',
            CATEGORY_DELETE: 'category:delete',
            CATEGORY_MOVE: 'category:move',
            SESSION_SAVE: 'session:save',
            SESSION_LOAD: 'session:load',
            SESSION_RESET: 'session:reset',
            SESSION_EXPORT: 'session:export',
            SESSION_IMPORT: 'session:import',
            BULK_CATEGORIZE: 'bulk:categorize',
            BULK_DELETE: 'bulk:delete',
            UNDO: 'undo',
            REDO: 'redo'
        };
    }

    getReversibilityStatus(type) {
        const irreversibleActions = [
            Action.TYPES.SESSION_SAVE,
            Action.TYPES.SESSION_EXPORT,
            Action.TYPES.UNDO,
            Action.TYPES.REDO
        ];

        return !irreversibleActions.includes(type);
    }

    static createParameterAction(operation, parameter, previousState = null, categoryId = null) {
        let type, payload;

        switch (operation) {
            case 'create':
                type = Action.TYPES.PARAMETER_CREATE;
                payload = {
                    parameter: parameter,
                    categoryId: categoryId
                };
                break;

            case 'update':
                type = Action.TYPES.PARAMETER_UPDATE;
                payload = {
                    parameterId: parameter.id,
                    newState: parameter,
                    previousState: previousState
                };
                break;

            case 'delete':
                type = Action.TYPES.PARAMETER_DELETE;
                payload = {
                    parameter: parameter,
                    categoryId: categoryId
                };
                break;

            case 'categorize':
                type = Action.TYPES.PARAMETER_CATEGORIZE;
                payload = {
                    parameterId: parameter.id,
                    newCategoryId: categoryId,
                    previousCategoryId: previousState?.categoryId || null,
                    position: parameter.position || null
                };
                break;

            case 'move':
                type = Action.TYPES.PARAMETER_MOVE;
                payload = {
                    parameterId: parameter.id,
                    newPosition: parameter.position,
                    previousPosition: previousState?.position || null
                };
                break;

            default:
                throw new Error(`Unknown parameter operation: ${operation}`);
        }

        return new Action(type, payload);
    }

    static createCategoryAction(operation, category, previousState = null) {
        let type, payload;

        switch (operation) {
            case 'create':
                type = Action.TYPES.CATEGORY_CREATE;
                payload = { category: category };
                break;

            case 'update':
                type = Action.TYPES.CATEGORY_UPDATE;
                payload = {
                    categoryId: category.id,
                    newState: category,
                    previousState: previousState
                };
                break;

            case 'delete':
                type = Action.TYPES.CATEGORY_DELETE;
                payload = {
                    category: category,
                    affectedParameters: previousState?.parameters || []
                };
                break;

            case 'move':
                type = Action.TYPES.CATEGORY_MOVE;
                payload = {
                    categoryId: category.id,
                    newPosition: category.position,
                    previousPosition: previousState?.position || null
                };
                break;

            default:
                throw new Error(`Unknown category operation: ${operation}`);
        }

        return new Action(type, payload);
    }

    static createSessionAction(operation, sessionData = {}, options = {}) {
        let type, payload;

        switch (operation) {
            case 'save':
                type = Action.TYPES.SESSION_SAVE;
                payload = {
                    sessionId: sessionData.id,
                    timestamp: new Date().toISOString(),
                    autoSave: options.autoSave || false
                };
                break;

            case 'load':
                type = Action.TYPES.SESSION_LOAD;
                payload = {
                    sessionId: sessionData.id,
                    previousSessionId: options.previousSessionId || null
                };
                break;

            case 'reset':
                type = Action.TYPES.SESSION_RESET;
                payload = {
                    sessionId: sessionData.id,
                    previousState: options.previousState || null
                };
                break;

            case 'export':
                type = Action.TYPES.SESSION_EXPORT;
                payload = {
                    sessionId: sessionData.id,
                    format: options.format || 'json',
                    filename: options.filename || null
                };
                break;

            case 'import':
                type = Action.TYPES.SESSION_IMPORT;
                payload = {
                    filename: options.filename,
                    format: options.format || 'json',
                    mergeStrategy: options.mergeStrategy || 'replace'
                };
                break;

            default:
                throw new Error(`Unknown session operation: ${operation}`);
        }

        return new Action(type, payload);
    }

    static createBulkAction(operation, items = [], options = {}) {
        let type, payload;

        switch (operation) {
            case 'categorize':
                type = Action.TYPES.BULK_CATEGORIZE;
                payload = {
                    parameterIds: items.map(item => item.id),
                    categoryId: options.categoryId,
                    previousStates: items.map(item => ({
                        id: item.id,
                        categoryId: item.categoryId || null
                    }))
                };
                break;

            case 'delete':
                type = Action.TYPES.BULK_DELETE;
                payload = {
                    items: items,
                    itemType: options.itemType || 'parameter'
                };
                break;

            default:
                throw new Error(`Unknown bulk operation: ${operation}`);
        }

        return new Action(type, payload);
    }

    execute() {
        const startTime = performance.now();

        try {
            this.status = 'executing';
            this.error = null;

            this.status = 'completed';
            this.executionTime = performance.now() - startTime;

            return { success: true, action: this };
        } catch (error) {
            this.status = 'failed';
            this.error = error.message;
            this.executionTime = performance.now() - startTime;

            return { success: false, error: error.message, action: this };
        }
    }

    createInverse() {
        if (!this.isReversible) {
            throw new Error(`Action ${this.type} is not reversible`);
        }

        let inverseType, inversePayload;

        switch (this.type) {
            case Action.TYPES.PARAMETER_CREATE:
                inverseType = Action.TYPES.PARAMETER_DELETE;
                inversePayload = {
                    parameter: this.payload.parameter,
                    categoryId: this.payload.categoryId
                };
                break;

            case Action.TYPES.PARAMETER_DELETE:
                inverseType = Action.TYPES.PARAMETER_CREATE;
                inversePayload = {
                    parameter: this.payload.parameter,
                    categoryId: this.payload.categoryId
                };
                break;

            case Action.TYPES.PARAMETER_UPDATE:
                inverseType = Action.TYPES.PARAMETER_UPDATE;
                inversePayload = {
                    parameterId: this.payload.parameterId,
                    newState: this.payload.previousState,
                    previousState: this.payload.newState
                };
                break;

            case Action.TYPES.PARAMETER_CATEGORIZE:
                inverseType = Action.TYPES.PARAMETER_CATEGORIZE;
                inversePayload = {
                    parameterId: this.payload.parameterId,
                    newCategoryId: this.payload.previousCategoryId,
                    previousCategoryId: this.payload.newCategoryId,
                    position: this.payload.position
                };
                break;

            case Action.TYPES.PARAMETER_MOVE:
                inverseType = Action.TYPES.PARAMETER_MOVE;
                inversePayload = {
                    parameterId: this.payload.parameterId,
                    newPosition: this.payload.previousPosition,
                    previousPosition: this.payload.newPosition
                };
                break;

            case Action.TYPES.CATEGORY_CREATE:
                inverseType = Action.TYPES.CATEGORY_DELETE;
                inversePayload = {
                    category: this.payload.category,
                    affectedParameters: []
                };
                break;

            case Action.TYPES.CATEGORY_DELETE:
                inverseType = Action.TYPES.CATEGORY_CREATE;
                inversePayload = {
                    category: this.payload.category
                };
                break;

            case Action.TYPES.BULK_CATEGORIZE:
                inverseType = Action.TYPES.BULK_CATEGORIZE;
                inversePayload = {
                    parameterIds: this.payload.parameterIds,
                    categoryId: null,
                    previousStates: this.payload.parameterIds.map((id, index) => ({
                        id: id,
                        categoryId: this.payload.previousStates[index].categoryId
                    }))
                };
                break;

            default:
                throw new Error(`Cannot create inverse for action type: ${this.type}`);
        }

        const inverseAction = new Action(inverseType, inversePayload, {
            ...this.metadata,
            originalActionId: this.id,
            isInverse: true
        });

        return inverseAction;
    }

    getDescription() {
        switch (this.type) {
            case Action.TYPES.PARAMETER_CREATE:
                return `Created parameter "${this.payload.parameter.text || this.payload.parameter.name}"`;

            case Action.TYPES.PARAMETER_DELETE:
                return `Deleted parameter "${this.payload.parameter.text || this.payload.parameter.name}"`;

            case Action.TYPES.PARAMETER_UPDATE:
                return `Updated parameter`;

            case Action.TYPES.PARAMETER_CATEGORIZE:
                return `Categorized parameter`;

            case Action.TYPES.PARAMETER_MOVE:
                return `Moved parameter`;

            case Action.TYPES.CATEGORY_CREATE:
                return `Created category "${this.payload.category.name}"`;

            case Action.TYPES.CATEGORY_DELETE:
                return `Deleted category "${this.payload.category.name}"`;

            case Action.TYPES.BULK_CATEGORIZE:
                return `Bulk categorized ${this.payload.parameterIds.length} parameters`;

            case Action.TYPES.SESSION_SAVE:
                return 'Saved session';

            case Action.TYPES.SESSION_LOAD:
                return 'Loaded session';

            default:
                return `Performed ${this.type}`;
        }
    }

    toJSON() {
        return {
            id: this.id,
            type: this.type,
            payload: this.payload,
            metadata: this.metadata,
            isReversible: this.isReversible,
            status: this.status,
            executionTime: this.executionTime,
            error: this.error
        };
    }

    static fromJSON(data) {
        const action = new Action(data.type, data.payload, data.metadata);
        action.id = data.id;
        action.isReversible = data.isReversible;
        action.status = data.status || 'pending';
        action.executionTime = data.executionTime || null;
        action.error = data.error || null;

        return action;
    }
}