export class DragDropHandler {
    constructor(eventBus, options = {}) {
        this.eventBus = eventBus;
        this.options = {
            enableVisualFeedback: true,
            enableSnapToGrid: false,
            gridSize: 20,
            highlightDropZones: true,
            ghostOpacity: 0.5,
            dragThreshold: 5,
            ...options
        };

        this.isDragging = false;
        this.currentDragElement = null;
        this.currentDragData = null;
        this.dragStartPosition = { x: 0, y: 0 };
        this.dragOffset = { x: 0, y: 0 };
        this.dropZones = new Map();
        this.dragGhost = null;
        this.dropIndicators = [];
        this.validDropZones = [];
        this.lastValidDropZone = null;

        this.bindMethods();
        this.initializeGlobalEventListeners();
    }

    bindMethods() {
        this.handleDragStart = this.handleDragStart.bind(this);
        this.handleDragOver = this.handleDragOver.bind(this);
        this.handleDragEnter = this.handleDragEnter.bind(this);
        this.handleDragLeave = this.handleDragLeave.bind(this);
        this.handleDrop = this.handleDrop.bind(this);
        this.handleDragEnd = this.handleDragEnd.bind(this);
        this.handleMouseMove = this.handleMouseMove.bind(this);
    }

    initializeGlobalEventListeners() {
        document.addEventListener('dragstart', this.handleDragStart);
        document.addEventListener('dragover', this.handleDragOver);
        document.addEventListener('dragenter', this.handleDragEnter);
        document.addEventListener('dragleave', this.handleDragLeave);
        document.addEventListener('drop', this.handleDrop);
        document.addEventListener('dragend', this.handleDragEnd);
        document.addEventListener('mousemove', this.handleMouseMove);
    }

    registerDropZone(element, config = {}) {
        if (!element) return;

        const dropZoneConfig = {
            acceptedTypes: ['parameter'],
            categoryId: null,
            onDragEnter: null,
            onDragLeave: null,
            onDrop: null,
            highlightClass: 'drag-over',
            validClass: 'valid-drop-zone',
            invalidClass: 'invalid-drop-zone',
            ...config
        };

        this.dropZones.set(element, dropZoneConfig);

        element.addEventListener('dragover', (e) => this.handleDropZoneDragOver(e, element));
        element.addEventListener('dragenter', (e) => this.handleDropZoneDragEnter(e, element));
        element.addEventListener('dragleave', (e) => this.handleDropZoneDragLeave(e, element));
        element.addEventListener('drop', (e) => this.handleDropZoneDrop(e, element));
    }

    unregisterDropZone(element) {
        if (this.dropZones.has(element)) {
            this.dropZones.delete(element);
            this.removeDropZoneHighlight(element);
        }
    }

    handleDragStart(event) {
        const target = event.target.closest('[draggable="true"]');
        if (!target) return;

        this.isDragging = true;
        this.currentDragElement = target;

        const parameterId = target.getAttribute('data-parameter-id');
        if (parameterId) {
            this.currentDragData = {
                type: 'parameter',
                id: parameterId,
                element: target
            };

            event.dataTransfer.setData('text/plain', parameterId);
            event.dataTransfer.setData('application/x-parameter', JSON.stringify(this.currentDragData));
            event.dataTransfer.effectAllowed = 'move';

            this.calculateDragOffset(event);
            this.createDragGhost(target);
            this.applyDragStyles(target);
            this.showValidDropZones();

            this.eventBus?.emit('dragDrop:start', {
                type: 'parameter',
                id: parameterId,
                element: target,
                position: this.dragStartPosition,
                offset: this.dragOffset
            });
        }
    }

    handleDragOver(event) {
        if (!this.isDragging) return;

        event.preventDefault();

        if (this.options.enableVisualFeedback) {
            this.updateDragGhost(event);
        }
    }

    handleDragEnter(event) {
        if (!this.isDragging) return;
        event.preventDefault();
    }

    handleDragLeave(event) {
        if (!this.isDragging) return;

        if (!event.relatedTarget || !document.contains(event.relatedTarget)) {
            this.clearDropZoneHighlights();
        }
    }

    handleDrop(event) {
        if (!this.isDragging) return;

        event.preventDefault();

        const dropZone = this.findDropZoneFromEvent(event);
        if (dropZone && this.isValidDropZone(dropZone, this.currentDragData)) {
            this.handleSuccessfulDrop(event, dropZone);
        } else {
            this.handleFailedDrop(event);
        }
    }

    handleDragEnd(event) {
        if (!this.isDragging) return;

        this.cleanup();

        this.eventBus?.emit('dragDrop:end', {
            type: this.currentDragData?.type,
            id: this.currentDragData?.id,
            element: this.currentDragElement,
            success: event.dataTransfer.dropEffect !== 'none'
        });
    }

    handleDropZoneDragOver(event, dropZone) {
        if (!this.isDragging) return;

        event.preventDefault();

        if (this.isValidDropZone(dropZone, this.currentDragData)) {
            event.dataTransfer.dropEffect = 'move';
            this.showDropIndicator(event, dropZone);
        } else {
            event.dataTransfer.dropEffect = 'none';
        }
    }

    handleDropZoneDragEnter(event, dropZone) {
        if (!this.isDragging) return;

        event.preventDefault();

        if (this.isValidDropZone(dropZone, this.currentDragData)) {
            this.addDropZoneHighlight(dropZone);
            this.lastValidDropZone = dropZone;

            const config = this.dropZones.get(dropZone);
            if (config?.onDragEnter) {
                config.onDragEnter(event, this.currentDragData);
            }

            this.eventBus?.emit('dragDrop:enterDropZone', {
                dropZone: dropZone,
                dragData: this.currentDragData,
                event: event
            });
        }
    }

    handleDropZoneDragLeave(event, dropZone) {
        if (!this.isDragging) return;

        if (!dropZone.contains(event.relatedTarget)) {
            this.removeDropZoneHighlight(dropZone);
            this.hideDropIndicator(dropZone);

            if (this.lastValidDropZone === dropZone) {
                this.lastValidDropZone = null;
            }

            const config = this.dropZones.get(dropZone);
            if (config?.onDragLeave) {
                config.onDragLeave(event, this.currentDragData);
            }

            this.eventBus?.emit('dragDrop:leaveDropZone', {
                dropZone: dropZone,
                dragData: this.currentDragData,
                event: event
            });
        }
    }

    handleDropZoneDrop(event, dropZone) {
        if (!this.isDragging) return;

        event.preventDefault();
        event.stopPropagation();

        if (this.isValidDropZone(dropZone, this.currentDragData)) {
            this.handleSuccessfulDrop(event, dropZone);
        }
    }

    handleSuccessfulDrop(event, dropZone) {
        const dropPosition = this.calculateDropPosition(event, dropZone);
        const snappedPosition = this.options.enableSnapToGrid
            ? this.snapToGrid(dropPosition)
            : dropPosition;

        const config = this.dropZones.get(dropZone);
        if (config?.onDrop) {
            config.onDrop(event, this.currentDragData, snappedPosition);
        }

        this.eventBus?.emit('dragDrop:success', {
            dropZone: dropZone,
            dragData: this.currentDragData,
            position: snappedPosition,
            originalPosition: this.dragStartPosition,
            event: event
        });

        this.showDropSuccess(dropZone);
    }

    handleFailedDrop(event) {
        this.animateSnapBack();

        this.eventBus?.emit('dragDrop:failed', {
            dragData: this.currentDragData,
            position: { x: event.clientX, y: event.clientY },
            event: event
        });
    }

    calculateDragOffset(event) {
        const rect = this.currentDragElement.getBoundingClientRect();
        this.dragOffset = {
            x: event.clientX - rect.left,
            y: event.clientY - rect.top
        };

        this.dragStartPosition = {
            x: rect.left,
            y: rect.top
        };
    }

    createDragGhost(element) {
        if (!this.options.enableVisualFeedback) return;

        this.dragGhost = element.cloneNode(true);
        this.dragGhost.className = `${element.className} drag-ghost`;
        this.dragGhost.style.position = 'fixed';
        this.dragGhost.style.pointerEvents = 'none';
        this.dragGhost.style.opacity = this.options.ghostOpacity;
        this.dragGhost.style.transform = 'scale(0.9) rotate(5deg)';
        this.dragGhost.style.zIndex = '10000';
        this.dragGhost.style.transition = 'none';

        document.body.appendChild(this.dragGhost);
    }

    updateDragGhost(event) {
        if (!this.dragGhost) return;

        const x = event.clientX - this.dragOffset.x;
        const y = event.clientY - this.dragOffset.y;

        this.dragGhost.style.left = `${x}px`;
        this.dragGhost.style.top = `${y}px`;
    }

    applyDragStyles(element) {
        element.classList.add('dragging');
        element.style.opacity = '0.3';
    }

    removeDragStyles(element) {
        element.classList.remove('dragging');
        element.style.opacity = '';
    }

    showValidDropZones() {
        if (!this.options.highlightDropZones) return;

        this.validDropZones = [];
        this.dropZones.forEach((config, dropZone) => {
            if (this.isValidDropZone(dropZone, this.currentDragData)) {
                dropZone.classList.add(config.validClass || 'valid-drop-zone');
                this.validDropZones.push(dropZone);
            } else {
                dropZone.classList.add(config.invalidClass || 'invalid-drop-zone');
            }
        });
    }

    hideValidDropZones() {
        this.dropZones.forEach((config, dropZone) => {
            dropZone.classList.remove(config.validClass || 'valid-drop-zone');
            dropZone.classList.remove(config.invalidClass || 'invalid-drop-zone');
        });
        this.validDropZones = [];
    }

    addDropZoneHighlight(dropZone) {
        const config = this.dropZones.get(dropZone);
        if (config?.highlightClass) {
            dropZone.classList.add(config.highlightClass);
        }
    }

    removeDropZoneHighlight(dropZone) {
        const config = this.dropZones.get(dropZone);
        if (config?.highlightClass) {
            dropZone.classList.remove(config.highlightClass);
        }
    }

    clearDropZoneHighlights() {
        this.dropZones.forEach((config, dropZone) => {
            this.removeDropZoneHighlight(dropZone);
        });
    }

    showDropIndicator(event, dropZone) {
        this.hideDropIndicator(dropZone);

        const indicator = document.createElement('div');
        indicator.className = 'drop-indicator';
        indicator.style.position = 'absolute';
        indicator.style.pointerEvents = 'none';
        indicator.style.backgroundColor = '#007AFF';
        indicator.style.borderRadius = '50%';
        indicator.style.width = '8px';
        indicator.style.height = '8px';
        indicator.style.zIndex = '9999';

        const dropPosition = this.calculateDropPosition(event, dropZone);
        const snappedPosition = this.options.enableSnapToGrid
            ? this.snapToGrid(dropPosition)
            : dropPosition;

        indicator.style.left = `${snappedPosition.x - 4}px`;
        indicator.style.top = `${snappedPosition.y - 4}px`;

        dropZone.appendChild(indicator);
        indicator.setAttribute('data-drop-indicator', 'true');
    }

    hideDropIndicator(dropZone) {
        const indicators = dropZone.querySelectorAll('[data-drop-indicator="true"]');
        indicators.forEach(indicator => indicator.remove());
    }

    calculateDropPosition(event, dropZone) {
        const rect = dropZone.getBoundingClientRect();
        return {
            x: event.clientX - rect.left,
            y: event.clientY - rect.top
        };
    }

    snapToGrid(position) {
        if (!this.options.enableSnapToGrid) return position;

        const gridSize = this.options.gridSize;
        return {
            x: Math.round(position.x / gridSize) * gridSize,
            y: Math.round(position.y / gridSize) * gridSize
        };
    }

    isValidDropZone(dropZone, dragData) {
        if (!dragData || !dropZone) return false;

        const config = this.dropZones.get(dropZone);
        if (!config) return false;

        return config.acceptedTypes.includes(dragData.type);
    }

    findDropZoneFromEvent(event) {
        let element = event.target;
        while (element && element !== document.body) {
            if (this.dropZones.has(element)) {
                return element;
            }
            element = element.parentElement;
        }
        return null;
    }

    showDropSuccess(dropZone) {
        const successIndicator = document.createElement('div');
        successIndicator.className = 'drop-success-indicator';
        successIndicator.style.position = 'absolute';
        successIndicator.style.top = '50%';
        successIndicator.style.left = '50%';
        successIndicator.style.transform = 'translate(-50%, -50%)';
        successIndicator.style.backgroundColor = '#34C759';
        successIndicator.style.color = 'white';
        successIndicator.style.padding = '8px 16px';
        successIndicator.style.borderRadius = '20px';
        successIndicator.style.fontSize = '14px';
        successIndicator.style.fontWeight = 'bold';
        successIndicator.style.zIndex = '10001';
        successIndicator.style.pointerEvents = 'none';
        successIndicator.textContent = '✓ Dropped';

        dropZone.style.position = 'relative';
        dropZone.appendChild(successIndicator);

        setTimeout(() => {
            successIndicator.remove();
        }, 1500);
    }

    animateSnapBack() {
        if (!this.currentDragElement) return;

        const element = this.currentDragElement;
        const startRect = element.getBoundingClientRect();
        const targetRect = this.dragStartPosition;

        element.style.transition = 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
        element.style.transform = `translate(${targetRect.x - startRect.x}px, ${targetRect.y - startRect.y}px)`;

        setTimeout(() => {
            element.style.transition = '';
            element.style.transform = '';
        }, 300);
    }

    handleMouseMove(event) {
        if (!this.isDragging) return;

        this.updateDragGhost(event);
    }

    cleanup() {
        this.isDragging = false;
        this.currentDragData = null;

        if (this.currentDragElement) {
            this.removeDragStyles(this.currentDragElement);
            this.currentDragElement = null;
        }

        if (this.dragGhost) {
            this.dragGhost.remove();
            this.dragGhost = null;
        }

        this.clearDropZoneHighlights();
        this.hideValidDropZones();

        this.dropIndicators.forEach(indicator => indicator.remove());
        this.dropIndicators = [];

        this.lastValidDropZone = null;
    }

    setOption(key, value) {
        this.options[key] = value;
    }

    getOption(key) {
        return this.options[key];
    }

    enable() {
        this.options.enabled = true;
    }

    disable() {
        this.options.enabled = false;
        this.cleanup();
    }

    isEnabled() {
        return this.options.enabled !== false;
    }

    destroy() {
        this.cleanup();

        document.removeEventListener('dragstart', this.handleDragStart);
        document.removeEventListener('dragover', this.handleDragOver);
        document.removeEventListener('dragenter', this.handleDragEnter);
        document.removeEventListener('dragleave', this.handleDragLeave);
        document.removeEventListener('drop', this.handleDrop);
        document.removeEventListener('dragend', this.handleDragEnd);
        document.removeEventListener('mousemove', this.handleMouseMove);

        this.dropZones.clear();
        this.eventBus = null;
    }

    getDropZones() {
        return Array.from(this.dropZones.keys());
    }

    getDropZoneConfig(dropZone) {
        return this.dropZones.get(dropZone);
    }

    isDragInProgress() {
        return this.isDragging;
    }

    getCurrentDragData() {
        return this.currentDragData;
    }
}