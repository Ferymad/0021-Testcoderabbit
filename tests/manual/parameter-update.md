# Parameter Update Test Scenarios

**Test Type**: Manual Contract Validation
**Target Contract**: `updateParameter` operation from `parameter-operations.json`
**Prerequisites**: Parameters exist in session, web app loaded

## Test Scenarios

### T008.1: Update Parameter Content - Text
**Objective**: Verify text parameter content updates
**Setup**: Create a text parameter with content "Original text"
**Steps**:
1. Right-click or double-click on text parameter
2. Select "Edit" from context menu or open edit modal
3. Change content to "Updated text content"
4. Save changes

**Expected Results**:
- Parameter content updated to new value
- UpdatedAt timestamp modified
- Parameter remains in same position/category
- Visual update in UI immediately
- No duplication or data loss

**Contract Validation**:
- Input: `{ id: "param-uuid", content: "Updated text content" }`
- Output: Updated Parameter object with new content and timestamp
- No errors thrown

### T008.2: Update Parameter Position - Drag
**Objective**: Verify parameter position updates via drag
**Setup**: Create parameter in uncategorized pool
**Steps**:
1. Click and hold parameter
2. Drag to new position within same container
3. Release mouse
4. Verify position persisted

**Expected Results**:
- Parameter moves to new x,y coordinates
- Position data updated in storage
- Smooth animation during drag
- No overlap with other parameters
- Position constraints respected (within bounds)

**Contract Validation**:
- Input: `{ id: "param-uuid", position: { x: 150, y: 75 } }`
- Output: Parameter with updated position coordinates
- No errors thrown

### T008.3: Update Parameter Alt Text - Image
**Objective**: Verify image parameter alt text updates
**Setup**: Create image parameter with alt text "Original description"
**Steps**:
1. Open image parameter edit dialog
2. Change alt text to "Updated image description"
3. Save changes
4. Verify accessibility tools read new text

**Expected Results**:
- Alt text updated in parameter data
- Screen readers announce new description
- Image tooltip shows updated text
- Accessibility score maintained

**Contract Validation**:
- Input: `{ id: "param-uuid", altText: "Updated image description" }`
- Output: Parameter with updated altText field
- No errors thrown

### T008.4: Update Non-Existent Parameter
**Objective**: Test error handling for invalid parameter ID
**Steps**:
1. Attempt to update parameter with fake UUID
2. Use valid update data but invalid ID

**Expected Results**:
- Error: PARAMETER_NOT_FOUND
- Clear error message to user
- No changes to existing parameters
- App remains stable

**Contract Validation**:
- Input: `{ id: "non-existent-uuid", content: "New content" }`
- Output: Error with code PARAMETER_NOT_FOUND
- Proper error handling

### T008.5: Update Parameter - Invalid Data
**Objective**: Test validation of update data
**Test Cases**:

#### Empty Content Update
- Input: `{ id: "valid-uuid", content: "" }`
- Expected: Error - INVALID_UPDATE

#### Content Too Long
- Input: `{ id: "valid-uuid", content: "A".repeat(101) }`
- Expected: Error - INVALID_UPDATE

#### Invalid Position
- Input: `{ id: "valid-uuid", position: { x: -50, y: -100 } }`
- Expected: Error - INVALID_UPDATE

#### Invalid Alt Text (too long)
- Input: `{ id: "valid-uuid", altText: "A".repeat(201) }`
- Expected: Error - INVALID_UPDATE

### T008.6: Update Parameter Z-Index
**Objective**: Verify z-index updates for layering
**Setup**: Create multiple overlapping parameters
**Steps**:
1. Select parameter that should be on top
2. Use "Bring to Front" action
3. Verify z-index updated
4. Check visual layering correct

**Expected Results**:
- Parameter z-index increased
- Visual stacking order updated
- Other parameters' z-index adjusted if needed
- No visual artifacts

**Contract Validation**:
- Input: `{ id: "param-uuid", position: { x: 100, y: 50, zIndex: 10 } }`
- Output: Parameter with updated z-index
- Proper layering in UI

### T008.7: Bulk Position Updates
**Objective**: Test updating multiple parameter positions
**Setup**: Create 5 parameters in grid layout
**Steps**:
1. Select multiple parameters
2. Drag selection to new area
3. Verify all positions updated correctly

**Expected Results**:
- All selected parameters moved
- Relative positions maintained
- All updates saved to storage
- Smooth group animation

### T008.8: Update During Drag Operation
**Objective**: Test position updates during active drag
**Steps**:
1. Start dragging parameter
2. Verify position updates in real-time
3. Complete or cancel drag
4. Check final position saved

**Expected Results**:
- Position updates continuously during drag
- Final position saved on drop
- Intermediate positions not persisted unnecessarily
- Smooth performance during drag

### T008.9: Update Parameter While Categorized
**Objective**: Test updates to categorized parameters
**Setup**: Parameter in "Strengths" category
**Steps**:
1. Edit parameter content
2. Update position within category
3. Verify category assignment maintained

**Expected Results**:
- Content updated successfully
- Parameter remains in same category
- Position updated within category bounds
- Category statistics accurate

## Error Recovery Testing

### T008.10: Update During Storage Failure
**Objective**: Test update behavior when storage fails
**Simulation**: Temporarily disable localStorage
**Steps**:
1. Attempt parameter update
2. Verify error handling
3. Re-enable storage
4. Retry update

**Expected Results**:
- Clear error message about storage
- No partial updates applied
- Retry mechanism available
- Data consistency maintained

## Pass Criteria
- All valid updates complete successfully
- Invalid updates show appropriate errors
- UI updates reflect data changes immediately
- No data corruption or loss
- Proper error recovery mechanisms
- Performance remains smooth during updates

## Test Data
```javascript
// Valid update scenarios
{
  id: "550e8400-e29b-41d4-a716-446655440000",
  content: "Updated parameter content",
  position: { x: 200, y: 150, zIndex: 5 }
}

{
  id: "550e8400-e29b-41d4-a716-446655440001",
  altText: "Updated accessibility description"
}

// Invalid update scenarios
{
  id: "invalid-uuid-format",
  content: "Valid content"
}

{
  id: "550e8400-e29b-41d4-a716-446655440000",
  content: "", // Empty content
  position: { x: -50, y: -50 } // Invalid position
}
```

## Browser Compatibility
- Test on Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- Verify touch interactions on mobile devices
- Test with different input methods (mouse, touch, keyboard)
- Validate accessibility across different screen readers