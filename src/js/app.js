/**
 * Parameter Categorization Web App
 * Main application entry point with ES6 module structure
 */

// Import modules (will be implemented in later tasks)
// import { ParameterService } from './services/ParameterService.js';
// import { StorageService } from './services/StorageService.js';
// import { DragDropHandler } from './handlers/DragDropHandler.js';
// import { ParameterButton } from './components/ParameterButton.js';
// import { CategoryZone } from './components/CategoryZone.js';
// import { ParameterForm } from './components/ParameterForm.js';
// import { ToolbarControls } from './components/ToolbarControls.js';

/**
 * Application class - main entry point
 */
class ParameterCategorizationApp {
    constructor() {
        this.version = '1.0.0';
        this.initialized = false;
        this.services = {};
        this.components = {};
        this.handlers = {};
        this.state = {
            parameters: [],
            categories: {
                strengths: { id: 'strengths', parameters: [] },
                weaknesses: { id: 'weaknesses', parameters: [] }
            },
            settings: {
                theme: 'auto',
                animationsEnabled: true,
                autoSave: true
            }
        };

        // Bind methods
        this.init = this.init.bind(this);
        this.handleError = this.handleError.bind(this);
        this.showStatus = this.showStatus.bind(this);
    }

    /**
     * Initialize the application
     */
    async init() {
        try {
            console.log('🚀 Parameter Categorization App starting...');

            // Check browser compatibility
            if (!this.checkBrowserCompatibility()) {
                throw new Error('Browser not supported');
            }

            // Initialize DOM references
            this.initDOMReferences();

            // Set up basic event listeners
            this.setupBasicEventListeners();

            // Show loading state
            this.showLoading(true);

            // Initialize services (placeholders for now)
            await this.initServices();

            // Initialize components (placeholders for now)
            this.initComponents();

            // Initialize handlers (placeholders for now)
            this.initHandlers();

            // Load initial state
            await this.loadInitialState();

            // Mark as initialized
            this.initialized = true;

            // Hide loading state
            this.showLoading(false);

            // Show success message
            this.showStatus('Application loaded successfully', 'success');

            console.log('✅ Parameter Categorization App initialized');

        } catch (error) {
            this.handleError('Failed to initialize application', error);
        }
    }

    /**
     * Check if browser supports required features
     */
    checkBrowserCompatibility() {
        const required = [
            'localStorage' in window,
            'JSON' in window,
            'Promise' in window,
            'fetch' in window,
            'addEventListener' in document
        ];

        return required.every(feature => feature);
    }

    /**
     * Initialize DOM element references
     */
    initDOMReferences() {
        this.elements = {
            // Toolbar elements
            addTextBtn: document.getElementById('add-text-btn'),
            addImageBtn: document.getElementById('add-image-btn'),
            clearSessionBtn: document.getElementById('clear-session-btn'),
            exportBtn: document.getElementById('export-btn'),
            importBtn: document.getElementById('import-btn'),

            // Parameter containers
            parametersContainer: document.getElementById('parameters-container'),
            poolEmptyState: document.getElementById('pool-empty-state'),

            // Category zones
            strengthsZone: document.getElementById('strengths-zone'),
            weaknessesZone: document.getElementById('weaknesses-zone'),
            strengthsDropZone: document.getElementById('strengths-drop-zone'),
            weaknessesDropZone: document.getElementById('weaknesses-drop-zone'),
            strengthsParameters: document.getElementById('strengths-parameters'),
            weaknessesParameters: document.getElementById('weaknesses-parameters'),

            // Counters
            strengthsCount: document.getElementById('strengths-count'),
            weaknessesCount: document.getElementById('weaknesses-count'),

            // Status and feedback
            statusMessage: document.getElementById('status-message'),
            sessionStats: document.getElementById('session-stats'),

            // Modal
            parameterModal: document.getElementById('parameter-modal'),
            modalCloseBtn: document.getElementById('modal-close-btn'),

            // File inputs
            imageFileInput: document.getElementById('image-file-input'),
            importFileInput: document.getElementById('import-file-input'),

            // Loading indicator
            loadingIndicator: document.getElementById('loading-indicator')
        };

        // Validate required elements exist
        const requiredElements = [
            'addTextBtn', 'addImageBtn', 'parametersContainer',
            'strengthsDropZone', 'weaknessesDropZone'
        ];

        for (const elementName of requiredElements) {
            if (!this.elements[elementName]) {
                throw new Error(`Required element not found: ${elementName}`);
            }
        }
    }

    /**
     * Set up basic event listeners
     */
    setupBasicEventListeners() {
        // Toolbar button listeners (basic placeholders)
        this.elements.addTextBtn?.addEventListener('click', () => {
            this.showStatus('Add Text Parameter clicked (not implemented yet)', 'info');
        });

        this.elements.addImageBtn?.addEventListener('click', () => {
            this.showStatus('Add Image Parameter clicked (not implemented yet)', 'info');
        });

        this.elements.clearSessionBtn?.addEventListener('click', () => {
            this.showStatus('Clear Session clicked (not implemented yet)', 'info');
        });

        this.elements.exportBtn?.addEventListener('click', () => {
            this.showStatus('Export clicked (not implemented yet)', 'info');
        });

        this.elements.importBtn?.addEventListener('click', () => {
            this.showStatus('Import clicked (not implemented yet)', 'info');
        });

        // Modal close listener
        this.elements.modalCloseBtn?.addEventListener('click', () => {
            this.hideModal();
        });

        // Modal backdrop click to close
        this.elements.parameterModal?.addEventListener('click', (e) => {
            if (e.target === this.elements.parameterModal) {
                this.hideModal();
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideModal();
            }
        });

        // Global error handler
        window.addEventListener('error', (e) => {
            this.handleError('Unexpected error occurred', e.error);
        });

        // Unhandled promise rejections
        window.addEventListener('unhandledrejection', (e) => {
            this.handleError('Unhandled promise rejection', e.reason);
        });
    }

    /**
     * Initialize services (placeholder)
     */
    async initServices() {
        console.log('📦 Initializing services...');

        // TODO: Initialize actual services when implemented
        // this.services.storage = new StorageService();
        // this.services.parameter = new ParameterService();
        // this.services.validation = new ValidationService();
        // this.services.export = new ExportService();
        // this.services.import = new ImportService();

        // Placeholder service initialization
        this.services.placeholder = {
            initialized: true,
            name: 'PlaceholderService'
        };
    }

    /**
     * Initialize components (placeholder)
     */
    initComponents() {
        console.log('🧩 Initializing components...');

        // TODO: Initialize actual components when implemented
        // this.components.parameterButton = new ParameterButton();
        // this.components.categoryZone = new CategoryZone();
        // this.components.parameterForm = new ParameterForm();
        // this.components.toolbarControls = new ToolbarControls();

        // Placeholder component initialization
        this.components.placeholder = {
            initialized: true,
            name: 'PlaceholderComponent'
        };
    }

    /**
     * Initialize handlers (placeholder)
     */
    initHandlers() {
        console.log('🎮 Initializing handlers...');

        // TODO: Initialize actual handlers when implemented
        // this.handlers.dragDrop = new DragDropHandler();

        // Placeholder handler initialization
        this.handlers.placeholder = {
            initialized: true,
            name: 'PlaceholderHandler'
        };
    }

    /**
     * Load initial application state
     */
    async loadInitialState() {
        console.log('📊 Loading initial state...');

        // TODO: Load from localStorage when StorageService is implemented
        // const savedSession = await this.services.storage.loadSession();

        // For now, create default state
        this.state = {
            parameters: [],
            categories: {
                strengths: { id: 'strengths', parameters: [] },
                weaknesses: { id: 'weaknesses', parameters: [] }
            },
            settings: {
                theme: 'auto',
                animationsEnabled: true,
                autoSave: true
            }
        };

        // Update UI with initial state
        this.updateParameterCounts();
        this.updateSessionStats();
    }

    /**
     * Show or hide loading indicator
     */
    showLoading(show = true) {
        if (this.elements.loadingIndicator) {
            this.elements.loadingIndicator.style.display = show ? 'flex' : 'none';
            this.elements.loadingIndicator.setAttribute('aria-hidden', !show);
        }
    }

    /**
     * Show status message
     */
    showStatus(message, type = 'info', duration = 3000) {
        if (!this.elements.statusMessage) return;

        this.elements.statusMessage.textContent = message;
        this.elements.statusMessage.className = `status-message ${type}`;

        if (duration > 0) {
            setTimeout(() => {
                this.elements.statusMessage.textContent = '';
                this.elements.statusMessage.className = 'status-message';
            }, duration);
        }
    }

    /**
     * Show modal dialog
     */
    showModal() {
        if (this.elements.parameterModal) {
            this.elements.parameterModal.setAttribute('aria-hidden', 'false');
            this.elements.parameterModal.style.display = 'flex';

            // Focus management
            const firstFocusable = this.elements.parameterModal.querySelector('button, input, textarea, select');
            if (firstFocusable) {
                firstFocusable.focus();
            }
        }
    }

    /**
     * Hide modal dialog
     */
    hideModal() {
        if (this.elements.parameterModal) {
            this.elements.parameterModal.setAttribute('aria-hidden', 'true');
            this.elements.parameterModal.style.display = 'none';
        }
    }

    /**
     * Update parameter counts in UI
     */
    updateParameterCounts() {
        if (this.elements.strengthsCount) {
            this.elements.strengthsCount.textContent = this.state.categories.strengths.parameters.length;
        }
        if (this.elements.weaknessesCount) {
            this.elements.weaknessesCount.textContent = this.state.categories.weaknesses.parameters.length;
        }

        // Show/hide empty state
        const totalParameters = this.state.parameters.length;
        if (this.elements.poolEmptyState) {
            this.elements.poolEmptyState.style.display = totalParameters === 0 ? 'flex' : 'none';
        }
    }

    /**
     * Update session statistics in UI
     */
    updateSessionStats() {
        if (this.elements.sessionStats) {
            const totalParams = this.state.parameters.length;
            const lastSaved = 'never'; // TODO: Get from StorageService
            this.elements.sessionStats.textContent = `${totalParams} parameters, last saved: ${lastSaved}`;
        }
    }

    /**
     * Handle application errors
     */
    handleError(message, error = null) {
        console.error('❌ Application Error:', message, error);

        this.showStatus(`Error: ${message}`, 'error', 5000);
        this.showLoading(false);

        // TODO: Add error reporting/analytics when implemented
    }

    /**
     * Clean up resources
     */
    destroy() {
        console.log('🧹 Cleaning up application...');

        // TODO: Clean up services, components, and handlers
        this.initialized = false;
    }
}

/**
 * Application bootstrap
 */
document.addEventListener('DOMContentLoaded', () => {
    // Create and initialize the application
    const app = new ParameterCategorizationApp();

    // Make app globally accessible for debugging
    window.ParameterApp = app;

    // Initialize the application
    app.init().catch((error) => {
        console.error('Failed to start application:', error);
        document.body.innerHTML = `
            <div style="padding: 2rem; text-align: center; color: #ff3b30;">
                <h1>Application Failed to Load</h1>
                <p>Please refresh the page and try again.</p>
                <details style="margin-top: 1rem;">
                    <summary>Error Details</summary>
                    <pre style="text-align: left; margin-top: 1rem;">${error.stack || error.message}</pre>
                </details>
            </div>
        `;
    });
});

// Export for module usage
export default ParameterCategorizationApp;