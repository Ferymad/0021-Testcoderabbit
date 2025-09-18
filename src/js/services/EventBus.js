export class EventBus {
    constructor() {
        this.events = new Map();
        this.onceEvents = new Map();
        this.middlewares = [];
        this.isDebugging = false;
        this.eventHistory = [];
        this.maxHistorySize = 100;
        this.paused = false;
        this.queuedEvents = [];
    }

    on(eventName, callback, options = {}) {
        if (typeof eventName !== 'string' || typeof callback !== 'function') {
            throw new Error('EventBus.on: eventName must be a string and callback must be a function');
        }

        const { priority = 0, once = false, context = null } = options;

        const listener = {
            callback,
            priority,
            context,
            id: this.generateListenerId(),
            createdAt: Date.now()
        };

        if (once) {
            if (!this.onceEvents.has(eventName)) {
                this.onceEvents.set(eventName, []);
            }
            this.onceEvents.get(eventName).push(listener);
        } else {
            if (!this.events.has(eventName)) {
                this.events.set(eventName, []);
            }
            this.events.get(eventName).push(listener);
        }

        this.sortListenersByPriority(eventName);

        if (this.isDebugging) {
            console.log(`[EventBus] Listener added for "${eventName}"`, { listener, options });
        }

        return listener.id;
    }

    once(eventName, callback, options = {}) {
        return this.on(eventName, callback, { ...options, once: true });
    }

    off(eventName, callbackOrId = null) {
        if (typeof eventName !== 'string') {
            throw new Error('EventBus.off: eventName must be a string');
        }

        if (callbackOrId === null) {
            this.events.delete(eventName);
            this.onceEvents.delete(eventName);
            if (this.isDebugging) {
                console.log(`[EventBus] All listeners removed for "${eventName}"`);
            }
            return;
        }

        const removeFromMap = (map) => {
            if (!map.has(eventName)) return false;

            const listeners = map.get(eventName);
            const initialLength = listeners.length;

            if (typeof callbackOrId === 'function') {
                map.set(eventName, listeners.filter(listener => listener.callback !== callbackOrId));
            } else if (typeof callbackOrId === 'string') {
                map.set(eventName, listeners.filter(listener => listener.id !== callbackOrId));
            }

            if (map.get(eventName).length === 0) {
                map.delete(eventName);
            }

            return listeners.length !== initialLength;
        };

        const removedFromEvents = removeFromMap(this.events);
        const removedFromOnceEvents = removeFromMap(this.onceEvents);

        if (this.isDebugging && (removedFromEvents || removedFromOnceEvents)) {
            console.log(`[EventBus] Listener removed for "${eventName}"`, { callbackOrId });
        }
    }

    emit(eventName, data = null, options = {}) {
        if (typeof eventName !== 'string') {
            throw new Error('EventBus.emit: eventName must be a string');
        }

        const { async = false, stopOnError = false } = options;

        const eventData = {
            name: eventName,
            data,
            timestamp: Date.now(),
            id: this.generateEventId(),
            source: options.source || 'unknown'
        };

        if (this.paused) {
            this.queuedEvents.push({ eventName, data, options });
            if (this.isDebugging) {
                console.log(`[EventBus] Event "${eventName}" queued (EventBus is paused)`, eventData);
            }
            return;
        }

        this.addToHistory(eventData);

        if (this.isDebugging) {
            console.log(`[EventBus] Emitting "${eventName}"`, eventData);
        }

        const processEvent = () => {
            try {
                const processedData = this.applyMiddlewares(eventData);
                this.notifyListeners(eventName, processedData, stopOnError);
            } catch (error) {
                console.error(`[EventBus] Error processing event "${eventName}":`, error);
                this.emit('eventBus:error', { eventName, error, originalData: data });
            }
        };

        if (async) {
            setTimeout(processEvent, 0);
        } else {
            processEvent();
        }
    }

    emitAsync(eventName, data = null, options = {}) {
        return new Promise((resolve, reject) => {
            try {
                this.emit(eventName, data, { ...options, async: true });
                resolve();
            } catch (error) {
                reject(error);
            }
        });
    }

    notifyListeners(eventName, eventData, stopOnError = false) {
        const regularListeners = this.events.get(eventName) || [];
        const onceListeners = this.onceEvents.get(eventName) || [];
        const allListeners = [...regularListeners, ...onceListeners];

        const errors = [];

        allListeners.forEach(listener => {
            try {
                if (listener.context) {
                    listener.callback.call(listener.context, eventData.data, eventData);
                } else {
                    listener.callback(eventData.data, eventData);
                }
            } catch (error) {
                errors.push({ listener, error });

                if (this.isDebugging) {
                    console.error(`[EventBus] Error in listener for "${eventName}":`, error);
                }

                if (stopOnError) {
                    throw error;
                }
            }
        });

        if (onceListeners.length > 0) {
            this.onceEvents.delete(eventName);
        }

        if (errors.length > 0) {
            this.emit('eventBus:listenerErrors', {
                eventName,
                errors,
                eventData
            });
        }
    }

    addMiddleware(middleware) {
        if (typeof middleware !== 'function') {
            throw new Error('EventBus.addMiddleware: middleware must be a function');
        }

        this.middlewares.push(middleware);

        if (this.isDebugging) {
            console.log('[EventBus] Middleware added', middleware);
        }
    }

    removeMiddleware(middleware) {
        const index = this.middlewares.indexOf(middleware);
        if (index > -1) {
            this.middlewares.splice(index, 1);
            if (this.isDebugging) {
                console.log('[EventBus] Middleware removed', middleware);
            }
        }
    }

    applyMiddlewares(eventData) {
        return this.middlewares.reduce((data, middleware) => {
            try {
                return middleware(data) || data;
            } catch (error) {
                console.error('[EventBus] Middleware error:', error);
                return data;
            }
        }, eventData);
    }

    sortListenersByPriority(eventName) {
        if (this.events.has(eventName)) {
            const listeners = this.events.get(eventName);
            listeners.sort((a, b) => b.priority - a.priority);
        }

        if (this.onceEvents.has(eventName)) {
            const listeners = this.onceEvents.get(eventName);
            listeners.sort((a, b) => b.priority - a.priority);
        }
    }

    addToHistory(eventData) {
        this.eventHistory.push(eventData);

        if (this.eventHistory.length > this.maxHistorySize) {
            this.eventHistory.shift();
        }
    }

    getHistory(eventName = null, limit = null) {
        let history = this.eventHistory;

        if (eventName) {
            history = history.filter(event => event.name === eventName);
        }

        if (limit && limit > 0) {
            history = history.slice(-limit);
        }

        return [...history];
    }

    clearHistory() {
        this.eventHistory = [];
        if (this.isDebugging) {
            console.log('[EventBus] History cleared');
        }
    }

    getListeners(eventName = null) {
        if (eventName) {
            return {
                regular: [...(this.events.get(eventName) || [])],
                once: [...(this.onceEvents.get(eventName) || [])]
            };
        }

        const allListeners = {};

        for (const [name, listeners] of this.events) {
            allListeners[name] = { regular: [...listeners], once: [] };
        }

        for (const [name, listeners] of this.onceEvents) {
            if (allListeners[name]) {
                allListeners[name].once = [...listeners];
            } else {
                allListeners[name] = { regular: [], once: [...listeners] };
            }
        }

        return allListeners;
    }

    getEventNames() {
        const names = new Set();

        for (const name of this.events.keys()) {
            names.add(name);
        }

        for (const name of this.onceEvents.keys()) {
            names.add(name);
        }

        return Array.from(names);
    }

    hasListeners(eventName) {
        return this.events.has(eventName) || this.onceEvents.has(eventName);
    }

    listenerCount(eventName) {
        const regularCount = this.events.has(eventName) ? this.events.get(eventName).length : 0;
        const onceCount = this.onceEvents.has(eventName) ? this.onceEvents.get(eventName).length : 0;
        return regularCount + onceCount;
    }

    pause() {
        this.paused = true;
        if (this.isDebugging) {
            console.log('[EventBus] Paused');
        }
    }

    resume() {
        this.paused = false;

        const queuedEvents = [...this.queuedEvents];
        this.queuedEvents = [];

        queuedEvents.forEach(({ eventName, data, options }) => {
            this.emit(eventName, data, options);
        });

        if (this.isDebugging) {
            console.log(`[EventBus] Resumed, processed ${queuedEvents.length} queued events`);
        }
    }

    isPaused() {
        return this.paused;
    }

    enableDebugging() {
        this.isDebugging = true;
        console.log('[EventBus] Debugging enabled');
    }

    disableDebugging() {
        this.isDebugging = false;
    }

    createNamespace(namespace) {
        return new EventBusNamespace(this, namespace);
    }

    generateListenerId() {
        return `listener_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    generateEventId() {
        return `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    getStats() {
        return {
            totalEvents: this.events.size + this.onceEvents.size,
            regularEvents: this.events.size,
            onceEvents: this.onceEvents.size,
            totalListeners: Array.from(this.events.values()).reduce((sum, listeners) => sum + listeners.length, 0) +
                           Array.from(this.onceEvents.values()).reduce((sum, listeners) => sum + listeners.length, 0),
            middlewares: this.middlewares.length,
            historySize: this.eventHistory.length,
            queuedEvents: this.queuedEvents.length,
            isPaused: this.paused,
            isDebugging: this.isDebugging
        };
    }

    clear() {
        this.events.clear();
        this.onceEvents.clear();
        this.middlewares = [];
        this.eventHistory = [];
        this.queuedEvents = [];
        this.paused = false;

        if (this.isDebugging) {
            console.log('[EventBus] Cleared all events, listeners, and history');
        }
    }

    destroy() {
        this.clear();
        this.isDebugging = false;
    }
}

export class EventBusNamespace {
    constructor(eventBus, namespace) {
        this.eventBus = eventBus;
        this.namespace = namespace;
    }

    on(eventName, callback, options = {}) {
        return this.eventBus.on(this.getNamespacedEvent(eventName), callback, options);
    }

    once(eventName, callback, options = {}) {
        return this.eventBus.once(this.getNamespacedEvent(eventName), callback, options);
    }

    off(eventName, callbackOrId = null) {
        return this.eventBus.off(this.getNamespacedEvent(eventName), callbackOrId);
    }

    emit(eventName, data = null, options = {}) {
        return this.eventBus.emit(this.getNamespacedEvent(eventName), data, {
            ...options,
            source: this.namespace
        });
    }

    emitAsync(eventName, data = null, options = {}) {
        return this.eventBus.emitAsync(this.getNamespacedEvent(eventName), data, {
            ...options,
            source: this.namespace
        });
    }

    getNamespacedEvent(eventName) {
        return `${this.namespace}:${eventName}`;
    }

    hasListeners(eventName) {
        return this.eventBus.hasListeners(this.getNamespacedEvent(eventName));
    }

    listenerCount(eventName) {
        return this.eventBus.listenerCount(this.getNamespacedEvent(eventName));
    }
}

export const eventBus = new EventBus();