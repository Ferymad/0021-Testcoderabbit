import { ValidationService } from '../services/ValidationService.js';

export class ParameterForm {
    constructor(eventBus, options = {}) {
        this.eventBus = eventBus;
        this.options = {
            mode: 'create', // 'create' or 'edit'
            allowImageUpload: true,
            maxTextLength: 200,
            maxImageSize: 2 * 1024 * 1024, // 2MB
            ...options
        };
        this.element = null;
        this.isVisible = false;
        this.currentParameter = null;
        this.formData = this.getInitialFormData();
        this.imagePreview = null;
    }

    getInitialFormData() {
        return {
            id: null,
            text: '',
            type: 'text',
            imageUrl: null,
            imageFile: null,
            categoryId: null,
            position: { x: 100, y: 100 }
        };
    }

    createElement() {
        this.element = document.createElement('div');
        this.element.className = 'parameter-form-modal';
        this.element.setAttribute('role', 'dialog');
        this.element.setAttribute('aria-modal', 'true');
        this.element.setAttribute('aria-labelledby', 'parameter-form-title');
        this.element.style.display = 'none';

        this.createModalStructure();
        this.attachEventListeners();

        return this.element;
    }

    createModalStructure() {
        this.element.innerHTML = '';

        const backdrop = document.createElement('div');
        backdrop.className = 'modal-backdrop';

        const modal = document.createElement('div');
        modal.className = 'modal-content';

        const header = this.createHeader();
        const form = this.createForm();
        const actions = this.createActions();

        modal.appendChild(header);
        modal.appendChild(form);
        modal.appendChild(actions);

        backdrop.appendChild(modal);
        this.element.appendChild(backdrop);

        this.backdrop = backdrop;
        this.modal = modal;
        this.form = form;
    }

    createHeader() {
        const header = document.createElement('div');
        header.className = 'modal-header';

        const title = document.createElement('h2');
        title.id = 'parameter-form-title';
        title.className = 'modal-title';
        title.textContent = this.options.mode === 'create' ? 'Add Parameter' : 'Edit Parameter';

        const closeButton = document.createElement('button');
        closeButton.type = 'button';
        closeButton.className = 'close-button';
        closeButton.setAttribute('aria-label', 'Close dialog');
        closeButton.innerHTML = '×';
        closeButton.addEventListener('click', () => this.hide());

        header.appendChild(title);
        header.appendChild(closeButton);

        this.titleElement = title;
        this.closeButton = closeButton;

        return header;
    }

    createForm() {
        const form = document.createElement('form');
        form.className = 'parameter-form';
        form.setAttribute('novalidate', '');

        const typeSection = this.createTypeSection();
        const contentSection = this.createContentSection();
        const positionSection = this.createPositionSection();
        const categorySection = this.createCategorySection();

        form.appendChild(typeSection);
        form.appendChild(contentSection);
        form.appendChild(positionSection);
        form.appendChild(categorySection);

        form.addEventListener('submit', this.handleSubmit.bind(this));

        return form;
    }

    createTypeSection() {
        const section = document.createElement('div');
        section.className = 'form-section';

        const label = document.createElement('label');
        label.className = 'form-label';
        label.textContent = 'Parameter Type';

        const typeSelect = document.createElement('select');
        typeSelect.name = 'type';
        typeSelect.className = 'form-select';
        typeSelect.setAttribute('aria-describedby', 'type-help');

        const textOption = document.createElement('option');
        textOption.value = 'text';
        textOption.textContent = 'Text';

        const imageOption = document.createElement('option');
        imageOption.value = 'image';
        imageOption.textContent = 'Image';

        typeSelect.appendChild(textOption);
        if (this.options.allowImageUpload) {
            typeSelect.appendChild(imageOption);
        }

        const helpText = document.createElement('small');
        helpText.id = 'type-help';
        helpText.className = 'form-help';
        helpText.textContent = 'Choose whether this parameter is text-based or image-based';

        typeSelect.addEventListener('change', () => this.handleTypeChange());

        section.appendChild(label);
        section.appendChild(typeSelect);
        section.appendChild(helpText);

        this.typeSelect = typeSelect;

        return section;
    }

    createContentSection() {
        const section = document.createElement('div');
        section.className = 'form-section content-section';

        this.textInput = this.createTextInput();
        this.imageInput = this.createImageInput();

        section.appendChild(this.textInput.container);
        section.appendChild(this.imageInput.container);

        return section;
    }

    createTextInput() {
        const container = document.createElement('div');
        container.className = 'input-group text-input-group';

        const label = document.createElement('label');
        label.className = 'form-label';
        label.textContent = 'Parameter Text';
        label.setAttribute('for', 'parameter-text');

        const textarea = document.createElement('textarea');
        textarea.id = 'parameter-text';
        textarea.name = 'text';
        textarea.className = 'form-textarea';
        textarea.placeholder = 'Enter parameter description...';
        textarea.maxLength = this.options.maxTextLength;
        textarea.rows = 3;
        textarea.setAttribute('aria-describedby', 'text-help text-counter');

        const helpText = document.createElement('small');
        helpText.id = 'text-help';
        helpText.className = 'form-help';
        helpText.textContent = 'Describe this parameter clearly and concisely';

        const counter = document.createElement('small');
        counter.id = 'text-counter';
        counter.className = 'character-counter';
        counter.textContent = `0 / ${this.options.maxTextLength}`;

        textarea.addEventListener('input', () => this.updateCharacterCounter());
        textarea.addEventListener('blur', () => this.validateTextField());

        container.appendChild(label);
        container.appendChild(textarea);
        container.appendChild(helpText);
        container.appendChild(counter);

        return { container, input: textarea, counter, helpText };
    }

    createImageInput() {
        const container = document.createElement('div');
        container.className = 'input-group image-input-group';
        container.style.display = 'none';

        const label = document.createElement('label');
        label.className = 'form-label';
        label.textContent = 'Parameter Image';
        label.setAttribute('for', 'parameter-image');

        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.id = 'parameter-image';
        fileInput.name = 'image';
        fileInput.className = 'form-file-input';
        fileInput.accept = 'image/*';
        fileInput.setAttribute('aria-describedby', 'image-help');

        const dropZone = document.createElement('div');
        dropZone.className = 'file-drop-zone';
        dropZone.setAttribute('tabindex', '0');
        dropZone.innerHTML = `
            <div class="drop-zone-content">
                <svg class="upload-icon" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="7,10 12,15 17,10"/>
                    <line x1="12" y1="15" x2="12" y2="3"/>
                </svg>
                <p>Drop image here or click to browse</p>
                <small>Max size: ${this.formatFileSize(this.options.maxImageSize)}</small>
            </div>
        `;

        const preview = document.createElement('div');
        preview.className = 'image-preview';
        preview.style.display = 'none';

        const helpText = document.createElement('small');
        helpText.id = 'image-help';
        helpText.className = 'form-help';
        helpText.textContent = 'Upload an image to represent this parameter';

        fileInput.addEventListener('change', (e) => this.handleFileSelect(e.target.files[0]));
        dropZone.addEventListener('click', () => fileInput.click());
        dropZone.addEventListener('dragover', this.handleDragOver.bind(this));
        dropZone.addEventListener('drop', this.handleFileDrop.bind(this));

        container.appendChild(label);
        container.appendChild(fileInput);
        container.appendChild(dropZone);
        container.appendChild(preview);
        container.appendChild(helpText);

        this.imagePreview = preview;

        return { container, input: fileInput, dropZone, preview, helpText };
    }

    createPositionSection() {
        const section = document.createElement('div');
        section.className = 'form-section position-section';

        const label = document.createElement('label');
        label.className = 'form-label';
        label.textContent = 'Position';

        const positionGroup = document.createElement('div');
        positionGroup.className = 'position-group';

        const xInput = document.createElement('input');
        xInput.type = 'number';
        xInput.name = 'positionX';
        xInput.className = 'form-input position-input';
        xInput.placeholder = 'X';
        xInput.min = '0';
        xInput.step = '10';

        const yInput = document.createElement('input');
        yInput.type = 'number';
        yInput.name = 'positionY';
        yInput.className = 'form-input position-input';
        yInput.placeholder = 'Y';
        yInput.min = '0';
        yInput.step = '10';

        const randomButton = document.createElement('button');
        randomButton.type = 'button';
        randomButton.className = 'btn btn-secondary';
        randomButton.textContent = 'Random';
        randomButton.addEventListener('click', () => this.setRandomPosition());

        positionGroup.appendChild(xInput);
        positionGroup.appendChild(yInput);
        positionGroup.appendChild(randomButton);

        section.appendChild(label);
        section.appendChild(positionGroup);

        this.positionInputs = { x: xInput, y: yInput };

        return section;
    }

    createCategorySection() {
        const section = document.createElement('div');
        section.className = 'form-section category-section';

        const label = document.createElement('label');
        label.className = 'form-label';
        label.textContent = 'Initial Category (Optional)';

        const categorySelect = document.createElement('select');
        categorySelect.name = 'categoryId';
        categorySelect.className = 'form-select';

        const noneOption = document.createElement('option');
        noneOption.value = '';
        noneOption.textContent = 'No category (drag to categorize later)';
        categorySelect.appendChild(noneOption);

        section.appendChild(label);
        section.appendChild(categorySelect);

        this.categorySelect = categorySelect;

        return section;
    }

    createActions() {
        const actions = document.createElement('div');
        actions.className = 'modal-actions';

        const cancelButton = document.createElement('button');
        cancelButton.type = 'button';
        cancelButton.className = 'btn btn-secondary';
        cancelButton.textContent = 'Cancel';
        cancelButton.addEventListener('click', () => this.hide());

        const submitButton = document.createElement('button');
        submitButton.type = 'submit';
        submitButton.className = 'btn btn-primary';
        submitButton.textContent = this.options.mode === 'create' ? 'Create Parameter' : 'Update Parameter';

        actions.appendChild(cancelButton);
        actions.appendChild(submitButton);

        this.cancelButton = cancelButton;
        this.submitButton = submitButton;

        return actions;
    }

    attachEventListeners() {
        this.backdrop.addEventListener('click', (e) => {
            if (e.target === this.backdrop) {
                this.hide();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isVisible) {
                this.hide();
            }
        });
    }

    show(parameter = null, categories = []) {
        this.currentParameter = parameter;
        this.options.mode = parameter ? 'edit' : 'create';

        this.updateTitle();
        this.populateCategories(categories);
        this.populateForm(parameter);

        this.element.style.display = 'block';
        this.isVisible = true;

        this.focusFirstInput();

        this.eventBus?.emit('parameterForm:show', {
            mode: this.options.mode,
            parameter: parameter
        });
    }

    hide() {
        this.element.style.display = 'none';
        this.isVisible = false;
        this.resetForm();

        this.eventBus?.emit('parameterForm:hide', {
            mode: this.options.mode
        });
    }

    updateTitle() {
        this.titleElement.textContent = this.options.mode === 'create' ? 'Add Parameter' : 'Edit Parameter';
        this.submitButton.textContent = this.options.mode === 'create' ? 'Create Parameter' : 'Update Parameter';
    }

    populateCategories(categories) {
        const existingOptions = this.categorySelect.querySelectorAll('option:not(:first-child)');
        existingOptions.forEach(option => option.remove());

        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.name;
            this.categorySelect.appendChild(option);
        });
    }

    populateForm(parameter) {
        if (parameter) {
            this.formData = {
                id: parameter.id,
                text: parameter.text || '',
                type: parameter.type || 'text',
                imageUrl: parameter.imageUrl || null,
                imageFile: null,
                categoryId: parameter.categoryId || '',
                position: parameter.position || { x: 100, y: 100 }
            };
        } else {
            this.formData = this.getInitialFormData();
        }

        this.typeSelect.value = this.formData.type;
        this.textInput.input.value = this.formData.text;
        this.categorySelect.value = this.formData.categoryId;
        this.positionInputs.x.value = this.formData.position.x;
        this.positionInputs.y.value = this.formData.position.y;

        this.handleTypeChange();
        this.updateCharacterCounter();

        if (this.formData.imageUrl) {
            this.showImagePreview(this.formData.imageUrl);
        }
    }

    handleTypeChange() {
        const isImageType = this.typeSelect.value === 'image';

        this.textInput.container.style.display = isImageType ? 'none' : 'block';
        this.imageInput.container.style.display = isImageType ? 'block' : 'none';

        if (isImageType && this.formData.text) {
            this.formData.text = '';
            this.textInput.input.value = '';
        }

        this.formData.type = this.typeSelect.value;
    }

    handleFileSelect(file) {
        if (!file) return;

        if (!this.validateImageFile(file)) return;

        this.formData.imageFile = file;
        this.createImagePreview(file);
    }

    handleDragOver(event) {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
        this.imageInput.dropZone.classList.add('drag-over');
    }

    handleFileDrop(event) {
        event.preventDefault();
        this.imageInput.dropZone.classList.remove('drag-over');

        const files = event.dataTransfer.files;
        if (files.length > 0) {
            this.handleFileSelect(files[0]);
        }
    }

    validateImageFile(file) {
        if (file.size > this.options.maxImageSize) {
            this.showError(`Image size must be less than ${this.formatFileSize(this.options.maxImageSize)}`);
            return false;
        }

        if (!file.type.startsWith('image/')) {
            this.showError('Please select a valid image file');
            return false;
        }

        return true;
    }

    createImagePreview(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            this.formData.imageUrl = e.target.result;
            this.showImagePreview(e.target.result);
        };
        reader.readAsDataURL(file);
    }

    showImagePreview(imageUrl) {
        this.imagePreview.innerHTML = `
            <img src="${imageUrl}" alt="Parameter preview" />
            <button type="button" class="remove-image" aria-label="Remove image">×</button>
        `;
        this.imagePreview.style.display = 'block';

        const removeButton = this.imagePreview.querySelector('.remove-image');
        removeButton.addEventListener('click', () => this.removeImage());
    }

    removeImage() {
        this.formData.imageUrl = null;
        this.formData.imageFile = null;
        this.imagePreview.style.display = 'none';
        this.imageInput.input.value = '';
    }

    updateCharacterCounter() {
        const length = this.textInput.input.value.length;
        this.textInput.counter.textContent = `${length} / ${this.options.maxTextLength}`;

        if (length > this.options.maxTextLength * 0.9) {
            this.textInput.counter.classList.add('warning');
        } else {
            this.textInput.counter.classList.remove('warning');
        }
    }

    validateTextField() {
        const text = this.textInput.input.value.trim();
        const isValid = text.length > 0 && text.length <= this.options.maxTextLength;

        this.textInput.input.classList.toggle('invalid', !isValid);

        return isValid;
    }

    setRandomPosition() {
        const x = Math.floor(Math.random() * 500) + 50;
        const y = Math.floor(Math.random() * 300) + 50;

        this.positionInputs.x.value = x;
        this.positionInputs.y.value = y;
        this.formData.position = { x, y };
    }

    handleSubmit(event) {
        event.preventDefault();

        if (!this.validateForm()) {
            return;
        }

        this.collectFormData();

        const validation = ValidationService.validateParameter(this.formData);
        if (!validation.isValid) {
            this.showError(`Validation failed: ${validation.errors.join(', ')}`);
            return;
        }

        this.eventBus?.emit('parameterForm:submit', {
            mode: this.options.mode,
            parameter: this.formData,
            originalParameter: this.currentParameter
        });

        this.hide();
    }

    validateForm() {
        let isValid = true;

        if (this.formData.type === 'text') {
            isValid = this.validateTextField() && isValid;
        } else if (this.formData.type === 'image') {
            if (!this.formData.imageUrl && !this.formData.imageFile) {
                this.showError('Please select an image');
                isValid = false;
            }
        }

        return isValid;
    }

    collectFormData() {
        this.formData.text = this.textInput.input.value.trim();
        this.formData.categoryId = this.categorySelect.value || null;
        this.formData.position = {
            x: parseInt(this.positionInputs.x.value) || 100,
            y: parseInt(this.positionInputs.y.value) || 100
        };

        if (this.options.mode === 'create') {
            this.formData.id = `param_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }
    }

    showError(message) {
        const errorElement = this.element.querySelector('.form-error') || this.createErrorElement();
        errorElement.textContent = message;
        errorElement.style.display = 'block';

        setTimeout(() => {
            errorElement.style.display = 'none';
        }, 5000);
    }

    createErrorElement() {
        const errorElement = document.createElement('div');
        errorElement.className = 'form-error';
        errorElement.setAttribute('role', 'alert');
        this.form.insertBefore(errorElement, this.form.firstChild);
        return errorElement;
    }

    resetForm() {
        this.form.reset();
        this.formData = this.getInitialFormData();
        this.currentParameter = null;
        this.removeImage();
        this.updateCharacterCounter();

        const errorElement = this.element.querySelector('.form-error');
        if (errorElement) {
            errorElement.style.display = 'none';
        }
    }

    focusFirstInput() {
        setTimeout(() => {
            if (this.formData.type === 'text') {
                this.textInput.input.focus();
            } else {
                this.typeSelect.focus();
            }
        }, 100);
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    destroy() {
        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }

        this.element = null;
        this.eventBus = null;
    }
}