# Data Model: Parameter Categorization Web App

**Branch**: `001-create-a-web` | **Date**: 2025-09-18 | **Spec**: [`/specs/001-create-a-web/spec.md`](../spec.md)

## Data Model Overview

This document defines the data structures and relationships for the Parameter Categorization Web App. The model is designed to support all functional requirements while maintaining simplicity and performance for client-side localStorage storage.

## Core Entities

### 1. Parameter

**Description**: A categorizable item that can be either text (word/phrase) or image, displayed as a draggable round button.

**Fields**:
```typescript
interface Parameter {
  id: string;                    // Unique identifier for the parameter
  type: 'text' | 'image';        // Parameter type: text or image
  content: string;               // Text content or image data URL
  altText?: string;              // Required for image parameters (FR-008c)
  category: 'none' | 'strengths' | 'weaknesses'; // Current category assignment
  createdAt: Date;               // Creation timestamp
  updatedAt: Date;               // Last modification timestamp
  metadata?: {
    size?: number;               // File size in bytes (for images)
    mimeType?: string;           // MIME type (for images)
    originalName?: string;       // Original filename (for images)
  };
}
```

**Validation Rules**:
- **FR-008**: Text parameters limited to 100 characters
- **FR-008**: Image parameters limited to 5MB size
- **FR-008c**: Image parameters must have altText
- **FR-008b**: Image parameters must be valid formats (PNG, JPG, JPEG, GIF, SVG)

**State Transitions**:
- `none` → `strengths` (when dropped in Strengths zone)
- `none` → `weaknesses` (when dropped in Weaknesses zone)
- `strengths` → `weaknesses` (when moved between categories)
- `strengths` → `none` (when removed from category)
- `weaknesses` → `strengths` (when moved between categories)
- `weaknesses` → `none` (when removed from category)

### 2. Category

**Description**: A classification zone (Strengths or Weaknesses) where parameters can be placed.

**Fields**:
```typescript
interface Category {
  id: 'strengths' | 'weaknesses'; // Unique identifier
  name: string;                  // Display name ("Strengths", "Weaknesses")
  description: string;           // Category description
  color: string;                 // Tailwind color class for styling
  icon?: string;                 // Optional icon for visual representation
}
```

**Static Categories**:
```typescript
const CATEGORIES: Category[] = [
  {
    id: 'strengths',
    name: 'Strengths',
    description: 'Positive attributes and capabilities',
    color: 'bg-green-100 border-green-300',
    icon: '✓'
  },
  {
    id: 'weaknesses',
    name: 'Weaknesses',
    description: 'Areas for improvement and challenges',
    color: 'bg-red-100 border-red-300',
    icon: '⚠'
  }
];
```

### 3. DropZone

**Description**: Interactive area that accepts dragged parameters and provides visual feedback.

**Fields**:
```typescript
interface DropZone {
  categoryId: 'strengths' | 'weaknesses'; // Associated category
  isDragOver: boolean;                     // Visual feedback state
  isValidDrop: boolean;                    // Whether current drag is valid
  parameters: Parameter[];                 // Parameters currently in zone
}
```

### 4. Session

**Description**: Manages the current user session and application state.

**Fields**:
```typescript
interface Session {
  id: string;                    // Unique session identifier
  parameters: Parameter[];       // All parameters in current session
  createdAt: Date;               // Session creation timestamp
  lastActivity: Date;            // Last user interaction timestamp
  isExported: boolean;           // Whether session has been exported
  version: string;               // Application version for compatibility
}
```

## Data Relationships

### Parameter ↔ Category
- **One-to-Many**: Each parameter belongs to exactly one category (or none)
- **Category contains multiple parameters**: Each category can contain zero or more parameters
- **Relationship field**: `Parameter.category` links to `Category.id`

### Session ↔ Parameters
- **One-to-Many**: Each session contains multiple parameters
- **Session management**: All parameters are managed within the current session
- **Persistence**: Session data is stored in localStorage

## Data Storage Strategy

### localStorage Structure
```typescript
interface StorageData {
  sessions: {
    current: Session;           // Current active session
    history: Session[];         // Previous sessions (optional feature)
  };
  settings: {
    theme: 'light' | 'dark';    // User preference
    maxParameters: number;      // Maximum allowed parameters
    autoSave: boolean;          // Auto-save enabled/disabled
  };
  metadata: {
    lastSync: Date;             // Last sync timestamp
    version: string;            // Storage format version
  };
}
```

### Serialization Strategy
- **JSON serialization**: All data structures are JSON-serializable
- **Date handling**: ISO string format for dates
- **Image data**: Base64 data URLs for localStorage compatibility
- **Compression**: Consider LZ-string compression for large datasets

## Data Validation Rules

### Parameter Validation
```typescript
const validateParameter = (parameter: Partial<Parameter>): string[] => {
  const errors: string[] = [];
  
  // Required fields
  if (!parameter.id) errors.push('Parameter ID is required');
  if (!parameter.type) errors.push('Parameter type is required');
  if (!parameter.content) errors.push('Parameter content is required');
  
  // Type-specific validation
  if (parameter.type === 'text') {
    if (parameter.content && parameter.content.length > 100) {
      errors.push('Text parameter must be 100 characters or less');
    }
  }
  
  if (parameter.type === 'image') {
    if (!parameter.altText) {
      errors.push('Image parameters require alt text');
    }
    if (parameter.metadata?.size && parameter.metadata.size > 5 * 1024 * 1024) {
      errors.push('Image size must be 5MB or less');
    }
  }
  
  return errors;
};
```

### Session Validation
```typescript
const validateSession = (session: Partial<Session>): string[] => {
  const errors: string[] = [];
  
  if (!session.id) errors.push('Session ID is required');
  if (!session.parameters) errors.push('Session parameters are required');
  
  // Validate all parameters in session
  session.parameters?.forEach((param, index) => {
    const paramErrors = validateParameter(param);
    paramErrors.forEach(error => 
      errors.push(`Parameter ${index}: ${error}`)
    );
  });
  
  return errors;
};
```

## Data Migration Strategy

### Version Management
- **Storage format versioning**: Handle future schema changes
- **Migration functions**: Convert data between versions
- **Backward compatibility**: Support reading older data formats
- **Graceful degradation**: Handle missing or corrupted data

### Example Migration
```typescript
const migrateStorageData = (data: any, fromVersion: string, toVersion: string): StorageData => {
  // Migration logic for different versions
  switch (fromVersion) {
    case '1.0':
      return migrateFromV1ToV2(data);
    case '2.0':
      return migrateFromV2ToV3(data);
    default:
      return data as StorageData;
  }
};
```

## Performance Considerations

### Indexing Strategy
- **Parameter ID indexing**: Fast lookup by parameter ID
- **Category indexing**: Efficient filtering by category
- **Date indexing**: Quick sorting by creation/modification dates

### Memory Management
- **Image data cleanup**: Release object URLs when parameters are deleted
- **Virtual scrolling**: Only render visible parameters in large lists
- **Local storage quota**: Monitor usage and provide warnings when approaching limits

## Edge Case Handling

### localStorage Full
```typescript
const checkStorageQuota = (): boolean => {
  try {
    const testKey = 'test-quota';
    localStorage.setItem(testKey, 'x'.repeat(1024 * 1024)); // 1MB test
    localStorage.removeItem(testKey);
    return true;
  } catch (error) {
    return false; // Storage is full or unavailable
  }
};
```

### Corrupted Data Recovery
```typescript
const recoverSessionData = (): Session | null => {
  try {
    const stored = localStorage.getItem('current-session');
    if (!stored) return null;
    
    const data = JSON.parse(stored);
    const errors = validateSession(data);
    
    if (errors.length > 0) {
      console.warn('Session data validation failed:', errors);
      return null; // Return null for corrupted data
    }
    
    return data;
  } catch (error) {
    console.error('Failed to recover session data:', error);
    return null;
  }
};
```

## Data Export Format

### JSON Export
```typescript
interface ExportData {
  session: {
    id: string;
    createdAt: Date;
    parameters: Parameter[];
    summary: {
      totalParameters: number;
      strengthsCount: number;
      weaknessesCount: number;
      textParameters: number;
      imageParameters: number;
    };
  };
  exportDate: Date;
  version: string;
}
```

### CSV Export (Alternative)
```typescript
// For text parameters only
export const exportToCSV = (parameters: Parameter[]): string => {
  const headers = ['ID', 'Type', 'Content', 'Category', 'Created'];
  const rows = parameters.map(p => [
    p.id,
    p.type,
    p.content,
    p.category,
    p.createdAt.toISOString()
  ]);
  
  return [headers, ...rows].map(row => row.join(',')).join('\n');
};
```

## Conclusion

This data model provides a comprehensive foundation for the Parameter Categorization Web App, supporting all functional requirements while maintaining simplicity for client-side implementation. The model is designed for performance, scalability, and robustness in handling edge cases.

---
*Data model completed for Phase 1 - Ready for contract definition*