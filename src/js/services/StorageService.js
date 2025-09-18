import { ValidationService } from './ValidationService.js';

export class StorageService {
    constructor() {
        this.storageKey = 'parameterCategorization';
        this.maxStorageSize = 5 * 1024 * 1024; // 5MB
        this.compressionEnabled = true;
        this.isAvailable = this.checkAvailability();
        this.quotaWarningThreshold = 0.8; // 80%
    }

    checkAvailability() {
        try {
            const testKey = '__storage_test__';
            localStorage.setItem(testKey, 'test');
            localStorage.removeItem(testKey);
            return true;
        } catch (error) {
            console.warn('localStorage is not available:', error.message);
            return false;
        }
    }

    getStorageInfo() {
        if (!this.isAvailable) {
            return {
                available: false,
                used: 0,
                remaining: 0,
                total: 0,
                percentage: 0
            };
        }

        try {
            let totalSize = 0;
            for (let key in localStorage) {
                if (localStorage.hasOwnProperty(key)) {
                    totalSize += localStorage[key].length + key.length;
                }
            }

            return {
                available: true,
                used: totalSize,
                remaining: this.maxStorageSize - totalSize,
                total: this.maxStorageSize,
                percentage: (totalSize / this.maxStorageSize) * 100
            };
        } catch (error) {
            return {
                available: false,
                used: 0,
                remaining: 0,
                total: 0,
                percentage: 0,
                error: error.message
            };
        }
    }

    checkQuota() {
        const info = this.getStorageInfo();

        if (!info.available) {
            throw new Error('localStorage is not available');
        }

        if (info.percentage > this.quotaWarningThreshold * 100) {
            console.warn(`Storage usage at ${info.percentage.toFixed(1)}% - consider cleanup`);
        }

        if (info.remaining < 100 * 1024) { // Less than 100KB remaining
            throw new Error('Insufficient storage space available');
        }

        return info;
    }

    compressData(data) {
        if (!this.compressionEnabled) {
            return JSON.stringify(data);
        }

        try {
            const jsonString = JSON.stringify(data);

            const compressed = jsonString
                .replace(/\s+/g, ' ')
                .replace(/: /g, ':')
                .replace(/, /g, ',')
                .trim();

            return compressed;
        } catch (error) {
            console.warn('Compression failed, using uncompressed data:', error.message);
            return JSON.stringify(data);
        }
    }

    decompressData(compressedData) {
        try {
            return JSON.parse(compressedData);
        } catch (error) {
            throw new Error(`Failed to parse stored data: ${error.message}`);
        }
    }

    generateSessionKey(sessionId) {
        return `${this.storageKey}_session_${sessionId}`;
    }

    generateMetaKey() {
        return `${this.storageKey}_meta`;
    }

    saveSession(session, options = {}) {
        if (!this.isAvailable) {
            throw new Error('localStorage is not available');
        }

        const validation = ValidationService.validateSession(session);
        if (!validation.isValid) {
            throw new Error(`Invalid session data: ${validation.errors.join(', ')}`);
        }

        try {
            this.checkQuota();

            const sessionData = {
                ...session.toJSON(),
                lastSaved: new Date().toISOString(),
                version: '1.0.0'
            };

            const compressedData = this.compressData(sessionData);
            const sessionKey = this.generateSessionKey(session.id);

            localStorage.setItem(sessionKey, compressedData);

            this.updateSessionMeta(session.id, {
                name: session.name,
                lastSaved: sessionData.lastSaved,
                size: compressedData.length,
                parameterCount: session.metadata.parameterCount,
                categoryCount: session.metadata.categoryCount
            });

            session.markClean();

            return {
                success: true,
                sessionId: session.id,
                size: compressedData.length,
                timestamp: sessionData.lastSaved
            };

        } catch (error) {
            throw new Error(`Failed to save session: ${error.message}`);
        }
    }

    loadSession(sessionId, options = {}) {
        if (!this.isAvailable) {
            throw new Error('localStorage is not available');
        }

        if (!sessionId) {
            throw new Error('Session ID is required');
        }

        try {
            const sessionKey = this.generateSessionKey(sessionId);
            const compressedData = localStorage.getItem(sessionKey);

            if (!compressedData) {
                throw new Error(`Session ${sessionId} not found`);
            }

            const sessionData = this.decompressData(compressedData);

            const validation = ValidationService.validateSession(sessionData);
            if (!validation.isValid) {
                throw new Error(`Invalid stored session data: ${validation.errors.join(', ')}`);
            }

            this.updateSessionMeta(sessionId, {
                lastAccessed: new Date().toISOString()
            });

            return {
                success: true,
                sessionData: sessionData,
                size: compressedData.length,
                loadedAt: new Date().toISOString()
            };

        } catch (error) {
            throw new Error(`Failed to load session: ${error.message}`);
        }
    }

    clearSession(sessionId, options = {}) {
        if (!this.isAvailable) {
            throw new Error('localStorage is not available');
        }

        if (!sessionId) {
            throw new Error('Session ID is required');
        }

        try {
            const sessionKey = this.generateSessionKey(sessionId);
            const existed = localStorage.getItem(sessionKey) !== null;

            localStorage.removeItem(sessionKey);

            this.removeSessionMeta(sessionId);

            if (options.createDefault) {
                return this.createDefaultSession();
            }

            return {
                success: true,
                sessionId: sessionId,
                existed: existed,
                clearedAt: new Date().toISOString()
            };

        } catch (error) {
            throw new Error(`Failed to clear session: ${error.message}`);
        }
    }

    createDefaultSession() {
        try {
            const defaultSessionData = {
                id: `default_${Date.now()}`,
                name: 'New Session',
                description: 'Parameter categorization session',
                parameters: [
                    {
                        id: 'example1',
                        text: 'User-friendly interface',
                        type: 'text',
                        position: { x: 50, y: 50 },
                        categoryId: null,
                        createdAt: new Date().toISOString()
                    },
                    {
                        id: 'example2',
                        text: 'Performance bottlenecks',
                        type: 'text',
                        position: { x: 150, y: 50 },
                        categoryId: null,
                        createdAt: new Date().toISOString()
                    }
                ],
                categories: [
                    {
                        id: 'strengths',
                        name: 'Strengths',
                        description: 'Positive aspects',
                        color: '#34C759',
                        position: { x: 100, y: 150 },
                        parameters: []
                    },
                    {
                        id: 'weaknesses',
                        name: 'Weaknesses',
                        description: 'Areas for improvement',
                        color: '#FF3B30',
                        position: { x: 400, y: 150 },
                        parameters: []
                    }
                ],
                settings: {
                    theme: 'light',
                    animations: { enabled: true, duration: 300 },
                    dragDrop: { enabled: true, visualFeedback: true }
                },
                metadata: {
                    version: '1.0.0',
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                    parameterCount: 2,
                    categoryCount: 2
                }
            };

            return {
                success: true,
                sessionData: defaultSessionData,
                isDefault: true
            };

        } catch (error) {
            throw new Error(`Failed to create default session: ${error.message}`);
        }
    }

    listSessions() {
        if (!this.isAvailable) {
            return { success: false, sessions: [], error: 'localStorage not available' };
        }

        try {
            const sessions = [];

            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith(`${this.storageKey}_session_`)) {
                    const sessionId = key.replace(`${this.storageKey}_session_`, '');
                    const meta = this.getSessionMeta(sessionId);

                    sessions.push({
                        id: sessionId,
                        ...meta
                    });
                }
            }

            sessions.sort((a, b) => new Date(b.lastSaved || 0) - new Date(a.lastSaved || 0));

            return {
                success: true,
                sessions: sessions,
                count: sessions.length
            };

        } catch (error) {
            return {
                success: false,
                sessions: [],
                error: error.message
            };
        }
    }

    updateSessionMeta(sessionId, metaData) {
        try {
            const metaKey = this.generateMetaKey();
            const existingMeta = JSON.parse(localStorage.getItem(metaKey) || '{}');

            existingMeta[sessionId] = {
                ...existingMeta[sessionId],
                ...metaData,
                updatedAt: new Date().toISOString()
            };

            localStorage.setItem(metaKey, JSON.stringify(existingMeta));
        } catch (error) {
            console.warn('Failed to update session meta:', error.message);
        }
    }

    getSessionMeta(sessionId) {
        try {
            const metaKey = this.generateMetaKey();
            const meta = JSON.parse(localStorage.getItem(metaKey) || '{}');
            return meta[sessionId] || {};
        } catch (error) {
            console.warn('Failed to get session meta:', error.message);
            return {};
        }
    }

    removeSessionMeta(sessionId) {
        try {
            const metaKey = this.generateMetaKey();
            const existingMeta = JSON.parse(localStorage.getItem(metaKey) || '{}');

            delete existingMeta[sessionId];

            localStorage.setItem(metaKey, JSON.stringify(existingMeta));
        } catch (error) {
            console.warn('Failed to remove session meta:', error.message);
        }
    }

    clearAllSessions() {
        if (!this.isAvailable) {
            throw new Error('localStorage is not available');
        }

        try {
            const keysToRemove = [];

            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith(this.storageKey)) {
                    keysToRemove.push(key);
                }
            }

            keysToRemove.forEach(key => localStorage.removeItem(key));

            return {
                success: true,
                clearedCount: keysToRemove.length,
                clearedAt: new Date().toISOString()
            };

        } catch (error) {
            throw new Error(`Failed to clear all sessions: ${error.message}`);
        }
    }

    exportSessions(format = 'json') {
        if (!this.isAvailable) {
            throw new Error('localStorage is not available');
        }

        try {
            const sessions = this.listSessions();
            if (!sessions.success) {
                throw new Error('Failed to list sessions for export');
            }

            const exportData = {
                version: '1.0.0',
                exportedAt: new Date().toISOString(),
                format: format,
                sessions: []
            };

            for (const sessionMeta of sessions.sessions) {
                try {
                    const sessionResult = this.loadSession(sessionMeta.id);
                    if (sessionResult.success) {
                        exportData.sessions.push(sessionResult.sessionData);
                    }
                } catch (error) {
                    console.warn(`Failed to load session ${sessionMeta.id} for export:`, error.message);
                }
            }

            return {
                success: true,
                data: exportData,
                sessionCount: exportData.sessions.length,
                size: JSON.stringify(exportData).length
            };

        } catch (error) {
            throw new Error(`Failed to export sessions: ${error.message}`);
        }
    }

    importSessions(importData, options = {}) {
        if (!this.isAvailable) {
            throw new Error('localStorage is not available');
        }

        try {
            const validation = this.validateImportData(importData);
            if (!validation.isValid) {
                throw new Error(`Invalid import data: ${validation.errors.join(', ')}`);
            }

            const results = {
                success: true,
                imported: 0,
                skipped: 0,
                errors: []
            };

            for (const sessionData of importData.sessions) {
                try {
                    if (options.overwrite || !this.sessionExists(sessionData.id)) {
                        this.saveSessionData(sessionData);
                        results.imported++;
                    } else {
                        results.skipped++;
                    }
                } catch (error) {
                    results.errors.push({
                        sessionId: sessionData.id,
                        error: error.message
                    });
                }
            }

            results.success = results.errors.length === 0;

            return results;

        } catch (error) {
            throw new Error(`Failed to import sessions: ${error.message}`);
        }
    }

    validateImportData(importData) {
        const errors = [];

        if (!importData || typeof importData !== 'object') {
            errors.push('Import data must be an object');
            return { isValid: false, errors };
        }

        if (!importData.sessions || !Array.isArray(importData.sessions)) {
            errors.push('Import data must contain a sessions array');
        }

        if (importData.sessions) {
            importData.sessions.forEach((session, index) => {
                const validation = ValidationService.validateSession(session);
                if (!validation.isValid) {
                    errors.push(`Session ${index}: ${validation.errors.join(', ')}`);
                }
            });
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    sessionExists(sessionId) {
        const sessionKey = this.generateSessionKey(sessionId);
        return localStorage.getItem(sessionKey) !== null;
    }

    saveSessionData(sessionData) {
        const compressedData = this.compressData(sessionData);
        const sessionKey = this.generateSessionKey(sessionData.id);

        localStorage.setItem(sessionKey, compressedData);

        this.updateSessionMeta(sessionData.id, {
            name: sessionData.name,
            lastSaved: new Date().toISOString(),
            size: compressedData.length,
            parameterCount: sessionData.metadata?.parameterCount || 0,
            categoryCount: sessionData.metadata?.categoryCount || 0
        });
    }
}