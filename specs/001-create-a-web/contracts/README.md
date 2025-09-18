# API Contracts: Parameter Categorization Web App

**Branch**: `001-create-a-web` | **Date**: 2025-09-18 | **Spec**: [`/specs/001-create-a-web/spec.md`](../spec.md)

## Overview

This document defines the internal service contracts for the Parameter Categorization Web App. Since this is a client-side only application with no external APIs, these contracts represent the internal service layer that manages application state, data persistence, and business logic.

All contracts follow REST-like patterns for internal service communication and are designed to be testable with contract tests.

## Contract Structure

```
contracts/
├── README.md                    # This file
├── parameter-service.yaml       # Parameter management contracts
├── session-service.yaml         # Session management contracts
├── export-service.yaml          # Export functionality contracts
└── validation-service.yaml      # Data validation contracts
```

## Contract Testing Strategy

Each contract will have corresponding test files that:
- Define the expected request/response schemas
- Validate data structure and business rules
- Must fail initially (no implementation)
- Serve as living documentation for the service layer

## Contract 1: Parameter Service

**File**: [`parameter-service.yaml`](parameter-service.yaml)

**Purpose**: Manage parameter creation, updates, deletion, and categorization.

### Endpoints

#### POST /api/parameters
**Description**: Create a new parameter (text or image)

**Request Schema**:
```yaml
request:
  type: object
  required:
    - type
    - content
  properties:
    type:
      type: string
      enum: [text, image]
      description: Parameter type
    content:
      type: string
      description: Text content or base64 image data
    altText:
      type: string
      description: Required for image parameters
    metadata:
      type: object
      properties:
        size:
          type: integer
          description: File size in bytes
        mimeType:
          type: string
          description: MIME type for images
```

**Response Schema**:
```yaml
response:
  type: object
  required:
    - id
    - type
    - content
    - category
    - createdAt
  properties:
    id:
      type: string
      format: uuid
    type:
      type: string
      enum: [text, image]
    content:
      type: string
    category:
      type: string
      enum: [none, strengths, weaknesses]
    createdAt:
      type: string
      format: date-time
    updatedAt:
      type: string
      format: date-time
```

#### PUT /api/parameters/{id}
**Description**: Update an existing parameter

**Request Schema**:
```yaml
request:
  type: object
  properties:
    content:
      type: string
    altText:
      type: string
    category:
      type: string
      enum: [none, strengths, weaknesses]
```

**Response Schema**: Same as POST /api/parameters

#### DELETE /api/parameters/{id}
**Description**: Delete a parameter

**Response Schema**:
```yaml
response:
  type: object
  required:
    - success
    - message
  properties:
    success:
      type: boolean
    message:
      type: string
```

#### GET /api/parameters
**Description**: Get all parameters with optional filtering

**Query Parameters**:
```yaml
query:
  type: string
  enum: [text, image, all]
  default: all
  description: Filter by parameter type
  category:
    type: string
    enum: [none, strengths, weaknesses, all]
    default: all
    description: Filter by category
```

**Response Schema**:
```yaml
response:
  type: object
  required:
    - parameters
    - total
  properties:
    parameters:
      type: array
      items:
        $ref: '#/components/schemas/Parameter'
    total:
      type: integer
```

## Contract 2: Session Service

**File**: [`session-service.yaml`](session-service.yaml)

**Purpose**: Manage user sessions, persistence, and state restoration.

### Endpoints

#### POST /api/sessions
**Description**: Create a new session

**Request Schema**:
```yaml
request:
  type: object
  properties:
    name:
      type: string
      description: Optional session name
```

**Response Schema**:
```yaml
response:
  type: object
  required:
    - id
    - createdAt
    - parameters
  properties:
    id:
      type: string
      format: uuid
    createdAt:
      type: string
      format: date-time
    parameters:
      type: array
      items:
        $ref: '#/components/schemas/Parameter'
```

#### GET /api/sessions/current
**Description**: Get current session

**Response Schema**: Same as POST /api/sessions

#### PUT /api/sessions/current
**Description**: Update current session

**Request Schema**:
```yaml
request:
  type: object
  properties:
    parameters:
      type: array
      items:
        $ref: '#/components/schemas/Parameter'
```

#### DELETE /api/sessions/current
**Description**: Clear current session

**Response Schema**:
```yaml
response:
  type: object
  required:
    - success
    - message
  properties:
    success:
      type: boolean
    message:
      type: string
```

## Contract 3: Export Service

**File**: [`export-service.yaml`](export-service.yaml)

**Purpose**: Handle data export functionality for session results.

### Endpoints

#### POST /api/export/json
**Description**: Export session data as JSON

**Request Schema**:
```yaml
request:
  type: object
  required:
    - sessionId
  properties:
    sessionId:
      type: string
      format: uuid
    includeMetadata:
      type: boolean
      default: false
```

**Response Schema**:
```yaml
response:
  type: object
  required:
    - data
    - filename
    - mimeType
  properties:
    data:
      type: string
      description: Base64 encoded JSON data
    filename:
      type: string
      description: Suggested filename
    mimeType:
      type: string
      default: application/json
```

#### POST /api/export/csv
**Description**: Export text parameters as CSV

**Request Schema**: Same as POST /api/export/json

**Response Schema**:
```yaml
response:
  type: object
  required:
    - data
    - filename
    - mimeType
  properties:
    data:
      type: string
      description: CSV data
    filename:
      type: string
      description: Suggested filename
    mimeType:
      type: string
      default: text/csv
```

## Contract 4: Validation Service

**File**: [`validation-service.yaml`](validation-service.yaml)

**Purpose**: Handle data validation and business rule enforcement.

### Endpoints

#### POST /api/validate/parameter
**Description**: Validate parameter data

**Request Schema**:
```yaml
request:
  type: object
  required:
    - type
    - content
  properties:
    type:
      type: string
      enum: [text, image]
    content:
      type: string
    altText:
      type: string
    metadata:
      type: object
```

**Response Schema**:
```yaml
response:
  type: object
  required:
    - valid
    - errors
  properties:
    valid:
      type: boolean
    errors:
      type: array
      items:
        type: object
        properties:
          field:
            type: string
          message:
            type: string
          code:
            type: string
```

#### GET /api/validate/storage
**Description**: Check localStorage availability and quota

**Response Schema**:
```yaml
response:
  type: object
  required:
    - available
    - quota
    - usage
    - remaining
  properties:
    available:
      type: boolean
    quota:
      type: integer
      description: Total storage quota in bytes
    usage:
      type: integer
      description: Current usage in bytes
    remaining:
      type: integer
      description: Remaining storage in bytes
```

## Data Schema Definitions

```yaml
components:
  schemas:
    Parameter:
      type: object
      required:
        - id
        - type
        - content
        - category
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        type:
          type: string
          enum: [text, image]
        content:
          type: string
        altText:
          type: string
        category:
          type: string
          enum: [none, strengths, weaknesses]
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time
        metadata:
          type: object
          properties:
            size:
              type: integer
            mimeType:
              type: string
            originalName:
              type: string
```

## Error Handling

All endpoints return standardized error responses:

```yaml
ErrorResponse:
  type: object
  required:
    - error
    - message
    - timestamp
  properties:
    error:
      type: string
      enum: [VALIDATION_ERROR, NOT_FOUND, INTERNAL_ERROR, STORAGE_ERROR]
    message:
      type: string
    timestamp:
      type: string
      format: date-time
    details:
      type: object
```

## Security Considerations

- All data is validated before processing
- Client-side only - no external API calls
- localStorage quota is checked before large operations
- File uploads are validated for size and type
- No sensitive data is stored or transmitted

## Testing Strategy

Each contract will have corresponding test files:

1. **Contract Tests**: Validate request/response schemas
2. **Integration Tests**: Test service layer interactions
3. **Unit Tests**: Test individual service functions

All tests must be written before implementation and must fail initially.

---
*Contract definitions completed for Phase 1 - Ready for task generation*