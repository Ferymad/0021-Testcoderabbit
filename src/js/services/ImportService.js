/**
 * ImportService - Handles data import functionality
 * Supports multiple import formats with validation and merge options
 */

import { Parameter } from '../models/Parameter.js';
import { Session } from '../models/Session.js';
import { ValidationService } from './ValidationService.js';
import { EventBus } from './EventBus.js';

export class ImportService {
  constructor() {
    this.validationService = new ValidationService();
    this.eventBus = EventBus.getInstance();
    this.supportedFormats = ['json', 'csv'];
    this.maxFileSize = 10 * 1024 * 1024; // 10MB
  }

  /**
   * Import session data from file
   * @param {File} file - File to import
   * @param {Object} options - Import options
   * @returns {Promise<Object>} Import result
   */
  async importFromFile(file, options = {}) {
    try {
      // Validate file
      this.validateFile(file);

      // Read file content
      const content = await this.readFile(file);

      // Determine format and parse
      const format = this.detectFormat(file, content);
      const parsedData = await this.parseContent(content, format, options);

      // Validate and process import data
      const importResult = await this.processImportData(parsedData, options);

      // Emit success event
      this.eventBus.emit('import:completed', {
        filename: file.name,
        format,
        parametersImported: importResult.parameters.length,
        timestamp: new Date().toISOString()
      });

      return importResult;
    } catch (error) {
      console.error('Import failed:', error);
      this.eventBus.emit('import:failed', {
        filename: file?.name,
        error: error.message,
        timestamp: new Date().toISOString()
      });
      throw error;
    }
  }

  /**
   * Import from JSON data
   * @param {string} jsonString - JSON content
   * @param {Object} options - Import options
   * @returns {Promise<Object>}
   */
  async importFromJSON(jsonString, options = {}) {
    try {
      const data = JSON.parse(jsonString);
      return await this.processImportData(data, options);
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error('Invalid JSON format');
      }
      throw error;
    }
  }

  /**
   * Import from CSV data
   * @param {string} csvString - CSV content
   * @param {Object} options - Import options
   * @returns {Promise<Object>}
   */
  async importFromCSV(csvString, options = {}) {
    const {
      delimiter = ',',
      hasHeaders = true,
      skipEmptyLines = true
    } = options;

    try {
      const lines = csvString.split('\n');
      let dataLines = lines;
      let headers = [];

      // Handle headers
      if (hasHeaders && lines.length > 0) {
        headers = this.parseCSVLine(lines[0], delimiter);
        dataLines = lines.slice(1);
      } else {
        // Default headers if none provided
        headers = ['text', 'type', 'category'];
      }

      // Parse data lines
      const parameters = [];
      for (let i = 0; i < dataLines.length; i++) {
        const line = dataLines[i].trim();

        if (skipEmptyLines && !line) continue;
        if (line.startsWith('#')) continue; // Skip comment lines

        try {
          const values = this.parseCSVLine(line, delimiter);
          const parameter = this.mapCSVRowToParameter(headers, values, i + 1);
          if (parameter) {
            parameters.push(parameter);
          }
        } catch (error) {
          console.warn(`Skipping invalid CSV line ${i + 1}:`, error.message);
        }
      }

      return await this.processImportData({ parameters }, options);
    } catch (error) {
      throw new Error(`CSV parsing failed: ${error.message}`);
    }
  }

  /**
   * Process and validate import data
   * @param {Object} data - Parsed import data
   * @param {Object} options - Import options
   * @returns {Promise<Object>}
   */
  async processImportData(data, options = {}) {
    const {
      mergeMode = 'replace', // 'replace', 'merge', 'append'
      validateParameters = true,
      preserveIds = false,
      generateMissingFields = true
    } = options;

    // Validate structure
    if (!data || typeof data !== 'object') {
      throw new Error('Invalid import data structure');
    }

    // Extract parameters
    let parameters = [];
    if (data.parameters && Array.isArray(data.parameters)) {
      parameters = data.parameters;
    } else if (Array.isArray(data)) {
      parameters = data; // Direct array of parameters
    } else {
      throw new Error('No valid parameters found in import data');
    }

    // Process each parameter
    const processedParameters = [];
    const errors = [];

    for (let i = 0; i < parameters.length; i++) {
      try {
        const param = await this.processParameter(
          parameters[i],
          i,
          { validateParameters, preserveIds, generateMissingFields }
        );
        processedParameters.push(param);
      } catch (error) {
        errors.push({
          index: i,
          parameter: parameters[i],
          error: error.message
        });
      }
    }

    // Handle validation errors
    if (errors.length > 0 && validateParameters) {
      const errorSummary = errors.map(e =>
        `Parameter ${e.index + 1}: ${e.error}`
      ).join('\n');

      throw new Error(`Import validation failed:\n${errorSummary}`);
    }

    // Extract session data if available
    const sessionData = data.session || {};

    return {
      parameters: processedParameters,
      session: sessionData,
      mergeMode,
      errors,
      statistics: {
        total: parameters.length,
        imported: processedParameters.length,
        errors: errors.length
      }
    };
  }

  /**
   * Process individual parameter
   * @param {Object} paramData - Parameter data
   * @param {number} index - Parameter index
   * @param {Object} options - Processing options
   * @returns {Promise<Object>}
   */
  async processParameter(paramData, index, options = {}) {
    const { validateParameters, preserveIds, generateMissingFields } = options;

    // Basic structure validation
    if (!paramData || typeof paramData !== 'object') {
      throw new Error('Invalid parameter structure');
    }

    // Ensure required fields
    if (!paramData.text || typeof paramData.text !== 'string') {
      throw new Error('Parameter text is required');
    }

    // Create clean parameter object
    const cleanParam = {
      text: String(paramData.text).trim(),
      type: paramData.type || 'text',
      category: paramData.category || 'uncategorized',
      tags: Array.isArray(paramData.tags) ? paramData.tags : [],
      position: paramData.position || { x: 0, y: 0 },
      ...(paramData.imageData && { imageData: paramData.imageData })
    };

    // Handle ID
    if (preserveIds && paramData.id) {
      cleanParam.id = paramData.id;
    } else if (generateMissingFields) {
      cleanParam.id = this.generateId();
    }

    // Handle timestamps
    if (paramData.createdAt) {
      cleanParam.createdAt = new Date(paramData.createdAt);
    } else if (generateMissingFields) {
      cleanParam.createdAt = new Date();
    }

    if (paramData.updatedAt) {
      cleanParam.updatedAt = new Date(paramData.updatedAt);
    } else if (generateMissingFields) {
      cleanParam.updatedAt = new Date();
    }

    // Validate parameter if required
    if (validateParameters) {
      const validation = this.validationService.validateParameter(cleanParam);
      if (!validation.isValid) {
        throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
      }
    }

    // Validate image data if present
    if (cleanParam.imageData && cleanParam.type === 'image') {
      this.validateImageData(cleanParam.imageData);
    }

    return cleanParam;
  }

  /**
   * Merge imported data with existing data
   * @param {Object} importResult - Import result
   * @param {Object} existingData - Existing session data
   * @returns {Object}
   */
  mergeImportData(importResult, existingData = {}) {
    const { mergeMode, parameters: newParameters, session: newSession } = importResult;
    const existingParameters = existingData.parameters || [];

    let mergedParameters = [];

    switch (mergeMode) {
      case 'replace':
        mergedParameters = newParameters;
        break;

      case 'append':
        mergedParameters = [...existingParameters, ...newParameters];
        break;

      case 'merge':
        // Merge by ID, add new ones
        const existingMap = new Map(existingParameters.map(p => [p.id, p]));

        // Update existing parameters
        newParameters.forEach(newParam => {
          if (newParam.id && existingMap.has(newParam.id)) {
            existingMap.set(newParam.id, { ...existingMap.get(newParam.id), ...newParam });
          } else {
            existingMap.set(newParam.id || this.generateId(), newParam);
          }
        });

        mergedParameters = Array.from(existingMap.values());
        break;

      default:
        throw new Error(`Unknown merge mode: ${mergeMode}`);
    }

    // Merge session data
    const mergedSession = {
      ...existingData.session,
      ...newSession,
      lastImported: new Date().toISOString(),
      importSource: importResult.filename || 'unknown'
    };

    return {
      parameters: mergedParameters,
      session: mergedSession,
      statistics: {
        total: mergedParameters.length,
        imported: newParameters.length,
        existing: existingParameters.length
      }
    };
  }

  /**
   * Validate import file
   * @param {File} file - File to validate
   */
  validateFile(file) {
    if (!file) {
      throw new Error('No file provided');
    }

    if (file.size > this.maxFileSize) {
      throw new Error(`File size exceeds limit (${this.maxFileSize / 1024 / 1024}MB)`);
    }

    const extension = file.name.split('.').pop().toLowerCase();
    if (!this.supportedFormats.includes(extension)) {
      throw new Error(`Unsupported file format: ${extension}`);
    }
  }

  /**
   * Read file content
   * @param {File} file - File to read
   * @returns {Promise<string>}
   */
  readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  /**
   * Detect file format
   * @param {File} file - File object
   * @param {string} content - File content
   * @returns {string}
   */
  detectFormat(file, content) {
    const extension = file.name.split('.').pop().toLowerCase();

    // Try to detect by extension first
    if (this.supportedFormats.includes(extension)) {
      return extension;
    }

    // Try to detect by content
    const trimmedContent = content.trim();
    if (trimmedContent.startsWith('{') || trimmedContent.startsWith('[')) {
      return 'json';
    }

    // Default to CSV if can't determine
    return 'csv';
  }

  /**
   * Parse content based on format
   * @param {string} content - File content
   * @param {string} format - Detected format
   * @param {Object} options - Parse options
   * @returns {Promise<Object>}
   */
  async parseContent(content, format, options = {}) {
    switch (format) {
      case 'json':
        return await this.importFromJSON(content, options);
      case 'csv':
        return await this.importFromCSV(content, options);
      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  }

  /**
   * Parse CSV line
   * @param {string} line - CSV line
   * @param {string} delimiter - Field delimiter
   * @returns {Array}
   */
  parseCSVLine(line, delimiter = ',') {
    const values = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++; // Skip next quote
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === delimiter && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }

    values.push(current.trim());
    return values;
  }

  /**
   * Map CSV row to parameter object
   * @param {Array} headers - CSV headers
   * @param {Array} values - CSV values
   * @param {number} lineNumber - Line number for error reporting
   * @returns {Object|null}
   */
  mapCSVRowToParameter(headers, values, lineNumber) {
    if (values.length === 0 || (values.length === 1 && !values[0])) {
      return null; // Skip empty rows
    }

    const parameter = {};

    // Map known headers
    const headerMap = {
      'id': 'id',
      'text': 'text',
      'content': 'text',
      'description': 'text',
      'type': 'type',
      'category': 'category',
      'created': 'createdAt',
      'created_at': 'createdAt',
      'createdat': 'createdAt',
      'updated': 'updatedAt',
      'updated_at': 'updatedAt',
      'updatedat': 'updatedAt',
      'tags': 'tags'
    };

    // Map values to parameter properties
    headers.forEach((header, index) => {
      if (index < values.length) {
        const normalizedHeader = header.toLowerCase().replace(/[^a-z0-9]/g, '');
        const mappedField = headerMap[normalizedHeader] || normalizedHeader;
        const value = values[index];

        if (value) {
          if (mappedField === 'tags') {
            parameter.tags = value.split(';').map(tag => tag.trim()).filter(Boolean);
          } else if (mappedField === 'createdAt' || mappedField === 'updatedAt') {
            try {
              parameter[mappedField] = new Date(value);
            } catch {
              // Skip invalid dates
            }
          } else {
            parameter[mappedField] = value;
          }
        }
      }
    });

    // Ensure we have required text field
    if (!parameter.text) {
      // Try to use first non-empty value as text
      const firstValue = values.find(v => v && v.trim());
      if (firstValue) {
        parameter.text = firstValue.trim();
      } else {
        throw new Error(`Line ${lineNumber}: No text content found`);
      }
    }

    return parameter;
  }

  /**
   * Validate image data
   * @param {Object} imageData - Image data to validate
   */
  validateImageData(imageData) {
    if (!imageData || typeof imageData !== 'object') {
      throw new Error('Invalid image data structure');
    }

    if (!imageData.data || typeof imageData.data !== 'string') {
      throw new Error('Image data must contain base64 data string');
    }

    if (!imageData.data.startsWith('data:image/')) {
      throw new Error('Image data must be a valid data URL');
    }

    // Check image size (approximate)
    const sizeMatch = imageData.data.match(/data:image\/[^;]+;base64,(.+)/);
    if (sizeMatch) {
      const base64Data = sizeMatch[1];
      const approximateSize = (base64Data.length * 3) / 4;
      if (approximateSize > 5 * 1024 * 1024) { // 5MB limit
        throw new Error('Image size exceeds 5MB limit');
      }
    }
  }

  /**
   * Generate unique ID
   * @returns {string}
   */
  generateId() {
    return `import_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get supported import formats
   * @returns {Array}
   */
  getSupportedFormats() {
    return [...this.supportedFormats];
  }

  /**
   * Preview import data without processing
   * @param {File} file - File to preview
   * @param {Object} options - Preview options
   * @returns {Promise<Object>}
   */
  async previewImport(file, options = {}) {
    try {
      this.validateFile(file);
      const content = await this.readFile(file);
      const format = this.detectFormat(file, content);

      // Parse with validation disabled for preview
      const data = await this.parseContent(content, format, {
        ...options,
        validateParameters: false
      });

      return {
        filename: file.name,
        format,
        size: file.size,
        parametersFound: data.parameters ? data.parameters.length : 0,
        hasSession: !!data.session,
        preview: data.parameters ? data.parameters.slice(0, 5) : [] // First 5 for preview
      };
    } catch (error) {
      throw new Error(`Preview failed: ${error.message}`);
    }
  }
}

export default ImportService;