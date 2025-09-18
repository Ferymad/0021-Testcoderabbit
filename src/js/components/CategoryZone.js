export class CategoryZone {
    constructor(category, eventBus) {
        this.category = category;
        this.eventBus = eventBus;
        this.element = null;
        this.isDragOver = false;
        this.isHighlighted = false;
        this.parameterElements = new Map();
        this.dropIndicator = null;
    }

    createElement() {
        this.element = document.createElement('div');
        this.element.className = 'category-zone';
        this.element.setAttribute('data-category-id', this.category.id);
        this.element.setAttribute('role', 'region');
        this.element.setAttribute('aria-label', `${this.category.name} category drop zone`);
        this.element.setAttribute('aria-describedby', `${this.category.id}-description`);

        this.createStructure();
        this.updateStyles();
        this.updatePosition();
        this.attachEventListeners();

        return this.element;
    }

    createStructure() {
        this.element.innerHTML = '';

        const header = document.createElement('div');
        header.className = 'category-header';

        const title = document.createElement('h3');
        title.className = 'category-title';
        title.textContent = this.category.name;
        title.id = `${this.category.id}-title`;

        const description = document.createElement('p');
        description.className = 'category-description';
        description.textContent = this.category.description;
        description.id = `${this.category.id}-description`;

        const count = document.createElement('span');
        count.className = 'parameter-count';
        count.textContent = `${this.category.parameters?.length || 0}`;
        count.setAttribute('aria-label', `${this.category.parameters?.length || 0} parameters`);

        header.appendChild(title);
        header.appendChild(description);
        header.appendChild(count);

        const dropArea = document.createElement('div');
        dropArea.className = 'drop-area';
        dropArea.setAttribute('role', 'button');
        dropArea.setAttribute('aria-label', `Drop parameters in ${this.category.name}`);

        const parametersContainer = document.createElement('div');
        parametersContainer.className = 'parameters-container';

        const placeholder = document.createElement('div');
        placeholder.className = 'drop-placeholder';
        placeholder.textContent = 'Drop parameters here';
        placeholder.setAttribute('aria-hidden', 'true');

        dropArea.appendChild(parametersContainer);
        dropArea.appendChild(placeholder);

        this.element.appendChild(header);
        this.element.appendChild(dropArea);

        this.parametersContainer = parametersContainer;
        this.placeholder = placeholder;
        this.dropArea = dropArea;
    }

    updateStyles() {
        if (!this.element) return;

        const style = this.category.getDropZoneStyle();
        Object.assign(this.element.style, style);

        this.element.classList.toggle('drag-over', this.isDragOver);
        this.element.classList.toggle('highlighted', this.isHighlighted);
        this.element.classList.toggle('has-parameters', this.getParameterCount() > 0);
        this.element.classList.toggle('empty', this.getParameterCount() === 0);

        this.element.style.setProperty('--category-color', this.category.color);

        if (this.isDragOver) {
            const highlightStyle = this.category.getHighlightStyle();
            Object.assign(this.element.style, highlightStyle);
        }

        this.updateParameterCount();
    }

    updatePosition() {
        if (!this.element || !this.category.position) return;

        this.element.style.left = `${this.category.position.x}px`;
        this.element.style.top = `${this.category.position.y}px`;
    }

    updateParameterCount() {
        const countElement = this.element.querySelector('.parameter-count');
        if (countElement) {
            const count = this.getParameterCount();
            countElement.textContent = count;
            countElement.setAttribute('aria-label', `${count} parameters`);
        }

        if (this.placeholder) {
            this.placeholder.style.display = this.getParameterCount() > 0 ? 'none' : 'block';
        }
    }

    attachEventListeners() {
        if (!this.element) return;

        this.element.addEventListener('dragover', this.handleDragOver.bind(this));
        this.element.addEventListener('dragenter', this.handleDragEnter.bind(this));
        this.element.addEventListener('dragleave', this.handleDragLeave.bind(this));
        this.element.addEventListener('drop', this.handleDrop.bind(this));

        this.element.addEventListener('click', this.handleClick.bind(this));
        this.element.addEventListener('dblclick', this.handleDoubleClick.bind(this));
        this.element.addEventListener('keydown', this.handleKeyDown.bind(this));
        this.element.addEventListener('contextmenu', this.handleContextMenu.bind(this));

        this.element.addEventListener('mouseenter', () => {
            this.element.classList.add('hover');
        });

        this.element.addEventListener('mouseleave', () => {
            this.element.classList.remove('hover');
        });
    }

    handleDragOver(event) {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';

        const parameterId = event.dataTransfer.getData('text/plain');
        if (this.canAcceptParameter(parameterId)) {
            this.showDropIndicator(event);
        }
    }

    handleDragEnter(event) {
        event.preventDefault();

        const parameterId = event.dataTransfer.getData('text/plain');
        if (this.canAcceptParameter(parameterId)) {
            this.isDragOver = true;
            this.updateStyles();

            this.eventBus?.emit('category:dragEnter', {
                category: this.category,
                element: this.element,
                parameterId: parameterId
            });
        }
    }

    handleDragLeave(event) {
        if (!this.element.contains(event.relatedTarget)) {
            this.isDragOver = false;
            this.updateStyles();
            this.hideDropIndicator();

            this.eventBus?.emit('category:dragLeave', {
                category: this.category,
                element: this.element
            });
        }
    }

    handleDrop(event) {
        event.preventDefault();
        this.isDragOver = false;
        this.updateStyles();
        this.hideDropIndicator();

        const parameterId = event.dataTransfer.getData('text/plain');
        const parameterData = event.dataTransfer.getData('application/json');

        if (!this.canAcceptParameter(parameterId)) {
            return;
        }

        try {
            const parameter = parameterData ? JSON.parse(parameterData) : { id: parameterId };

            this.eventBus?.emit('category:drop', {
                category: this.category,
                parameter: parameter,
                element: this.element,
                dropPosition: this.getDropPosition(event)
            });

        } catch (error) {
            console.error('Failed to parse parameter data:', error);
        }
    }

    handleClick(event) {
        if (event.target === this.element || event.target === this.dropArea) {
            this.eventBus?.emit('category:click', {
                category: this.category,
                element: this.element,
                event: event
            });
        }
    }

    handleDoubleClick(event) {
        event.preventDefault();

        this.eventBus?.emit('category:doubleClick', {
            category: this.category,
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
                this.eventBus?.emit('category:delete', {
                    category: this.category,
                    element: this.element
                });
                break;
        }
    }

    handleContextMenu(event) {
        event.preventDefault();

        this.eventBus?.emit('category:contextMenu', {
            category: this.category,
            element: this.element,
            position: { x: event.clientX, y: event.clientY },
            event: event
        });
    }

    canAcceptParameter(parameterId) {
        if (!parameterId) return false;

        if (this.category.dropZoneConfig.maxParameters &&
            this.getParameterCount() >= this.category.dropZoneConfig.maxParameters) {
            return false;
        }

        return this.category.dropZoneConfig.acceptedTypes.includes('parameter');
    }

    getDropPosition(event) {
        const rect = this.dropArea.getBoundingClientRect();
        return {
            x: event.clientX - rect.left,
            y: event.clientY - rect.top
        };
    }

    showDropIndicator(event) {
        if (!this.dropIndicator) {
            this.dropIndicator = document.createElement('div');
            this.dropIndicator.className = 'drop-indicator';
            this.dropArea.appendChild(this.dropIndicator);
        }

        const position = this.getDropPosition(event);
        this.dropIndicator.style.left = `${position.x - 10}px`;
        this.dropIndicator.style.top = `${position.y - 10}px`;
        this.dropIndicator.style.display = 'block';
    }

    hideDropIndicator() {
        if (this.dropIndicator) {
            this.dropIndicator.style.display = 'none';
        }
    }

    addParameter(parameter, element = null) {
        if (!this.category.parameters) {
            this.category.parameters = [];
        }

        if (!this.category.hasParameter(parameter.id)) {
            this.category.addParameter(parameter);
        }

        if (element) {
            this.parameterElements.set(parameter.id, element);
        }

        this.updateStyles();

        this.eventBus?.emit('category:parameterAdded', {
            category: this.category,
            parameter: parameter,
            element: this.element
        });
    }

    removeParameter(parameterId) {
        if (this.category.hasParameter(parameterId)) {
            this.category.removeParameter(parameterId);
        }

        this.parameterElements.delete(parameterId);
        this.updateStyles();

        this.eventBus?.emit('category:parameterRemoved', {
            category: this.category,
            parameterId: parameterId,
            element: this.element
        });
    }

    getParameterCount() {
        return this.category.parameters?.length || 0;
    }

    updateCategory(newCategory) {
        const oldCategory = { ...this.category };
        this.category = { ...this.category, ...newCategory };

        this.createStructure();
        this.updateStyles();
        this.updatePosition();

        this.eventBus?.emit('category:update', {
            category: this.category,
            oldCategory: oldCategory,
            element: this.element
        });
    }

    highlight(color = null) {
        this.isHighlighted = true;
        this.updateStyles();

        if (color) {
            this.element.style.borderColor = color;
            this.element.style.backgroundColor = `${color}20`;
        }

        setTimeout(() => {
            this.isHighlighted = false;
            this.updateStyles();
            if (color) {
                this.element.style.borderColor = '';
                this.element.style.backgroundColor = '';
            }
        }, 2000);
    }

    flash() {
        this.element.classList.add('flash');

        setTimeout(() => {
            this.element.classList.remove('flash');
        }, 600);
    }

    setActive(isActive) {
        this.category.setActive(isActive);
        this.element.classList.toggle('inactive', !isActive);
        this.element.setAttribute('aria-disabled', !isActive);
    }

    moveTo(x, y) {
        this.category.updatePosition(x, y);
        this.updatePosition();

        this.eventBus?.emit('category:move', {
            category: this.category,
            position: { x, y },
            element: this.element
        });
    }

    resize(width, height) {
        this.category.updateDropZoneConfig({ width, height });
        this.updateStyles();

        this.eventBus?.emit('category:resize', {
            category: this.category,
            size: { width, height },
            element: this.element
        });
    }

    focus() {
        if (this.element) {
            this.element.focus();
        }
    }

    destroy() {
        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }

        this.eventBus?.emit('category:destroy', {
            category: this.category,
            element: this.element
        });

        this.parameterElements.clear();
        this.element = null;
        this.eventBus = null;
        this.category = null;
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