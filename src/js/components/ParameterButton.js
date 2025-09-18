export class ParameterButton {
    constructor(parameter, eventBus) {
        this.parameter = parameter;
        this.eventBus = eventBus;
        this.element = null;
        this.isDragging = false;
        this.startPosition = { x: 0, y: 0 };
        this.currentPosition = { x: 0, y: 0 };
        this.isSelected = false;
        this.dragOffset = { x: 0, y: 0 };
    }

    createElement() {
        this.element = document.createElement('div');
        this.element.className = 'parameter-button';
        this.element.draggable = true;
        this.element.setAttribute('data-parameter-id', this.parameter.id);
        this.element.setAttribute('role', 'button');
        this.element.setAttribute('tabindex', '0');
        this.element.setAttribute('aria-label', `Parameter: ${this.getDisplayText()}`);

        this.updateContent();
        this.updatePosition();
        this.updateStyles();
        this.attachEventListeners();

        return this.element;
    }

    updateContent() {
        if (!this.element) return;

        this.element.innerHTML = '';

        if (this.parameter.type === 'image' && this.parameter.imageUrl) {
            const img = document.createElement('img');
            img.src = this.parameter.imageUrl;
            img.alt = this.parameter.text || 'Parameter image';
            img.className = 'parameter-image';
            img.draggable = false;
            this.element.appendChild(img);

            if (this.parameter.text) {
                const textSpan = document.createElement('span');
                textSpan.className = 'parameter-text';
                textSpan.textContent = this.parameter.text;
                this.element.appendChild(textSpan);
            }
        } else {
            const textSpan = document.createElement('span');
            textSpan.className = 'parameter-text';
            textSpan.textContent = this.getDisplayText();
            this.element.appendChild(textSpan);
        }

        if (this.parameter.categoryId) {
            const categoryIndicator = document.createElement('div');
            categoryIndicator.className = 'category-indicator';
            categoryIndicator.setAttribute('data-category', this.parameter.categoryId);
            this.element.appendChild(categoryIndicator);
        }
    }

    getDisplayText() {
        if (this.parameter.text && this.parameter.text.length > 30) {
            return this.parameter.text.substring(0, 27) + '...';
        }
        return this.parameter.text || 'Untitled Parameter';
    }

    updatePosition() {
        if (!this.element || !this.parameter.position) return;

        this.currentPosition = { ...this.parameter.position };
        this.element.style.left = `${this.currentPosition.x}px`;
        this.element.style.top = `${this.currentPosition.y}px`;
    }

    updateStyles() {
        if (!this.element) return;

        this.element.classList.toggle('selected', this.isSelected);
        this.element.classList.toggle('dragging', this.isDragging);
        this.element.classList.toggle('categorized', !!this.parameter.categoryId);
        this.element.classList.toggle('image-parameter', this.parameter.type === 'image');
    }

    attachEventListeners() {
        if (!this.element) return;

        this.element.addEventListener('dragstart', this.handleDragStart.bind(this));
        this.element.addEventListener('dragend', this.handleDragEnd.bind(this));
        this.element.addEventListener('click', this.handleClick.bind(this));
        this.element.addEventListener('dblclick', this.handleDoubleClick.bind(this));
        this.element.addEventListener('keydown', this.handleKeyDown.bind(this));
        this.element.addEventListener('mousedown', this.handleMouseDown.bind(this));
        this.element.addEventListener('contextmenu', this.handleContextMenu.bind(this));

        this.element.addEventListener('mouseenter', () => {
            this.element.classList.add('hover');
        });

        this.element.addEventListener('mouseleave', () => {
            this.element.classList.remove('hover');
        });
    }

    handleDragStart(event) {
        this.isDragging = true;
        this.startPosition = { ...this.currentPosition };

        const rect = this.element.getBoundingClientRect();
        this.dragOffset = {
            x: event.clientX - rect.left,
            y: event.clientY - rect.top
        };

        event.dataTransfer.setData('text/plain', this.parameter.id);
        event.dataTransfer.setData('application/json', JSON.stringify(this.parameter));
        event.dataTransfer.effectAllowed = 'move';

        this.element.classList.add('dragging');

        this.eventBus?.emit('parameter:dragStart', {
            parameter: this.parameter,
            element: this.element,
            startPosition: this.startPosition,
            dragOffset: this.dragOffset
        });

        this.addDragStyles();
    }

    handleDragEnd(event) {
        this.isDragging = false;
        this.element.classList.remove('dragging');

        this.eventBus?.emit('parameter:dragEnd', {
            parameter: this.parameter,
            element: this.element,
            startPosition: this.startPosition,
            endPosition: this.currentPosition
        });

        this.removeDragStyles();
    }

    handleClick(event) {
        event.stopPropagation();

        if (event.ctrlKey || event.metaKey) {
            this.toggleSelection();
        } else {
            this.select();
        }

        this.eventBus?.emit('parameter:click', {
            parameter: this.parameter,
            element: this.element,
            isSelected: this.isSelected,
            event: event
        });
    }

    handleDoubleClick(event) {
        event.stopPropagation();
        event.preventDefault();

        this.eventBus?.emit('parameter:doubleClick', {
            parameter: this.parameter,
            element: this.element,
            event: event
        });
    }

    handleKeyDown(event) {
        switch (event.key) {
            case 'Enter':
            case ' ':
                event.preventDefault();
                this.handleClick(event);
                break;

            case 'Delete':
            case 'Backspace':
                event.preventDefault();
                this.eventBus?.emit('parameter:delete', {
                    parameter: this.parameter,
                    element: this.element
                });
                break;

            case 'ArrowUp':
                event.preventDefault();
                this.moveBy(0, -10);
                break;

            case 'ArrowDown':
                event.preventDefault();
                this.moveBy(0, 10);
                break;

            case 'ArrowLeft':
                event.preventDefault();
                this.moveBy(-10, 0);
                break;

            case 'ArrowRight':
                event.preventDefault();
                this.moveBy(10, 0);
                break;

            case 'Escape':
                this.deselect();
                this.element.blur();
                break;
        }

        this.eventBus?.emit('parameter:keyDown', {
            parameter: this.parameter,
            element: this.element,
            key: event.key,
            event: event
        });
    }

    handleMouseDown(event) {
        this.eventBus?.emit('parameter:mouseDown', {
            parameter: this.parameter,
            element: this.element,
            event: event
        });
    }

    handleContextMenu(event) {
        event.preventDefault();

        this.eventBus?.emit('parameter:contextMenu', {
            parameter: this.parameter,
            element: this.element,
            position: { x: event.clientX, y: event.clientY },
            event: event
        });
    }

    select() {
        this.isSelected = true;
        this.updateStyles();
        this.element.setAttribute('aria-selected', 'true');
    }

    deselect() {
        this.isSelected = false;
        this.updateStyles();
        this.element.setAttribute('aria-selected', 'false');
    }

    toggleSelection() {
        if (this.isSelected) {
            this.deselect();
        } else {
            this.select();
        }
    }

    moveBy(deltaX, deltaY) {
        const newPosition = {
            x: Math.max(0, this.currentPosition.x + deltaX),
            y: Math.max(0, this.currentPosition.y + deltaY)
        };

        this.moveTo(newPosition.x, newPosition.y);
    }

    moveTo(x, y) {
        const newPosition = { x: Math.max(0, x), y: Math.max(0, y) };

        this.currentPosition = newPosition;
        this.parameter.position = newPosition;

        this.updatePosition();

        this.eventBus?.emit('parameter:move', {
            parameter: this.parameter,
            element: this.element,
            position: newPosition
        });
    }

    updateParameter(newParameter) {
        const oldParameter = { ...this.parameter };
        this.parameter = { ...this.parameter, ...newParameter };

        this.updateContent();
        this.updatePosition();
        this.updateStyles();

        this.element.setAttribute('aria-label', `Parameter: ${this.getDisplayText()}`);

        this.eventBus?.emit('parameter:update', {
            parameter: this.parameter,
            oldParameter: oldParameter,
            element: this.element
        });
    }

    addDragStyles() {
        if (!this.element) return;

        this.element.style.opacity = '0.8';
        this.element.style.transform = 'scale(1.05) rotate(2deg)';
        this.element.style.zIndex = '1000';
        this.element.style.filter = 'drop-shadow(0 8px 16px rgba(0, 0, 0, 0.3))';
    }

    removeDragStyles() {
        if (!this.element) return;

        this.element.style.opacity = '';
        this.element.style.transform = '';
        this.element.style.zIndex = '';
        this.element.style.filter = '';
    }

    setCategory(categoryId) {
        this.parameter.categoryId = categoryId;
        this.updateContent();
        this.updateStyles();
    }

    highlight(color = '#007AFF') {
        if (!this.element) return;

        this.element.style.outline = `2px solid ${color}`;
        this.element.style.outlineOffset = '2px';

        setTimeout(() => {
            if (this.element) {
                this.element.style.outline = '';
                this.element.style.outlineOffset = '';
            }
        }, 2000);
    }

    flash() {
        if (!this.element) return;

        this.element.classList.add('flash');

        setTimeout(() => {
            if (this.element) {
                this.element.classList.remove('flash');
            }
        }, 600);
    }

    focus() {
        if (this.element) {
            this.element.focus();
        }
    }

    blur() {
        if (this.element) {
            this.element.blur();
        }
    }

    destroy() {
        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }

        this.eventBus?.emit('parameter:destroy', {
            parameter: this.parameter,
            element: this.element
        });

        this.element = null;
        this.eventBus = null;
        this.parameter = null;
    }

    getElement() {
        return this.element;
    }

    getBoundingRect() {
        return this.element ? this.element.getBoundingClientRect() : null;
    }

    isVisible() {
        if (!this.element) return false;

        const rect = this.getBoundingRect();
        return rect.width > 0 && rect.height > 0;
    }
}