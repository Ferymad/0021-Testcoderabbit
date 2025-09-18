# Data Model: Parameter Categorization Web App

**Phase**: 1 | **Date**: 2025-09-18 | **Status**: Complete

## Entity Overview

This document defines the core entities, their relationships, and validation rules extracted from the feature specification requirements.

---

## Core Entities

### 1. Parameter Entity

**Description**: A categorizable item that can be either text or image, displayed as a draggable round button.

**Properties**:
```typescript
interface Parameter {
  id: string;                    // Unique identifier (UUID v4)
  type: 'text' | 'image';       // Parameter type
  content: string;              // Text content or image data URL
  altText?: string;             // Required for images (accessibility)
  category: CategoryType | null; // Current category assignment
  position: Position;           // Display position coordinates
  metadata: ParameterMetadata;  // Additional metadata
  createdAt: number;            // Unix timestamp
  updatedAt: number;            // Unix timestamp
}

interface ParameterMetadata {
  isExample: boolean;           // True for pre-loaded examples
  originalFileName?: string;    // For uploaded images
  fileSize?: number;           // In bytes, for images
  mimeType?: string;           // For images
}

interface Position {
  x: number;                   // X coordinate (pixels)
  y: number;                   // Y coordinate (pixels)
  zIndex: number;              // Stacking order during drag
}
```

**Validation Rules**:
- `id`: Must be unique across all parameters
- `type`: Must be exactly 'text' or 'image'
- `content`: 
  - Text: 1-100 characters, no HTML tags
  - Image: Valid data URL with supported MIME type
- `altText`: Required when type is 'image', 1-200 characters
- `category`: Must be valid CategoryType or null
- `position`: Coordinates must be non-negative numbers
- `metadata.fileSize`: Maximum 5MB (5,242,880 bytes) for images
- `metadata.mimeType`: Must be 'image/png', 'image/jpeg', 'image/jpg', 'image/gif', or 'image/svg+xml'

**State Transitions**:
1. **Created** → Available for categorization
2. **Dragging** → Being moved by user
3. **Categorized** → Assigned to a category
4. **Editing** → Text content being modified (text parameters only)
5. **Deleted** → Removed from system

### 2. Category Entity

**Description**: Classification zones where parameters can be placed (Strengths or Weaknesses).

**Properties**:
```typescript
type CategoryType = 'strengths' | 'weaknesses';

interface Category {
  id: CategoryType;             // Fixed identifiers
  label: string;               // Display name
  description: string;         // Accessibility description
  parameters: string[];        // Array of parameter IDs
  dropZone: DropZoneConfig;    // Visual configuration
  stats: CategoryStats;        // Usage statistics
}

interface DropZoneConfig {
  bounds: Rectangle;           // Drop zone boundaries
  isActive: boolean;          // Currently accepting drops
  isHighlighted: boolean;     // Visual feedback state
}

interface Rectangle {
  x: number;                  // Top-left X coordinate
  y: number;                  // Top-left Y coordinate
  width: number;              // Zone width
  height: number;             // Zone height
}

interface CategoryStats {
  totalParameters: number;    // Count of assigned parameters
  textParameters: number;     // Count of text parameters
  imageParameters: number;    // Count of image parameters
  lastUpdated: number;        // Unix timestamp
}
```

**Validation Rules**:
- `id`: Must be exactly 'strengths' or 'weaknesses'
- `label`: Non-empty string, 1-50 characters
- `parameters`: Array of valid parameter IDs that exist in system
- `dropZone.bounds`: All values must be positive numbers
- `stats.totalParameters`: Must equal `parameters.length`

**Business Rules**:
- Parameters can belong to at most one category
- Categories cannot be deleted or renamed
- Drop zones must not overlap
- Maximum 1000 parameters per category (localStorage constraint)

### 3. Session Entity

**Description**: Manages the current user session state and persistence.

**Properties**:
```typescript
interface Session {
  id: string;                  // Session identifier
  version: string;             // Data schema version
  parameters: Parameter[];     // All parameters in session
  categories: Category[];      // Category configurations
  settings: SessionSettings;   // User preferences
  metadata: SessionMetadata;   // Session information
}

interface SessionSettings {
  theme: 'light' | 'dark' | 'auto';     // Color theme preference
  animationsEnabled: boolean;           // Animation toggle
  soundEnabled: boolean;               // Audio feedback toggle
  accessibilityMode: boolean;          // Enhanced accessibility
  autoSave: boolean;                   // Automatic saving
}

interface SessionMetadata {
  createdAt: number;           // Session creation timestamp
  lastModified: number;        // Last modification timestamp
  totalActions: number;        // Count of user actions
  lastBackup: number;          // Last backup timestamp
}
```

**Validation Rules**:
- `version`: Must match current schema version (semver format)
- `parameters`: Maximum 100 parameters per session
- `categories`: Must contain exactly 2 categories (strengths, weaknesses)
- `metadata.totalActions`: Must be non-negative integer

### 4. Action Entity

**Description**: Represents user interactions for undo/redo functionality and analytics.

**Properties**:
```typescript
type ActionType = 
  | 'parameter_created'
  | 'parameter_updated' 
  | 'parameter_deleted'
  | 'parameter_categorized'
  | 'parameter_moved'
  | 'session_cleared'
  | 'data_exported'
  | 'data_imported';

interface Action {
  id: string;                  // Unique action identifier
  type: ActionType;            // Action classification
  timestamp: number;           // When action occurred
  parameterId?: string;        // Target parameter (if applicable)
  previousState: any;          // State before action
  newState: any;              // State after action
  metadata: ActionMetadata;    // Additional context
}

interface ActionMetadata {
  userAgent: string;          // Browser information
  screenSize: string;         // Viewport dimensions
  inputMethod: 'mouse' | 'touch' | 'keyboard'; // Interaction type
  duration?: number;          // Action duration (ms)
}
```

---

## Entity Relationships

```
Session (1) ←→ (many) Parameters
Session (1) ←→ (2) Categories  
Category (1) ←→ (many) Parameters
Session (1) ←→ (many) Actions
Action (1) ←→ (0..1) Parameter
```

**Relationship Rules**:
1. Each session contains exactly 2 categories (strengths, weaknesses)
2. Parameters belong to one session and optionally one category
3. Actions are logged for all state changes within a session
4. Categories maintain referential integrity with parameters

---

## Data Storage Schema

### localStorage Structure
```typescript
interface StorageSchema {
  'param-app-session': Session;           // Current session
  'param-app-backup': Session[];          // Session backups (last 5)
  'param-app-settings': SessionSettings;  // Persistent settings
  'param-app-version': string;           // Schema version
}
```

### Storage Constraints
- Total localStorage usage: <5MB
- Session data: <4MB (allows for settings and backups)
- Backup retention: 5 most recent sessions
- Image data: Base64 encoded in parameter.content

---

## Validation Rules Summary

### Cross-Entity Validation
1. Parameter category references must exist in session categories
2. Category parameter arrays must contain valid parameter IDs
3. Session parameter count must not exceed 100
4. Total storage size must not exceed localStorage limits

### Business Rule Validation
1. Cannot delete last remaining parameter
2. Cannot modify example parameters during demo mode
3. Image uploads must pass size and format validation
4. Text parameters must pass content length validation

### Data Integrity Rules
1. All entities must have valid timestamps
2. All IDs must be unique within their entity type
3. All required fields must be present and valid
4. State transitions must follow defined workflows

---

## Performance Considerations

### Indexing Strategy
- Parameters indexed by ID for O(1) lookup
- Categories indexed by type for quick categorization
- Actions indexed by timestamp for chronological queries

### Memory Optimization
- Lazy loading of image data URLs
- Periodic cleanup of old action history
- Compression of backup session data

### Update Patterns
- Immutable updates with object spreading
- Batch updates for multiple parameter operations
- Debounced localStorage writes (300ms)

---

## Migration Strategy

### Schema Versioning
- Current version: 1.0.0
- Backward compatibility for minor versions
- Migration functions for major version changes

### Data Migration Flow
```typescript
interface MigrationPlan {
  fromVersion: string;
  toVersion: string;
  migrationSteps: MigrationStep[];
  rollbackPlan: RollbackStep[];
}
```

This data model provides the foundation for implementing the Parameter Categorization Web App with proper validation, relationships, and storage management.