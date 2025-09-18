/**
 * ExportService - Handles data export functionality
 * Supports multiple export formats with validation and error handling
 */

import { ValidationService } from './ValidationService.js';
import { EventBus } from './EventBus.js';

export class ExportService {
  constructor() {
    this.validationService = new ValidationService();
    this.eventBus = EventBus.getInstance();
    this.supportedFormats = ['json', 'csv', 'txt'];
  }

  /**
   * Export session data in specified format
   * @param {Object} sessionData - Session data to export
   * @param {string} format - Export format (json, csv, txt)
   * @param {Object} options - Export options
   * @returns {Promise<Object>} Export result with data and metadata
   */
  async exportSession(sessionData, format = 'json', options = {}) {
    try {
      // Validate inputs
      if (!sessionData) {
        throw new Error('Session data is required for export');
      }

      if (!this.supportedFormats.includes(format.toLowerCase())) {
        throw new Error(`Unsupported export format: ${format}`);
      }

      // Prepare export data
      const exportData = this.prepareExportData(sessionData, options);

      // Generate export based on format
      let result;
      switch (format.toLowerCase()) {
        case 'json':
          result = await this.exportToJSON(exportData, options);
          break;
        case 'csv':
          result = await this.exportToCSV(exportData, options);
          break;
        case 'txt':
          result = await this.exportToText(exportData, options);
          break;
        default:
          throw new Error(`Export format not implemented: ${format}`);
      }

      // Emit export event
      this.eventBus.emit('export:completed', {
        format,
        size: result.blob.size,
        filename: result.filename,
        timestamp: new Date().toISOString()
      });

      return result;
    } catch (error) {
      console.error('Export failed:', error);
      this.eventBus.emit('export:failed', {
        format,
        error: error.message,
        timestamp: new Date().toISOString()
      });
      throw error;
    }
  }

  /**
   * Export to JSON format
   * @param {Object} data - Prepared export data
   * @param {Object} options - Export options
   * @returns {Promise<Object>}
   */
  async exportToJSON(data, options = {}) {
    const {
      pretty = true,
      includeMetadata = true,
      filename = null
    } = options;

    // Create export object
    const exportObject = {
      ...data,
      export: {
        format: 'json',
        version: '1.0',
        exportedAt: new Date().toISOString(),
        exportedBy: 'Parameter Categorization Web App',
        ...(includeMetadata && {
          metadata: this.generateMetadata(data)
        })
      }
    };

    // Convert to JSON string
    const jsonString = pretty
      ? JSON.stringify(exportObject, null, 2)
      : JSON.stringify(exportObject);

    // Create blob and filename
    const blob = new Blob([jsonString], { type: 'application/json' });
    const exportFilename = filename || this.generateFilename('session', 'json');

    return {
      blob,
      filename: exportFilename,
      data: jsonString,
      format: 'json',
      size: blob.size
    };
  }

  /**
   * Export to CSV format
   * @param {Object} data - Prepared export data
   * @param {Object} options - Export options
   * @returns {Promise<Object>}
   */
  async exportToCSV(data, options = {}) {
    const {
      includeHeaders = true,
      delimiter = ',',
      filename = null,
      includeImages = false
    } = options;

    if (!data.parameters || !Array.isArray(data.parameters)) {
      throw new Error('Parameters data is required for CSV export');
    }

    // Define CSV headers
    const headers = [
      'ID',
      'Text',
      'Type',
      'Category',
      'Created At',
      'Updated At',
      'Tags',
      ...(includeImages ? ['Image Name', 'Image Size'] : [])
    ];

    // Convert parameters to CSV rows
    const rows = data.parameters.map(param => {
      const row = [
        this.escapeCsvValue(param.id),
        this.escapeCsvValue(param.text),
        this.escapeCsvValue(param.type),
        this.escapeCsvValue(param.category),
        this.escapeCsvValue(param.createdAt),
        this.escapeCsvValue(param.updatedAt),
        this.escapeCsvValue(param.tags ? param.tags.join(';') : '')
      ];

      if (includeImages && param.type === 'image' && param.imageData) {
        row.push(
          this.escapeCsvValue(param.imageData.name || ''),
          this.escapeCsvValue(param.imageData.size || '')
        );
      } else if (includeImages) {
        row.push('', '');
      }

      return row.join(delimiter);
    });

    // Combine headers and rows
    const csvLines = [];
    if (includeHeaders) {
      csvLines.push(headers.join(delimiter));
    }
    csvLines.push(...rows);

    // Add summary section
    if (data.session && data.session.settings) {
      csvLines.push('');
      csvLines.push('# Session Summary');
      csvLines.push(`Total Parameters${delimiter}${data.parameters.length}`);
      csvLines.push(`Strengths${delimiter}${data.parameters.filter(p => p.category === 'strengths').length}`);
      csvLines.push(`Weaknesses${delimiter}${data.parameters.filter(p => p.category === 'weaknesses').length}`);
      csvLines.push(`Uncategorized${delimiter}${data.parameters.filter(p => p.category === 'uncategorized').length}`);
      csvLines.push(`Session Name${delimiter}${this.escapeCsvValue(data.session.settings.name || 'Untitled')}`);
      csvLines.push(`Created At${delimiter}${this.escapeCsvValue(data.session.createdAt || '')}`);
    }

    const csvString = csvLines.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv' });
    const exportFilename = filename || this.generateFilename('parameters', 'csv');

    return {
      blob,
      filename: exportFilename,
      data: csvString,
      format: 'csv',
      size: blob.size
    };
  }

  /**
   * Export to text format
   * @param {Object} data - Prepared export data
   * @param {Object} options - Export options
   * @returns {Promise<Object>}
   */
  async exportToText(data, options = {}) {
    const {
      includeMetadata = true,
      groupByCategory = true,
      filename = null
    } = options;

    if (!data.parameters || !Array.isArray(data.parameters)) {
      throw new Error('Parameters data is required for text export');
    }

    const lines = [];

    // Add header
    lines.push('Parameter Categorization Export');
    lines.push('=====================================');
    lines.push('');

    // Add metadata
    if (includeMetadata && data.session) {
      lines.push('Session Information:');
      lines.push(`- Name: ${data.session.settings?.name || 'Untitled'}`);
      lines.push(`- Created: ${data.session.createdAt || 'Unknown'}`);
      lines.push(`- Total Parameters: ${data.parameters.length}`);
      lines.push('');
    }

    // Group and display parameters
    if (groupByCategory) {
      const categories = ['strengths', 'weaknesses', 'uncategorized'];

      categories.forEach(category => {
        const categoryParams = data.parameters.filter(p => p.category === category);
        if (categoryParams.length > 0) {
          lines.push(`${category.toUpperCase()} (${categoryParams.length}):`);
          lines.push('-'.repeat(category.length + 10));

          categoryParams.forEach((param, index) => {
            lines.push(`${index + 1}. ${param.text}`);
            if (param.type === 'image' && param.imageData) {
              lines.push(`   [Image: ${param.imageData.name}]`);
            }
            if (param.tags && param.tags.length > 0) {
              lines.push(`   Tags: ${param.tags.join(', ')}`);
            }
          });
          lines.push('');
        }
      });
    } else {
      lines.push('All Parameters:');
      lines.push('===============');

      data.parameters.forEach((param, index) => {
        lines.push(`${index + 1}. [${param.category.toUpperCase()}] ${param.text}`);
        if (param.type === 'image' && param.imageData) {
          lines.push(`   [Image: ${param.imageData.name}]`);
        }
        if (param.tags && param.tags.length > 0) {
          lines.push(`   Tags: ${param.tags.join(', ')}`);
        }
      });
    }

    // Add footer
    lines.push('');
    lines.push('-'.repeat(50));
    lines.push(`Exported on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`);
    lines.push('Generated by Parameter Categorization Web App');

    const textString = lines.join('\n');
    const blob = new Blob([textString], { type: 'text/plain' });
    const exportFilename = filename || this.generateFilename('parameters', 'txt');

    return {
      blob,
      filename: exportFilename,
      data: textString,
      format: 'txt',
      size: blob.size
    };
  }

  /**
   * Download export file
   * @param {Object} exportResult - Result from export operation
   */
  downloadExport(exportResult) {
    try {
      // Create download URL
      const url = URL.createObjectURL(exportResult.blob);

      // Create temporary link element
      const link = document.createElement('a');
      link.href = url;
      link.download = exportResult.filename;
      link.style.display = 'none';

      // Trigger download
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up URL
      setTimeout(() => URL.revokeObjectURL(url), 100);

      this.eventBus.emit('export:downloaded', {
        filename: exportResult.filename,
        size: exportResult.size,
        format: exportResult.format
      });
    } catch (error) {
      console.error('Download failed:', error);
      throw error;
    }
  }

  /**
   * Prepare data for export
   * @param {Object} sessionData - Raw session data
   * @param {Object} options - Export options
   * @returns {Object}
   */
  prepareExportData(sessionData, options = {}) {
    const {
      includeImages = true,
      includeSettings = true,
      includeHistory = false
    } = options;

    // Clean and structure data
    const exportData = {
      parameters: sessionData.parameters ? sessionData.parameters.map(param => {
        const cleanParam = { ...param };

        // Handle images based on options
        if (!includeImages && cleanParam.imageData) {
          delete cleanParam.imageData;
          cleanParam.type = 'text'; // Convert to text if image removed
        }

        return cleanParam;
      }) : [],

      ...(includeSettings && sessionData.settings && {
        session: {
          settings: sessionData.settings,
          createdAt: sessionData.createdAt,
          lastSaved: sessionData.lastSaved
        }
      }),

      ...(includeHistory && sessionData.actions && {
        history: sessionData.actions
      })
    };

    return exportData;
  }

  /**
   * Generate export metadata
   * @param {Object} data - Export data
   * @returns {Object}
   */
  generateMetadata(data) {
    const stats = {
      totalParameters: data.parameters ? data.parameters.length : 0,
      byCategory: {},
      byType: {},
      hasImages: 0,
      hasText: 0
    };

    if (data.parameters) {
      data.parameters.forEach(param => {
        // Count by category
        stats.byCategory[param.category] = (stats.byCategory[param.category] || 0) + 1;

        // Count by type
        stats.byType[param.type] = (stats.byType[param.type] || 0) + 1;

        // Count specific types
        if (param.type === 'image') stats.hasImages++;
        if (param.type === 'text') stats.hasText++;
      });
    }

    return {
      statistics: stats,
      exportInfo: {
        userAgent: navigator.userAgent,
        timestamp: new Date().toISOString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      }
    };
  }

  /**
   * Generate filename for export
   * @param {string} prefix - Filename prefix
   * @param {string} extension - File extension
   * @returns {string}
   */
  generateFilename(prefix, extension) {
    const timestamp = new Date().toISOString()
      .replace(/:/g, '-')
      .replace(/\./g, '-')
      .slice(0, 19);

    return `${prefix}_${timestamp}.${extension}`;
  }

  /**
   * Escape CSV value
   * @param {*} value - Value to escape
   * @returns {string}
   */
  escapeCsvValue(value) {
    if (value === null || value === undefined) {
      return '';
    }

    const stringValue = String(value);

    // If value contains comma, newline, or quote, wrap in quotes and escape quotes
    if (stringValue.includes(',') || stringValue.includes('\n') || stringValue.includes('"')) {
      return `"${stringValue.replace(/"/g, '""')}"`;
    }

    return stringValue;
  }

  /**
   * Get supported export formats
   * @returns {Array}
   */
  getSupportedFormats() {
    return [...this.supportedFormats];
  }

  /**
   * Validate export data
   * @param {Object} data - Data to validate
   * @returns {Object}
   */
  validateExportData(data) {
    const errors = [];

    if (!data) {
      errors.push('Export data is required');
    }

    if (data && (!data.parameters || !Array.isArray(data.parameters))) {
      errors.push('Parameters array is required');
    }

    if (data && data.parameters) {
      data.parameters.forEach((param, index) => {
        if (!param.id) {
          errors.push(`Parameter at index ${index} missing ID`);
        }
        if (!param.text) {
          errors.push(`Parameter at index ${index} missing text`);
        }
      });
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

export default ExportService;