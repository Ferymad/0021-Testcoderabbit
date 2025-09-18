# Parameter Creation Test Scenarios

**Test Type**: Manual Contract Validation
**Target Contract**: `createParameter` operation from `parameter-operations.json`
**Prerequisites**: Web app loaded, storage available

## Test Scenarios

### T007.1: Create Text Parameter - Valid Input
**Objective**: Verify text parameter creation with valid input
**Steps**:
1. Click "Add Text Parameter" button
2. Enter text: "Sample parameter text" (within 1-100 char limit)
3. Click "Create" or press Enter
4. Verify parameter appears in uncategorized pool

**Expected Results**:
- Parameter created with unique UUID
- Content matches input text
- Category is null (uncategorized)
- Position assigned automatically
- CreatedAt timestamp set
- Parameter visible in parameters pool

**Contract Validation**:
- Input: `{ type: "text", content: "Sample parameter text" }`
- Output: Valid Parameter object with all required fields
- No errors thrown

### T007.2: Create Text Parameter - Edge Cases
**Objective**: Test text parameter creation edge cases
**Test Cases**:

#### Minimum Length (1 character)
- Input: "A"
- Expected: Success, parameter created

#### Maximum Length (100 characters)
- Input: "A".repeat(100)
- Expected: Success, parameter created

#### Empty Content
- Input: ""
- Expected: Error - INVALID_INPUT

#### Exceeds Maximum Length
- Input: "A".repeat(101)
- Expected: Error - INVALID_INPUT

### T007.3: Create Image Parameter - Valid Input
**Objective**: Verify image parameter creation with valid image file
**Steps**:
1. Click "Add Image Parameter" button
2. Select valid image file (PNG, JPG, GIF, WebP)
3. Enter alt text: "Description of image"
4. Click "Create"

**Expected Results**:
- Parameter created with image data URL
- Alt text stored for accessibility
- File metadata captured (size, type, original name)
- Parameter visible in pool with image preview

**Contract Validation**:
- Input: `{ type: "image", content: "data:image/png;base64,...", altText: "Description" }`
- Output: Valid Parameter object with image-specific metadata
- No errors thrown

### T007.4: Create Image Parameter - File Validation
**Objective**: Test image file validation and error handling
**Test Cases**:

#### Valid Image Types
- PNG file: Should succeed
- JPG file: Should succeed
- GIF file: Should succeed
- WebP file: Should succeed

#### Invalid File Types
- PDF file: Should show error
- Text file: Should show error
- No file selected: Should show error

#### File Size Limits
- Small image (< 1MB): Should succeed
- Large image (> 5MB): Should show warning or resize

### T007.5: Create Parameter - Storage Errors
**Objective**: Test error handling for storage limitations
**Simulation Steps**:
1. Fill localStorage to near capacity
2. Attempt to create large image parameter
3. Verify error handling

**Expected Results**:
- Error: STORAGE_FULL
- User-friendly error message displayed
- No partial parameter creation
- App remains functional

### T007.6: Create Parameter - Maximum Count
**Objective**: Test behavior at maximum parameter limit (100 parameters)
**Steps**:
1. Create 100 parameters (script or manual)
2. Attempt to create 101st parameter
3. Verify error handling

**Expected Results**:
- Error: STORAGE_FULL with max count message
- Clear indication of limit reached
- Suggestion to delete existing parameters

### T007.7: Create Parameter - Position Assignment
**Objective**: Verify automatic position assignment
**Steps**:
1. Create multiple parameters
2. Verify each has unique position
3. Check parameters don't overlap

**Expected Results**:
- Each parameter gets x,y coordinates
- No overlapping positions in pool
- Positions within container bounds
- Z-index properly assigned

## Pass Criteria
- All valid inputs create parameters successfully
- All invalid inputs show appropriate errors
- Error messages match contract specifications
- No app crashes or broken states
- Proper cleanup on errors

## Test Data
```javascript
// Valid text parameter
{
  type: "text",
  content: "Project management skills",
  position: { x: 100, y: 50 }
}

// Valid image parameter
{
  type: "image",
  content: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==",
  altText: "Red pixel example",
  position: { x: 200, y: 100 }
}

// Invalid inputs for error testing
{
  type: "text",
  content: "" // Empty content
}

{
  type: "video", // Invalid type
  content: "video data"
}
```

## Notes
- Test with different screen sizes and zoom levels
- Verify accessibility with screen readers
- Test keyboard-only parameter creation
- Validate on different browsers (Chrome, Firefox, Safari, Edge)