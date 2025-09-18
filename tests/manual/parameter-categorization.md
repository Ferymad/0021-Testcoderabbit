# Parameter Categorization Test Scenarios

**Test Type**: Manual Contract Validation
**Target Contract**: `categorizeParameter` operation from `parameter-operations.json`
**Prerequisites**: Parameters exist, drag-and-drop enabled

## Test Scenarios

### T009.1: Drag Parameter to Strengths Category
**Objective**: Verify parameter categorization via drag-and-drop
**Setup**: Create text parameter in uncategorized pool
**Steps**:
1. Click and hold parameter in pool
2. Drag parameter over "Strengths" drop zone
3. Verify drop zone highlights
4. Release to drop parameter
5. Verify parameter appears in Strengths category

**Expected Results**:
- Parameter moves to Strengths category
- Category assignment updated in data
- Parameter count updated (+1 Strengths)
- Position updated to category coordinates
- Smooth drop animation

**Contract Validation**:
- Input: `{ parameterId: "param-uuid", categoryId: "strengths", position: { x: 50, y: 100 } }`
- Output: Parameter with category "strengths" and new position
- No errors thrown

### T009.2: Drag Parameter to Weaknesses Category
**Objective**: Verify categorization to Weaknesses
**Setup**: Create image parameter in uncategorized pool
**Steps**:
1. Drag image parameter to "Weaknesses" drop zone
2. Verify visual feedback during drag
3. Drop parameter in zone
4. Check categorization successful

**Expected Results**:
- Parameter assigned to "weaknesses" category
- Visual feedback during drag operation
- Drop zone highlights appropriately
- Category statistics updated

### T009.3: Recategorize Parameter (Strengths to Weaknesses)
**Objective**: Test moving parameter between categories
**Setup**: Parameter already in Strengths category
**Steps**:
1. Drag parameter from Strengths to Weaknesses
2. Verify it removes from Strengths
3. Verify it adds to Weaknesses
4. Check counts updated correctly

**Expected Results**:
- Parameter removed from Strengths (-1)
- Parameter added to Weaknesses (+1)
- Only appears in one category
- Position updated for new category

### T009.4: Remove Parameter from Category (to Uncategorized)
**Objective**: Test uncategorizing parameters
**Setup**: Parameter in Weaknesses category
**Steps**:
1. Drag parameter from category back to uncategorized pool
2. Verify category assignment cleared
3. Check parameter appears in pool

**Expected Results**:
- Parameter category set to null
- Appears in uncategorized pool
- Category count decremented (-1)
- Position updated for pool area

**Contract Validation**:
- Input: `{ parameterId: "param-uuid", categoryId: null }`
- Output: Parameter with category null
- No errors thrown

### T009.5: Invalid Drop Zones
**Objective**: Test dropping on invalid areas
**Test Cases**:

#### Drop on Header Area
- Drag to header: Should return to original position
- No category change

#### Drop on Toolbar
- Drag to toolbar: Should return to original position
- No category change

#### Drop Outside App Area
- Drag outside browser: Should return to original position
- No category change

#### Drop on Same Category
- Drag within same category: Position update only
- No category change

### T009.6: Keyboard Categorization
**Objective**: Test keyboard-based categorization
**Setup**: Parameter selected with keyboard focus
**Steps**:
1. Use Tab to focus on parameter
2. Press 'S' key for Strengths
3. Press 'W' key for Weaknesses
4. Press 'U' key for Uncategorized

**Expected Results**:
- Keyboard shortcuts work
- Visual feedback provided
- Screen reader announces changes
- Same result as drag-and-drop

### T009.7: Multiple Parameter Categorization
**Objective**: Test bulk categorization operations
**Setup**: Multiple parameters selected
**Steps**:
1. Select 3 parameters (Ctrl+click)
2. Drag selection to Strengths category
3. Verify all parameters categorized

**Expected Results**:
- All selected parameters moved
- Category counts updated correctly
- No parameters left behind
- Group animation smooth

### T009.8: Category Drop Zone Visual Feedback
**Objective**: Test visual feedback during drag operations
**Steps**:
1. Start dragging parameter
2. Hover over different drop zones
3. Move away from zones
4. Complete or cancel drop

**Visual Feedback Validation**:
- Drop zones highlight on hover
- Invalid zones show "no drop" cursor
- Valid zones show "can drop" cursor
- Highlights clear on drag end
- Color coding matches category

### T009.9: Category Statistics Updates
**Objective**: Verify category counters and statistics
**Setup**: Empty categories
**Steps**:
1. Add parameters to each category
2. Verify counts increment
3. Remove parameters
4. Verify counts decrement

**Expected Results**:
- Counters always accurate
- Text/image breakdowns correct
- Real-time updates
- No negative counts

### T009.10: Error Handling - Invalid Parameter
**Objective**: Test categorization with invalid parameter ID
**Simulation**: Attempt categorization with non-existent ID
**Steps**:
1. Call categorizeParameter with fake UUID
2. Verify error handling

**Expected Results**:
- Error: PARAMETER_NOT_FOUND
- No category changes
- Clear error message
- App stability maintained

**Contract Validation**:
- Input: `{ parameterId: "fake-uuid", categoryId: "strengths" }`
- Output: Error with code PARAMETER_NOT_FOUND

### T009.11: Error Handling - Invalid Category
**Objective**: Test categorization with invalid category ID
**Steps**:
1. Attempt to categorize to non-existent category
2. Verify error handling

**Expected Results**:
- Error: INVALID_CATEGORY
- Parameter remains in original category
- Clear error message

**Contract Validation**:
- Input: `{ parameterId: "valid-uuid", categoryId: "invalid-category" }`
- Output: Error with code INVALID_CATEGORY

### T009.12: Drag Performance Testing
**Objective**: Test drag performance with many parameters
**Setup**: Create 50+ parameters
**Steps**:
1. Drag parameters between categories
2. Monitor performance metrics
3. Verify smooth animations

**Performance Criteria**:
- Drag response time < 100ms
- Animation frame rate 60fps
- No lag during drag operations
- Memory usage stable

### T009.13: Touch Device Categorization
**Objective**: Test categorization on touch devices
**Setup**: Use touch device or browser dev tools
**Steps**:
1. Touch and hold parameter
2. Drag to category using touch
3. Verify touch feedback

**Expected Results**:
- Touch drag works smoothly
- Visual feedback for touch
- No scroll interference
- Proper touch event handling

## Accessibility Testing

### T009.14: Screen Reader Categorization
**Objective**: Test categorization with screen readers
**Steps**:
1. Use screen reader to navigate
2. Categorize parameters via keyboard
3. Verify announcements correct

**Expected Results**:
- Clear status announcements
- Category changes announced
- Position information provided
- Error messages accessible

## Pass Criteria
- All categorization methods work correctly
- Visual feedback is clear and consistent
- Error handling is robust
- Performance meets requirements (< 100ms response)
- Accessibility requirements met
- Data consistency maintained across operations

## Test Data
```javascript
// Valid categorization scenarios
{
  parameterId: "550e8400-e29b-41d4-a716-446655440000",
  categoryId: "strengths",
  position: { x: 75, y: 125 }
}

{
  parameterId: "550e8400-e29b-41d4-a716-446655440001",
  categoryId: "weaknesses",
  position: { x: 100, y: 200 }
}

{
  parameterId: "550e8400-e29b-41d4-a716-446655440002",
  categoryId: null // Uncategorize
}

// Invalid scenarios for error testing
{
  parameterId: "non-existent-uuid",
  categoryId: "strengths"
}

{
  parameterId: "550e8400-e29b-41d4-a716-446655440000",
  categoryId: "invalid-category"
}
```

## Device Testing
- Desktop: Mouse drag-and-drop
- Tablet: Touch drag-and-drop
- Mobile: Touch with haptic feedback
- Keyboard-only: Accessibility shortcuts
- Screen reader: NVDA, JAWS, VoiceOver