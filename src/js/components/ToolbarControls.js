export class ToolbarControls {
    constructor(eventBus, options = {}) {
        this.eventBus = eventBus;
        this.options = {
            position: 'top', // 'top', 'bottom', 'left', 'right'
            showSessionControls: true,
            showParameterControls: true,
            showViewControls: true,
            showHelpControls: true,
            compact: false,
            ...options
        };
        this.element = null;
        this.isCollapsed = false;
        this.session = null;
        this.undoStack = [];
        this.redoStack = [];
        this.selectedParameters = [];
    }

    createElement() {
        this.element = document.createElement('div');
        this.element.className = `toolbar-controls toolbar-${this.options.position}`;
        this.element.setAttribute('role', 'toolbar');
        this.element.setAttribute('aria-label', 'Application controls');

        if (this.options.compact) {
            this.element.classList.add('compact');
        }

        this.createToolbarStructure();
        this.attachEventListeners();

        return this.element;
    }

    createToolbarStructure() {
        this.element.innerHTML = '';

        const container = document.createElement('div');
        container.className = 'toolbar-container';

        const leftSection = document.createElement('div');
        leftSection.className = 'toolbar-section left';

        const centerSection = document.createElement('div');
        centerSection.className = 'toolbar-section center';

        const rightSection = document.createElement('div');
        rightSection.className = 'toolbar-section right';

        if (this.options.showSessionControls) {
            leftSection.appendChild(this.createSessionControls());
        }

        if (this.options.showParameterControls) {
            centerSection.appendChild(this.createParameterControls());
        }

        if (this.options.showViewControls) {
            rightSection.appendChild(this.createViewControls());
        }

        if (this.options.showHelpControls) {
            rightSection.appendChild(this.createHelpControls());
        }

        container.appendChild(leftSection);
        container.appendChild(centerSection);
        container.appendChild(rightSection);

        this.element.appendChild(container);

        this.createCollapseButton();
    }

    createSessionControls() {
        const group = document.createElement('div');
        group.className = 'control-group session-controls';
        group.setAttribute('aria-label', 'Session controls');

        const newButton = this.createButton({
            id: 'new-session',
            text: 'New',
            icon: 'plus',
            tooltip: 'Create new session (Ctrl+N)',
            shortcut: 'Ctrl+N',
            action: () => this.handleNewSession()
        });

        const saveButton = this.createButton({
            id: 'save-session',
            text: 'Save',
            icon: 'save',
            tooltip: 'Save current session (Ctrl+S)',
            shortcut: 'Ctrl+S',
            action: () => this.handleSaveSession()
        });

        const loadButton = this.createButton({
            id: 'load-session',
            text: 'Load',
            icon: 'folder',
            tooltip: 'Load saved session (Ctrl+O)',
            shortcut: 'Ctrl+O',
            action: () => this.handleLoadSession()
        });

        const exportButton = this.createDropdownButton({
            id: 'export-session',
            text: 'Export',
            icon: 'download',
            tooltip: 'Export session data',
            items: [
                { id: 'export-json', text: 'Export as JSON', action: () => this.handleExport('json') },
                { id: 'export-csv', text: 'Export as CSV', action: () => this.handleExport('csv') },
                { id: 'export-image', text: 'Export as Image', action: () => this.handleExport('image') }
            ]
        });

        group.appendChild(newButton);
        group.appendChild(saveButton);
        group.appendChild(loadButton);
        group.appendChild(exportButton);

        this.sessionControls = { newButton, saveButton, loadButton, exportButton };

        return group;
    }

    createParameterControls() {
        const group = document.createElement('div');
        group.className = 'control-group parameter-controls';
        group.setAttribute('aria-label', 'Parameter controls');

        const addButton = this.createButton({
            id: 'add-parameter',
            text: 'Add Parameter',
            icon: 'plus-circle',
            tooltip: 'Add new parameter (Ctrl+A)',
            shortcut: 'Ctrl+A',
            action: () => this.handleAddParameter(),
            primary: true
        });

        const undoButton = this.createButton({
            id: 'undo',
            text: 'Undo',
            icon: 'undo',
            tooltip: 'Undo last action (Ctrl+Z)',
            shortcut: 'Ctrl+Z',
            action: () => this.handleUndo(),
            disabled: true
        });

        const redoButton = this.createButton({
            id: 'redo',
            text: 'Redo',
            icon: 'redo',
            tooltip: 'Redo last action (Ctrl+Y)',
            shortcut: 'Ctrl+Y',
            action: () => this.handleRedo(),
            disabled: true
        });

        const clearButton = this.createButton({
            id: 'clear-all',
            text: 'Clear',
            icon: 'trash',
            tooltip: 'Clear all parameters',
            action: () => this.handleClearAll(),
            variant: 'danger'
        });

        const selectionActions = this.createSelectionActions();

        group.appendChild(addButton);
        group.appendChild(this.createSeparator());
        group.appendChild(undoButton);
        group.appendChild(redoButton);
        group.appendChild(this.createSeparator());
        group.appendChild(selectionActions);
        group.appendChild(this.createSeparator());
        group.appendChild(clearButton);

        this.parameterControls = { addButton, undoButton, redoButton, clearButton };

        return group;
    }

    createSelectionActions() {
        const container = document.createElement('div');
        container.className = 'selection-actions';
        container.style.display = 'none';

        const selectAllButton = this.createButton({
            id: 'select-all',
            text: 'Select All',
            icon: 'select-all',
            tooltip: 'Select all parameters (Ctrl+A)',
            shortcut: 'Ctrl+A',
            action: () => this.handleSelectAll(),
            size: 'small'
        });

        const deleteSelectedButton = this.createButton({
            id: 'delete-selected',
            text: 'Delete Selected',
            icon: 'trash',
            tooltip: 'Delete selected parameters (Delete)',
            shortcut: 'Delete',
            action: () => this.handleDeleteSelected(),
            variant: 'danger',
            size: 'small'
        });

        const bulkCategorizeButton = this.createDropdownButton({
            id: 'bulk-categorize',
            text: 'Categorize',
            icon: 'category',
            tooltip: 'Categorize selected parameters',
            size: 'small',
            items: [] // Will be populated dynamically
        });

        container.appendChild(selectAllButton);
        container.appendChild(deleteSelectedButton);
        container.appendChild(bulkCategorizeButton);

        this.selectionActions = {
            container,
            selectAllButton,
            deleteSelectedButton,
            bulkCategorizeButton
        };

        return container;
    }

    createViewControls() {
        const group = document.createElement('div');
        group.className = 'control-group view-controls';
        group.setAttribute('aria-label', 'View controls');

        const zoomInButton = this.createButton({
            id: 'zoom-in',
            text: 'Zoom In',
            icon: 'zoom-in',
            tooltip: 'Zoom in (Ctrl++)',
            shortcut: 'Ctrl++',
            action: () => this.handleZoomIn(),
            size: 'small'
        });

        const zoomOutButton = this.createButton({
            id: 'zoom-out',
            text: 'Zoom Out',
            icon: 'zoom-out',
            tooltip: 'Zoom out (Ctrl+-)',
            shortcut: 'Ctrl+-',
            action: () => this.handleZoomOut(),
            size: 'small'
        });

        const resetZoomButton = this.createButton({
            id: 'reset-zoom',
            text: 'Reset',
            icon: 'reset',
            tooltip: 'Reset zoom (Ctrl+0)',
            shortcut: 'Ctrl+0',
            action: () => this.handleResetZoom(),
            size: 'small'
        });

        const fullscreenButton = this.createButton({
            id: 'fullscreen',
            text: 'Fullscreen',
            icon: 'fullscreen',
            tooltip: 'Toggle fullscreen (F11)',
            shortcut: 'F11',
            action: () => this.handleFullscreen(),
            size: 'small'
        });

        group.appendChild(zoomInButton);
        group.appendChild(zoomOutButton);
        group.appendChild(resetZoomButton);
        group.appendChild(this.createSeparator());
        group.appendChild(fullscreenButton);

        this.viewControls = { zoomInButton, zoomOutButton, resetZoomButton, fullscreenButton };

        return group;
    }

    createHelpControls() {
        const group = document.createElement('div');
        group.className = 'control-group help-controls';
        group.setAttribute('aria-label', 'Help controls');

        const settingsButton = this.createButton({
            id: 'settings',
            text: 'Settings',
            icon: 'settings',
            tooltip: 'Open settings',
            action: () => this.handleSettings()
        });

        const helpButton = this.createButton({
            id: 'help',
            text: 'Help',
            icon: 'help',
            tooltip: 'Show help (F1)',
            shortcut: 'F1',
            action: () => this.handleHelp()
        });

        group.appendChild(settingsButton);
        group.appendChild(helpButton);

        this.helpControls = { settingsButton, helpButton };

        return group;
    }

    createButton({ id, text, icon, tooltip, shortcut, action, primary = false, variant = 'default', size = 'default', disabled = false }) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `btn btn-${variant} btn-${size}`;
        button.id = id;
        button.disabled = disabled;

        if (primary) {
            button.classList.add('btn-primary');
        }

        if (icon) {
            const iconElement = document.createElement('span');
            iconElement.className = `icon icon-${icon}`;
            iconElement.setAttribute('aria-hidden', 'true');
            button.appendChild(iconElement);
        }

        if (text && !this.options.compact) {
            const textElement = document.createElement('span');
            textElement.className = 'btn-text';
            textElement.textContent = text;
            button.appendChild(textElement);
        }

        if (tooltip) {
            button.setAttribute('title', shortcut ? `${tooltip} (${shortcut})` : tooltip);
            button.setAttribute('aria-label', tooltip);
        }

        if (action) {
            button.addEventListener('click', action);
        }

        return button;
    }

    createDropdownButton({ id, text, icon, tooltip, items, size = 'default' }) {
        const container = document.createElement('div');
        container.className = 'dropdown';

        const button = this.createButton({
            id: `${id}-toggle`,
            text: text,
            icon: icon,
            tooltip: tooltip,
            size: size,
            action: () => this.toggleDropdown(container)
        });

        button.classList.add('dropdown-toggle');

        const menu = document.createElement('div');
        menu.className = 'dropdown-menu';
        menu.setAttribute('role', 'menu');

        items.forEach(item => {
            const menuItem = document.createElement('button');
            menuItem.type = 'button';
            menuItem.className = 'dropdown-item';
            menuItem.setAttribute('role', 'menuitem');
            menuItem.textContent = item.text;
            menuItem.addEventListener('click', () => {
                item.action();
                this.closeDropdown(container);
            });
            menu.appendChild(menuItem);
        });

        container.appendChild(button);
        container.appendChild(menu);

        return container;
    }

    createSeparator() {
        const separator = document.createElement('div');
        separator.className = 'toolbar-separator';
        separator.setAttribute('role', 'separator');
        return separator;
    }

    createCollapseButton() {
        const collapseButton = document.createElement('button');
        collapseButton.type = 'button';
        collapseButton.className = 'toolbar-collapse';
        collapseButton.setAttribute('aria-label', 'Toggle toolbar');
        collapseButton.innerHTML = '<span class="icon icon-chevron-up"></span>';
        collapseButton.addEventListener('click', () => this.toggleCollapse());

        this.element.appendChild(collapseButton);
        this.collapseButton = collapseButton;
    }

    attachEventListeners() {
        document.addEventListener('keydown', this.handleKeyboardShortcuts.bind(this));

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.dropdown')) {
                this.closeAllDropdowns();
            }
        });

        window.addEventListener('resize', () => {
            this.handleResize();
        });
    }

    handleKeyboardShortcuts(event) {
        if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
            return;
        }

        const ctrl = event.ctrlKey || event.metaKey;

        if (ctrl && event.key === 'n') {
            event.preventDefault();
            this.handleNewSession();
        } else if (ctrl && event.key === 's') {
            event.preventDefault();
            this.handleSaveSession();
        } else if (ctrl && event.key === 'o') {
            event.preventDefault();
            this.handleLoadSession();
        } else if (ctrl && event.key === 'z') {
            event.preventDefault();
            this.handleUndo();
        } else if (ctrl && event.key === 'y') {
            event.preventDefault();
            this.handleRedo();
        } else if (ctrl && event.key === 'a') {
            event.preventDefault();
            this.handleAddParameter();
        } else if (event.key === 'F1') {
            event.preventDefault();
            this.handleHelp();
        } else if (event.key === 'F11') {
            event.preventDefault();
            this.handleFullscreen();
        } else if (event.key === 'Delete' && this.selectedParameters.length > 0) {
            event.preventDefault();
            this.handleDeleteSelected();
        }
    }

    // Session Control Handlers
    handleNewSession() {
        this.eventBus?.emit('toolbar:newSession');
    }

    handleSaveSession() {
        this.eventBus?.emit('toolbar:saveSession');
    }

    handleLoadSession() {
        this.eventBus?.emit('toolbar:loadSession');
    }

    handleExport(format) {
        this.eventBus?.emit('toolbar:export', { format });
    }

    // Parameter Control Handlers
    handleAddParameter() {
        this.eventBus?.emit('toolbar:addParameter');
    }

    handleUndo() {
        if (this.undoStack.length > 0) {
            this.eventBus?.emit('toolbar:undo');
        }
    }

    handleRedo() {
        if (this.redoStack.length > 0) {
            this.eventBus?.emit('toolbar:redo');
        }
    }

    handleClearAll() {
        this.eventBus?.emit('toolbar:clearAll');
    }

    handleSelectAll() {
        this.eventBus?.emit('toolbar:selectAll');
    }

    handleDeleteSelected() {
        this.eventBus?.emit('toolbar:deleteSelected', {
            parameterIds: this.selectedParameters
        });
    }

    // View Control Handlers
    handleZoomIn() {
        this.eventBus?.emit('toolbar:zoomIn');
    }

    handleZoomOut() {
        this.eventBus?.emit('toolbar:zoomOut');
    }

    handleResetZoom() {
        this.eventBus?.emit('toolbar:resetZoom');
    }

    handleFullscreen() {
        this.eventBus?.emit('toolbar:fullscreen');
    }

    // Help Control Handlers
    handleSettings() {
        this.eventBus?.emit('toolbar:settings');
    }

    handleHelp() {
        this.eventBus?.emit('toolbar:help');
    }

    // Dropdown Management
    toggleDropdown(container) {
        const isOpen = container.classList.contains('open');
        this.closeAllDropdowns();

        if (!isOpen) {
            container.classList.add('open');
        }
    }

    closeDropdown(container) {
        container.classList.remove('open');
    }

    closeAllDropdowns() {
        const dropdowns = this.element.querySelectorAll('.dropdown.open');
        dropdowns.forEach(dropdown => dropdown.classList.remove('open'));
    }

    // Toolbar State Management
    toggleCollapse() {
        this.isCollapsed = !this.isCollapsed;
        this.element.classList.toggle('collapsed', this.isCollapsed);

        const icon = this.collapseButton.querySelector('.icon');
        icon.className = `icon icon-chevron-${this.isCollapsed ? 'down' : 'up'}`;

        this.eventBus?.emit('toolbar:collapse', { collapsed: this.isCollapsed });
    }

    updateUndoRedoState(undoStack, redoStack) {
        this.undoStack = undoStack;
        this.redoStack = redoStack;

        this.parameterControls.undoButton.disabled = undoStack.length === 0;
        this.parameterControls.redoButton.disabled = redoStack.length === 0;
    }

    updateSelectionState(selectedParameters) {
        this.selectedParameters = selectedParameters;
        const hasSelection = selectedParameters.length > 0;

        this.selectionActions.container.style.display = hasSelection ? 'flex' : 'none';

        if (hasSelection) {
            this.updateBulkCategorizeOptions();
        }
    }

    updateBulkCategorizeOptions() {
        const bulkButton = this.selectionActions.bulkCategorizeButton;
        const menu = bulkButton.querySelector('.dropdown-menu');

        if (menu && this.session) {
            menu.innerHTML = '';

            this.session.categories.forEach(category => {
                const menuItem = document.createElement('button');
                menuItem.type = 'button';
                menuItem.className = 'dropdown-item';
                menuItem.setAttribute('role', 'menuitem');
                menuItem.textContent = `Move to ${category.name}`;
                menuItem.addEventListener('click', () => {
                    this.eventBus?.emit('toolbar:bulkCategorize', {
                        parameterIds: this.selectedParameters,
                        categoryId: category.id
                    });
                    this.closeDropdown(bulkButton);
                });
                menu.appendChild(menuItem);
            });

            const uncategorizeItem = document.createElement('button');
            uncategorizeItem.type = 'button';
            uncategorizeItem.className = 'dropdown-item';
            uncategorizeItem.setAttribute('role', 'menuitem');
            uncategorizeItem.textContent = 'Remove from category';
            uncategorizeItem.addEventListener('click', () => {
                this.eventBus?.emit('toolbar:bulkCategorize', {
                    parameterIds: this.selectedParameters,
                    categoryId: null
                });
                this.closeDropdown(bulkButton);
            });
            menu.appendChild(uncategorizeItem);
        }
    }

    updateSessionState(session) {
        this.session = session;

        if (session && session.isDirty) {
            this.sessionControls.saveButton.classList.add('needs-save');
        } else {
            this.sessionControls.saveButton.classList.remove('needs-save');
        }
    }

    handleResize() {
        const width = window.innerWidth;

        if (width < 768 && !this.options.compact) {
            this.setCompactMode(true);
        } else if (width >= 768 && this.options.compact) {
            this.setCompactMode(false);
        }
    }

    setCompactMode(compact) {
        this.options.compact = compact;
        this.element.classList.toggle('compact', compact);

        const textElements = this.element.querySelectorAll('.btn-text');
        textElements.forEach(text => {
            text.style.display = compact ? 'none' : 'inline';
        });
    }

    destroy() {
        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }

        document.removeEventListener('keydown', this.handleKeyboardShortcuts);
        window.removeEventListener('resize', this.handleResize);

        this.element = null;
        this.eventBus = null;
    }
}