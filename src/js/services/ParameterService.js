/**
 * ParameterService - Handles all parameter CRUD operations
 * Provides centralized parameter management with validation and error handling
 */

import { Parameter } from '../models/Parameter.js';
import { ValidationService } from './ValidationService.js';
import { EventBus } from './EventBus.js';

export class ParameterService {
  constructor(storageService, validationService = null) {
    this.storageService = storageService;
    this.validationService = validationService || new ValidationService();
    this.eventBus = EventBus.getInstance();
    this.parameters = new Map();
    this.lastParameterProtection = true; // Prevents deletion of last parameter

    // Initialize with stored parameters
    this.loadParameters();
  }

  /**
   * Load parameters from storage
   * @returns {Promise<void>}
   */
  async loadParameters() {
    try {
      const session = await this.storageService.loadSession();
      if (session && session.parameters) {
        this.parameters.clear();
        session.parameters.forEach(paramData => {
          const parameter = Parameter.fromObject(paramData);
          this.parameters.set(parameter.id, parameter);
        });
      }

      // Ensure we have at least one example parameter
      if (this.parameters.size === 0) {
        await this.createDefaultParameters();
      }

      this.eventBus.emit('parameters:loaded', {
        parameters: Array.from(this.parameters.values())
      });
    } catch (error) {
      console.error('Failed to load parameters:', error);
      await this.createDefaultParameters();
    }
  }

  /**
   * Create default example parameters
   * @returns {Promise<void>}
   */
  async createDefaultParameters() {
    const defaultParams = [
      {
        text: 'User-friendly interface',
        type: 'text',
        category: 'uncategorized'
      },
      {
        text: 'Fast performance',
        type: 'text',
        category: 'uncategorized'
      },
      {
        text: 'Mobile responsive',
        type: 'text',
        category: 'uncategorized'
      },
      {
        text: 'Steep learning curve',
        type: 'text',
        category: 'uncategorized'
      }
    ];

    for (const paramData of defaultParams) {
      await this.createParameter(paramData, false); // Don't save individually
    }

    // Save all at once
    await this.saveParameters();
  }

  /**
   * Create a new parameter
   * @param {Object} parameterData - Parameter data
   * @param {boolean} autoSave - Whether to auto-save after creation
   * @returns {Promise<Parameter>}
   */
  async createParameter(parameterData, autoSave = true) {
    try {
      // Validate input data
      const validation = this.validationService.validateParameter(parameterData);
      if (!validation.isValid) {
        throw new Error(`Invalid parameter data: ${validation.errors.join(', ')}`);
      }

      // Handle image upload if present
      if (parameterData.image && parameterData.image instanceof File) {
        parameterData.imageData = await this.processImageFile(parameterData.image);
        delete parameterData.image; // Remove file object
      }

      // Create parameter instance
      const parameter = new Parameter({
        ...parameterData,
        id: this.generateId(),
        createdAt: new Date(),
        updatedAt: new Date()
      });

      // Add to collection
      this.parameters.set(parameter.id, parameter);

      // Save if requested
      if (autoSave) {
        await this.saveParameters();
      }

      // Emit events
      this.eventBus.emit('parameter:created', {
        parameter: parameter.toObject()
      });

      this.eventBus.emit('parameters:changed', {
        action: 'create',
        parameter: parameter.toObject(),
        total: this.parameters.size
      });

      return parameter;
    } catch (error) {
      console.error('Failed to create parameter:', error);
      throw error;
    }
  }

  /**
   * Update an existing parameter
   * @param {string} parameterId - Parameter ID
   * @param {Object} updates - Updates to apply
   * @returns {Promise<Parameter>}
   */
  async updateParameter(parameterId, updates) {
    try {
      const parameter = this.parameters.get(parameterId);
      if (!parameter) {
        throw new Error(`Parameter not found: ${parameterId}`);
      }

      // Store original state for undo
      const originalState = parameter.toObject();

      // Handle image upload if present
      if (updates.image && updates.image instanceof File) {
        updates.imageData = await this.processImageFile(updates.image);
        delete updates.image;
      }

      // Validate updates
      const mergedData = { ...parameter.toObject(), ...updates };
      const validation = this.validationService.validateParameter(mergedData);
      if (!validation.isValid) {
        throw new Error(`Invalid parameter updates: ${validation.errors.join(', ')}`);
      }

      // Apply updates
      Object.keys(updates).forEach(key => {
        if (key !== 'id' && key !== 'createdAt') { // Prevent changing immutable fields
          parameter[key] = updates[key];
        }
      });

      parameter.updatedAt = new Date();

      // Save changes
      await this.saveParameters();

      // Emit events
      this.eventBus.emit('parameter:updated', {
        parameter: parameter.toObject(),
        originalState,
        updates
      });

      this.eventBus.emit('parameters:changed', {
        action: 'update',
        parameter: parameter.toObject(),
        total: this.parameters.size
      });

      return parameter;
    } catch (error) {
      console.error('Failed to update parameter:', error);
      throw error;
    }
  }

  /**
   * Delete a parameter
   * @param {string} parameterId - Parameter ID
   * @returns {Promise<boolean>}
   */
  async deleteParameter(parameterId) {
    try {
      const parameter = this.parameters.get(parameterId);
      if (!parameter) {
        throw new Error(`Parameter not found: ${parameterId}`);
      }

      // Check last parameter protection
      if (this.lastParameterProtection && this.parameters.size <= 1) {
        throw new Error('Cannot delete the last parameter');
      }

      // Store for undo
      const deletedParameter = parameter.toObject();

      // Remove from collection
      this.parameters.delete(parameterId);

      // Save changes
      await this.saveParameters();

      // Emit events
      this.eventBus.emit('parameter:deleted', {
        parameter: deletedParameter
      });

      this.eventBus.emit('parameters:changed', {
        action: 'delete',
        parameter: deletedParameter,
        total: this.parameters.size
      });

      return true;
    } catch (error) {
      console.error('Failed to delete parameter:', error);
      throw error;
    }
  }

  /**
   * Categorize a parameter
   * @param {string} parameterId - Parameter ID
   * @param {string} category - New category
   * @param {Object} position - Optional position data
   * @returns {Promise<Parameter>}
   */
  async categorizeParameter(parameterId, category, position = null) {
    try {
      const parameter = this.parameters.get(parameterId);
      if (!parameter) {
        throw new Error(`Parameter not found: ${parameterId}`);
      }

      const oldCategory = parameter.category;

      // Update category
      parameter.category = category;
      parameter.updatedAt = new Date();

      // Update position if provided
      if (position) {
        parameter.position = { ...parameter.position, ...position };
      }

      // Save changes
      await this.saveParameters();

      // Emit events
      this.eventBus.emit('parameter:categorized', {
        parameter: parameter.toObject(),
        oldCategory,
        newCategory: category,
        position
      });

      this.eventBus.emit('parameters:changed', {
        action: 'categorize',
        parameter: parameter.toObject(),
        total: this.parameters.size
      });

      return parameter;
    } catch (error) {
      console.error('Failed to categorize parameter:', error);
      throw error;
    }
  }

  /**
   * Get a parameter by ID
   * @param {string} parameterId - Parameter ID
   * @returns {Parameter|null}
   */
  getParameter(parameterId) {
    return this.parameters.get(parameterId) || null;
  }

  /**
   * Get all parameters
   * @returns {Parameter[]}
   */
  getAllParameters() {
    return Array.from(this.parameters.values());
  }

  /**
   * Get parameters by category
   * @param {string} category - Category name
   * @returns {Parameter[]}
   */
  getParametersByCategory(category) {
    return this.getAllParameters().filter(param => param.category === category);
  }

  /**
   * Search parameters by text
   * @param {string} query - Search query
   * @returns {Parameter[]}
   */
  searchParameters(query) {
    if (!query || query.trim().length === 0) {
      return this.getAllParameters();
    }

    const searchTerm = query.toLowerCase().trim();
    return this.getAllParameters().filter(param =>
      param.text.toLowerCase().includes(searchTerm) ||
      param.category.toLowerCase().includes(searchTerm) ||
      (param.tags && param.tags.some(tag => tag.toLowerCase().includes(searchTerm)))
    );
  }

  /**
   * Bulk update parameters
   * @param {Array} updates - Array of {id, updates} objects
   * @returns {Promise<Parameter[]>}
   */
  async bulkUpdateParameters(updates) {
    try {
      const updatedParameters = [];

      for (const { id, updates: paramUpdates } of updates) {
        const parameter = await this.updateParameter(id, paramUpdates);
        updatedParameters.push(parameter);
      }

      this.eventBus.emit('parameters:bulk-updated', {
        parameters: updatedParameters.map(p => p.toObject()),
        count: updatedParameters.length
      });

      return updatedParameters;
    } catch (error) {
      console.error('Failed to bulk update parameters:', error);
      throw error;
    }
  }

  /**
   * Duplicate a parameter
   * @param {string} parameterId - Parameter ID to duplicate
   * @returns {Promise<Parameter>}
   */
  async duplicateParameter(parameterId) {
    try {
      const original = this.parameters.get(parameterId);
      if (!original) {
        throw new Error(`Parameter not found: ${parameterId}`);
      }

      const duplicateData = {
        ...original.toObject(),
        text: `${original.text} (Copy)`,
        id: undefined, // Will be generated
        createdAt: undefined,
        updatedAt: undefined
      };

      return await this.createParameter(duplicateData);
    } catch (error) {
      console.error('Failed to duplicate parameter:', error);
      throw error;
    }
  }

  /**
   * Process image file for parameter
   * @param {File} file - Image file
   * @returns {Promise<Object>}
   */
  async processImageFile(file) {
    return new Promise((resolve, reject) => {
      // Validate file
      if (!file.type.startsWith('image/')) {
        reject(new Error('File must be an image'));
        return;
      }

      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        reject(new Error('Image file must be less than 5MB'));
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        resolve({
          data: e.target.result,
          name: file.name,
          size: file.size,
          type: file.type,
          lastModified: file.lastModified
        });
      };
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(file);
    });
  }

  /**
   * Save parameters to storage
   * @returns {Promise<void>}
   */
  async saveParameters() {
    try {
      const currentSession = await this.storageService.loadSession() || {};
      const parameters = Array.from(this.parameters.values()).map(p => p.toObject());

      await this.storageService.saveSession({
        ...currentSession,
        parameters,
        lastSaved: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to save parameters:', error);
      throw error;
    }
  }

  /**
   * Generate unique ID
   * @returns {string}
   */
  generateId() {
    return `param_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get parameter statistics
   * @returns {Object}
   */
  getStatistics() {
    const parameters = this.getAllParameters();
    const byCategory = parameters.reduce((acc, param) => {
      acc[param.category] = (acc[param.category] || 0) + 1;
      return acc;
    }, {});

    const byType = parameters.reduce((acc, param) => {
      acc[param.type] = (acc[param.type] || 0) + 1;
      return acc;
    }, {});

    return {
      total: parameters.length,
      byCategory,
      byType,
      hasImages: parameters.filter(p => p.type === 'image').length,
      hasText: parameters.filter(p => p.type === 'text').length
    };
  }

  /**
   * Clear all parameters and reset to defaults
   * @returns {Promise<void>}
   */
  async clearAllParameters() {
    try {
      this.parameters.clear();
      await this.createDefaultParameters();

      this.eventBus.emit('parameters:cleared', {
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to clear parameters:', error);
      throw error;
    }
  }

  /**
   * Enable or disable last parameter protection
   * @param {boolean} enabled - Whether to enable protection
   */
  setLastParameterProtection(enabled) {
    this.lastParameterProtection = enabled;
  }

  /**
   * Get service status
   * @returns {Object}
   */
  getStatus() {
    return {
      parameterCount: this.parameters.size,
      lastParameterProtection: this.lastParameterProtection,
      storageConnected: !!this.storageService,
      validationEnabled: !!this.validationService
    };
  }
}

export default ParameterService;