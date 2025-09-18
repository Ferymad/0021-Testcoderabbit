# Session Persistence Test Scenarios

**Test Type**: Manual Contract Validation
**Target Contract**: `loadSession`, `saveSession`, `clearSession` operations from `session-operations.json`
**Prerequisites**: localStorage available, web app loaded

## Test Scenarios

### T010.1: Load Session - First Time User
**Objective**: Verify initial session creation for new users
**Setup**: Clear localStorage, fresh browser session
**Steps**:
1. Load web application
2. Verify default session created
3. Check example parameters loaded
4. Verify category structure initialized

**Expected Results**:
- New session ID generated
- Default categories (Strengths, Weaknesses) created
- Example parameters loaded for demo
- Settings initialized to defaults
- Metadata populated with creation time

**Contract Validation**:
- Input: `{}` (no sessionId provided)
- Output: Valid Session object with default data
- No errors thrown

### T010.2: Save Session - Auto-save
**Objective**: Test automatic session saving
**Setup**: Default session loaded
**Steps**:
1. Create new parameter
2. Wait for auto-save trigger (debounced)
3. Check localStorage updated
4. Verify savedAt timestamp updated

**Expected Results**:
- Session saved automatically after changes
- localStorage contains serialized session
- Backup created if enabled
- StorageUsed metrics updated
- No performance impact

**Contract Validation**:
- Input: `{ session: validSessionObject, createBackup: true }`
- Output: `{ success: true, savedAt: timestamp, storageUsed: bytes, backupCreated: true }`

### T010.3: Save Session - Manual Save
**Objective**: Test explicit session saving
**Steps**:
1. Make changes to parameters
2. Trigger manual save (Ctrl+S or button)
3. Verify immediate save operation
4. Check success feedback

**Expected Results**:
- Immediate save to localStorage
- User feedback confirmation
- Updated metadata
- Backup created if requested

### T010.4: Load Session - Existing User
**Objective**: Test loading saved session on return visit
**Setup**: Previous session exists in localStorage
**Steps**:
1. Close and reopen browser tab
2. Verify session loads automatically
3. Check all parameters restored
4. Verify categories and settings preserved

**Expected Results**:
- Previous session restored completely
- All parameters in correct categories
- Custom settings maintained
- Position data preserved
- No data loss

### T010.5: Load Session - Corrupted Data
**Objective**: Test recovery from corrupted session data
**Setup**: Manually corrupt localStorage session data
**Steps**:
1. Break JSON structure in localStorage
2. Reload application
3. Verify graceful error handling
4. Check fallback to default session

**Expected Results**:
- Error: SESSION_CORRUPTED
- Graceful fallback to default session
- User notified of data recovery
- Option to restore from backup
- App remains functional

**Contract Validation**:
- Output: Error with code SESSION_CORRUPTED
- Proper error handling workflow

### T010.6: Load Session - Version Mismatch
**Objective**: Test handling of incompatible session versions
**Setup**: Create session with different version number
**Steps**:
1. Save session with older/newer version
2. Attempt to load session
3. Verify version compatibility check

**Expected Results**:
- Error: VERSION_MISMATCH
- Clear explanation of version issue
- Option to migrate or reset
- Data migration if possible

**Contract Validation**:
- Output: Error with code VERSION_MISMATCH
- Version validation working

### T010.7: Clear Session - Reset to Defaults
**Objective**: Test session reset functionality
**Setup**: Session with custom parameters and settings
**Steps**:
1. Click "Clear All" button
2. Confirm reset operation
3. Verify session reset to defaults
4. Check example parameters loaded

**Expected Results**:
- All user parameters removed
- Categories reset to empty
- Settings preserved (if preserveSettings: true)
- Example parameters loaded
- New session ID generated

**Contract Validation**:
- Input: `{ preserveSettings: true }`
- Output: `{ success: true, newSessionId: "uuid", exampleParametersCount: 3 }`

### T010.8: Clear Session - Full Reset
**Objective**: Test complete session and settings reset
**Steps**:
1. Trigger full reset (preserveSettings: false)
2. Verify all data cleared
3. Check settings reset to defaults

**Expected Results**:
- All user data removed
- Settings reset to application defaults
- Fresh session state
- Example content loaded

### T010.9: Storage Quota Management
**Objective**: Test behavior when localStorage quota exceeded
**Setup**: Fill localStorage to near capacity
**Steps**:
1. Create large image parameters
2. Continue until storage quota reached
3. Verify quota exceeded handling

**Expected Results**:
- Error: STORAGE_QUOTA_EXCEEDED
- User warned about storage limits
- Option to clear old data
- Graceful degradation of functionality

**Contract Validation**:
- Output: Error with code STORAGE_QUOTA_EXCEEDED
- Proper quota management

### T010.10: Storage Unavailable
**Objective**: Test behavior when localStorage disabled
**Setup**: Disable localStorage in browser settings
**Steps**:
1. Attempt to save session
2. Attempt to load session
3. Verify fallback behavior

**Expected Results**:
- Error: STORAGE_UNAVAILABLE
- Fallback to memory-only mode
- User notified of limitation
- Basic functionality preserved

**Contract Validation**:
- Output: Error with code STORAGE_UNAVAILABLE
- Proper fallback mechanisms

### T010.11: Concurrent Session Management
**Objective**: Test multiple tab synchronization
**Setup**: Open app in multiple browser tabs
**Steps**:
1. Make changes in tab 1
2. Switch to tab 2
3. Verify changes synchronized
4. Make changes in tab 2
5. Check tab 1 updates

**Expected Results**:
- Changes synchronized across tabs
- No data conflicts
- Last write wins for conflicts
- Visual indicators for sync status

### T010.12: Session Backup and Recovery
**Objective**: Test backup creation and restore
**Steps**:
1. Enable backup creation
2. Make significant changes
3. Trigger backup creation
4. Simulate data loss
5. Restore from backup

**Expected Results**:
- Automatic backups created
- Backup metadata tracked
- Restore functionality works
- User can choose backup point
- Full data integrity maintained

### T010.13: Metadata Tracking
**Objective**: Verify session metadata accuracy
**Steps**:
1. Create session with parameters
2. Perform various operations
3. Check metadata updates
4. Verify statistics accuracy

**Expected Results**:
- CreatedAt timestamp accurate
- LastModified updates on changes
- TotalActions incremented correctly
- LastBackup timestamp tracked
- All metadata consistent

### T010.14: Performance Testing
**Objective**: Test save/load performance with large datasets
**Setup**: Create session with 100 parameters
**Steps**:
1. Measure save operation time
2. Measure load operation time
3. Check memory usage
4. Verify UI responsiveness

**Performance Criteria**:
- Save operation < 500ms
- Load operation < 1000ms
- Memory usage stable
- UI remains responsive

### T010.15: Data Migration Testing
**Objective**: Test upgrading from older session formats
**Setup**: Create mock old session format
**Steps**:
1. Load session with old format
2. Verify migration triggers
3. Check data preserved
4. Verify new format saved

**Expected Results**:
- Migration successful
- No data loss
- Format updated
- User notified of upgrade

## Error Recovery Testing

### T010.16: Network Interruption
**Objective**: Test save behavior during network issues
**Simulation**: Simulate offline condition
**Steps**:
1. Go offline during save operation
2. Verify local save continues
3. Check sync when back online

**Expected Results**:
- Local save unaffected
- Queue for later sync
- No data loss
- User informed of status

### T010.17: Browser Crash Recovery
**Objective**: Test recovery from unexpected browser close
**Setup**: Session with unsaved changes
**Steps**:
1. Force close browser during edit
2. Restart and reload app
3. Verify auto-recovery

**Expected Results**:
- Recent changes recovered
- Auto-save protected data
- User offered recovery options
- Minimal data loss

## Pass Criteria
- All save/load operations complete successfully
- Error handling is comprehensive and user-friendly
- Performance meets specified requirements
- Data integrity maintained across all scenarios
- Backup and recovery systems function correctly
- Version compatibility properly managed

## Test Data
```javascript
// Valid session object
{
  id: "session-2024-001",
  version: "1.0.0",
  parameters: [
    {
      id: "550e8400-e29b-41d4-a716-446655440000",
      type: "text",
      content: "Example parameter",
      category: null,
      position: { x: 100, y: 50, zIndex: 1 },
      createdAt: 1640995200000,
      updatedAt: 1640995200000
    }
  ],
  categories: [
    {
      id: "strengths",
      label: "Strengths",
      parameters: [],
      dropZone: { bounds: { x: 0, y: 0, width: 400, height: 300 } },
      stats: { totalParameters: 0, textParameters: 0, imageParameters: 0 }
    },
    {
      id: "weaknesses",
      label: "Weaknesses",
      parameters: [],
      dropZone: { bounds: { x: 0, y: 300, width: 400, height: 300 } },
      stats: { totalParameters: 0, textParameters: 0, imageParameters: 0 }
    }
  ],
  settings: {
    theme: "auto",
    animationsEnabled: true,
    autoSave: true
  },
  metadata: {
    createdAt: 1640995200000,
    lastModified: 1640995200000,
    totalActions: 0,
    lastBackup: null
  }
}

// Corrupted session for error testing
"{invalid json structure..."

// Old version for migration testing
{
  id: "old-session",
  version: "0.9.0",
  // old format data...
}
```

## Browser Compatibility
- Test localStorage support across browsers
- Verify quota handling differences
- Test private/incognito mode behavior
- Validate IndexedDB fallback if implemented