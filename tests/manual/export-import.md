# Export/Import Test Scenarios

**Test Type**: Manual Contract Validation
**Target Contract**: `exportSession`, `importSession` operations from `session-operations.json`
**Prerequisites**: Session with parameters, web app loaded

## Export Testing

### T011.1: Export Session as JSON
**Objective**: Verify JSON export functionality
**Setup**: Session with 5 parameters across categories
**Steps**:
1. Click "Export" button
2. Select "JSON" format
3. Click "Download"
4. Verify file downloaded
5. Open and validate JSON structure

**Expected Results**:
- JSON file downloaded with session data
- Filename includes timestamp
- All parameters included
- Category assignments preserved
- Settings and metadata included
- Valid JSON format

**Contract Validation**:
- Input: `{ format: "json", includeMetadata: true }`
- Output: `{ data: "...", filename: "session-export-2024-01-01.json", mimeType: "application/json", size: 1234 }`

### T011.2: Export Session as CSV
**Objective**: Verify CSV export for spreadsheet compatibility
**Setup**: Session with mixed text/image parameters
**Steps**:
1. Select "CSV" export format
2. Download CSV file
3. Open in spreadsheet application
4. Verify data structure and completeness

**Expected Results**:
- CSV file with proper headers
- Each parameter as separate row
- Category assignments in columns
- Image parameters handled appropriately
- Spreadsheet imports successfully

### T011.3: Export with Metadata
**Objective**: Test metadata inclusion in exports
**Steps**:
1. Export with includeMetadata: true
2. Verify metadata sections included
3. Check session statistics

**Expected Results**:
- Creation/modification timestamps
- Session statistics included
- Settings preserved in export
- Action history if available

### T011.4: Export without Metadata
**Objective**: Test minimal export for data portability
**Steps**:
1. Export with includeMetadata: false
2. Verify smaller file size
3. Check only essential data included

**Expected Results**:
- Smaller export file
- Only parameters and categories
- No timestamps or statistics
- Still valid for import

## Import Testing

### T011.5: Import Valid JSON Session
**Objective**: Test importing previously exported session
**Setup**: Valid JSON export file
**Steps**:
1. Click "Import" button
2. Select JSON file
3. Choose import options
4. Verify session loaded correctly

**Expected Results**:
- All parameters imported
- Categories populated correctly
- Positions preserved
- No data corruption

**Contract Validation**:
- Input: `{ data: "valid-json-string", merge: false }`
- Output: `{ success: true, parametersImported: 5, warnings: [] }`

### T011.6: Import with Merge Option
**Objective**: Test merging imported data with existing session
**Setup**: Current session with parameters, import file with different parameters
**Steps**:
1. Import with merge: true
2. Verify existing parameters preserved
3. Check new parameters added
4. Verify no duplicates

**Expected Results**:
- Existing parameters unchanged
- New parameters added
- Categories merged intelligently
- No ID conflicts

### T011.7: Import with Replace Option
**Objective**: Test replacing current session with imported data
**Setup**: Import with merge: false
**Steps**:
1. Import session with replace
2. Verify current session cleared
3. Check imported session active

**Expected Results**:
- Current session completely replaced
- All imported data loaded
- Settings updated if included
- Clean state with no remnants

### T011.8: Import Invalid Format
**Objective**: Test error handling for invalid import files
**Test Cases**:

#### Invalid JSON Structure
- Input: Malformed JSON file
- Expected: Error INVALID_FORMAT

#### Wrong File Type
- Input: Text file, image file
- Expected: Error INVALID_FORMAT

#### Empty File
- Input: Empty file
- Expected: Error INVALID_FORMAT

#### Truncated File
- Input: Partially corrupted file
- Expected: Error INVALID_FORMAT with recovery options

### T011.9: Import Version Incompatibility
**Objective**: Test handling of version mismatches in imports
**Setup**: Create export from different app version
**Steps**:
1. Attempt to import incompatible version
2. Verify version check
3. Check migration options offered

**Expected Results**:
- Error: VERSION_INCOMPATIBLE
- Clear explanation of version issue
- Migration options if available
- Option to force import with warnings

**Contract Validation**:
- Output: Error with code VERSION_INCOMPATIBLE

### T011.10: Large File Import
**Objective**: Test importing large session files
**Setup**: Create session with 100+ parameters
**Steps**:
1. Export large session
2. Import in fresh session
3. Monitor performance and progress

**Expected Results**:
- Import completes successfully
- Progress indicator shown
- Performance remains acceptable
- Memory usage controlled

### T011.11: Import with Warnings
**Objective**: Test import scenarios that generate warnings
**Test Cases**:

#### Missing Image Files
- Import with image references that can't be loaded
- Expected: Warning about missing images

#### Duplicate Parameter IDs
- Import with conflicting IDs
- Expected: Warning and ID regeneration

#### Unsupported Features
- Import using newer features
- Expected: Warning about feature compatibility

### T011.12: File Size Validation
**Objective**: Test handling of oversized import files
**Steps**:
1. Attempt to import very large file (>10MB)
2. Verify size validation
3. Check user feedback

**Expected Results**:
- File size limit enforced
- Clear error message
- Suggestion for file reduction
- No browser hang

### T011.13: Multiple File Import
**Objective**: Test importing multiple session files
**Setup**: Multiple export files
**Steps**:
1. Select multiple files for import
2. Choose merge strategy
3. Verify all files processed

**Expected Results**:
- All files imported successfully
- Intelligent merging of data
- No conflicts or duplicates
- Progress for each file shown

## Integration Testing

### T011.14: Export-Import Round Trip
**Objective**: Verify data integrity through export/import cycle
**Steps**:
1. Create complex session with all parameter types
2. Export as JSON
3. Clear session
4. Import exported file
5. Compare original vs imported data

**Expected Results**:
- Perfect data fidelity
- All parameters identical
- Categories preserved exactly
- Settings maintained
- Metadata consistent

### T011.15: Cross-Browser Compatibility
**Objective**: Test export/import across different browsers
**Steps**:
1. Export session in Chrome
2. Import file in Firefox
3. Verify compatibility
4. Test with Safari and Edge

**Expected Results**:
- Files work across all browsers
- No browser-specific issues
- Consistent behavior
- Same functionality available

### T011.16: Mobile Device Testing
**Objective**: Test export/import on mobile devices
**Steps**:
1. Export session on mobile browser
2. Share file via email/cloud
3. Import on desktop
4. Test reverse flow

**Expected Results**:
- Mobile export works smoothly
- File sharing integrates well
- Import successful on desktop
- Touch interface friendly

## Error Recovery

### T011.17: Network Interruption During Export
**Objective**: Test export robustness
**Simulation**: Disconnect during export
**Steps**:
1. Start large export operation
2. Disconnect network
3. Verify local operation continues

**Expected Results**:
- Export completes locally
- File download queued for reconnection
- No data loss
- User informed of status

### T011.18: Import Cancellation
**Objective**: Test user cancellation of import
**Steps**:
1. Start large file import
2. Cancel operation mid-process
3. Verify clean cancellation

**Expected Results**:
- Import stops immediately
- No partial data corruption
- Session state preserved
- Resources cleaned up

## Pass Criteria
- All export formats generate valid files
- Import handles all valid files correctly
- Error handling is comprehensive
- Performance acceptable for large files
- Data integrity maintained throughout
- Cross-platform compatibility verified

## Test Data
```javascript
// Valid export scenarios
{
  format: "json",
  includeMetadata: true
}

{
  format: "csv",
  includeMetadata: false
}

// Valid import scenarios
{
  data: '{"id":"session-123","version":"1.0.0","parameters":[...]}',
  merge: false
}

{
  data: '{"parameters":[{"id":"123","content":"test"}]}',
  merge: true
}

// Invalid scenarios for error testing
{
  data: 'invalid json{',
  merge: false
}

{
  data: '{"version":"2.0.0"}', // Future version
  merge: false
}
```

## File Format Examples

### JSON Export Structure
```json
{
  "exportedAt": "2024-01-01T12:00:00Z",
  "appVersion": "1.0.0",
  "session": {
    "id": "session-123",
    "parameters": [...],
    "categories": [...],
    "settings": {...}
  },
  "metadata": {
    "totalParameters": 5,
    "exportSize": "1.2KB"
  }
}
```

### CSV Export Structure
```
ID,Type,Content,Category,X,Y,CreatedAt
"123","text","Sample text","strengths",100,50,"2024-01-01"
"456","image","[IMAGE]","weaknesses",200,100,"2024-01-01"
```