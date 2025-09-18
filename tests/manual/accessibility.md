# Accessibility Test Scenarios

**Test Type**: Manual Accessibility Testing
**Target**: WCAG 2.1 AA compliance and inclusive design
**Prerequisites**: Web app loaded, accessibility tools available

## Screen Reader Testing

### T013.1: Screen Reader Navigation
**Objective**: Test basic screen reader functionality
**Setup**: NVDA, JAWS, or VoiceOver enabled
**Steps**:
1. Navigate through app using screen reader
2. Test heading structure (H1, H2)
3. Navigate by landmarks (main, navigation)
4. Test skip links functionality

**Expected Results**:
- Logical heading hierarchy announced
- All interactive elements accessible
- Skip links work correctly
- Landmarks properly identified
- Content read in logical order

### T013.2: Parameter Announcement
**Objective**: Test screen reader parameter descriptions
**Setup**: Parameters in different states
**Steps**:
1. Navigate to parameter buttons
2. Listen to announcements
3. Test categorized vs uncategorized
4. Check image parameter alt text

**Expected Results**:
- Parameter content read clearly
- Category status announced
- Image alt text provided
- Position information if relevant
- Interactive state clear

### T013.3: Drag Operation Announcements
**Objective**: Test screen reader support for drag operations
**Steps**:
1. Focus on parameter
2. Initiate keyboard drag (Space)
3. Move using arrow keys
4. Listen to zone announcements
5. Complete drop (Enter)

**Expected Results**:
- Drag start announced
- Current position described
- Available drop zones announced
- Drop completion confirmed
- Category change communicated

### T013.4: Form and Modal Accessibility
**Objective**: Test screen reader support for forms
**Steps**:
1. Open parameter creation modal
2. Navigate form fields
3. Test error announcements
4. Submit form

**Expected Results**:
- Form labels properly associated
- Required fields announced
- Error messages read immediately
- Form submission status clear
- Modal focus management correct

## Keyboard Navigation Testing

### T013.5: Tab Order and Focus Management
**Objective**: Test logical tab order throughout app
**Steps**:
1. Tab through entire interface
2. Note focus order
3. Test Shift+Tab reverse navigation
4. Verify no keyboard traps

**Expected Results**:
- Logical tab order maintained
- All interactive elements reachable
- Focus indicators visible
- No keyboard traps
- Skip links accessible first

### T013.6: Keyboard Shortcuts
**Objective**: Test application keyboard shortcuts
**Shortcuts to Test**:
- Tab: Next focusable element
- Shift+Tab: Previous focusable element
- Enter: Activate button/link
- Space: Activate button, start drag
- Escape: Close modal, cancel drag
- Arrow keys: Navigate between parameters
- S: Quick categorize to Strengths
- W: Quick categorize to Weaknesses
- U: Return to Uncategorized

**Expected Results**:
- All shortcuts work as expected
- Shortcuts don't conflict
- Visual feedback for shortcuts
- Help documentation available

### T013.7: Focus Indicators
**Objective**: Test visual focus indicators
**Steps**:
1. Navigate using keyboard only
2. Check focus visibility on all elements
3. Test in different themes
4. Verify focus doesn't disappear

**Expected Results**:
- Clear focus outlines on all elements
- High contrast focus indicators
- Focus visible in all themes
- Focus indicators meet WCAG contrast requirements

### T013.8: Modal Focus Management
**Objective**: Test focus management in modal dialogs
**Steps**:
1. Open parameter creation modal
2. Verify focus moves to modal
3. Tab within modal only
4. Close modal and check focus return

**Expected Results**:
- Focus trapped within modal
- Focus returns to trigger element
- Escape key closes modal
- Background content not accessible

## Color and Contrast Testing

### T013.9: Color Contrast Compliance
**Objective**: Verify WCAG AA color contrast ratios
**Tool**: Color contrast analyzer
**Elements to Test**:
- Text on background (4.5:1 minimum)
- Button text on button background
- Focus indicators (3:1 minimum)
- Category color coding
- Error messages

**Expected Results**:
- All text meets 4.5:1 contrast ratio
- Interactive elements meet 3:1 ratio
- Color is not sole means of conveying information
- High contrast mode supported

### T013.10: Color Blindness Testing
**Objective**: Test app usability for color blind users
**Simulation**: Use color blindness simulator
**Types to Test**:
- Protanopia (red-blind)
- Deuteranopia (green-blind)
- Tritanopia (blue-blind)
- Monochromacy (total color blindness)

**Expected Results**:
- Information distinguishable without color
- Category differentiation maintains meaning
- Interactive states clear
- Icons/patterns supplement color coding

### T013.11: High Contrast Mode
**Objective**: Test Windows High Contrast mode support
**Setup**: Enable Windows High Contrast
**Steps**:
1. Navigate through application
2. Test all interactive elements
3. Verify drag operations work
4. Check modal dialogs

**Expected Results**:
- All content visible in high contrast
- Interactive elements clearly distinguished
- Drag operations maintain visibility
- No information lost

## Motor Accessibility Testing

### T013.12: Large Click Targets
**Objective**: Verify touch targets meet size requirements
**Measurement**: Minimum 44x44px touch targets
**Elements to Test**:
- Parameter buttons
- Toolbar buttons
- Modal controls
- Close buttons

**Expected Results**:
- All touch targets ≥ 44x44px
- Adequate spacing between targets
- Easy to tap on mobile devices
- No accidental activations

### T013.13: Drag Alternative Methods
**Objective**: Test alternatives to drag-and-drop
**Methods to Test**:
- Context menu categorization
- Keyboard shortcuts
- Button-based categorization
- Voice control compatibility

**Expected Results**:
- Multiple ways to categorize parameters
- Keyboard-only categorization possible
- Context menus accessible
- Voice commands work

### T013.14: Reduced Motion Support
**Objective**: Test prefers-reduced-motion support
**Setup**: Enable reduced motion preference
**Steps**:
1. Perform drag operations
2. Test animations
3. Check transitions
4. Verify functionality preserved

**Expected Results**:
- Animations significantly reduced
- Essential motion only
- Functionality fully preserved
- No motion-induced discomfort

## Cognitive Accessibility Testing

### T013.15: Clear Instructions and Feedback
**Objective**: Test clarity of instructions and feedback
**Areas to Evaluate**:
- Onboarding instructions
- Error messages
- Success confirmations
- Help documentation

**Expected Results**:
- Instructions use simple language
- Error messages are actionable
- Success states clearly communicated
- Help available when needed

### T013.16: Consistent Interface Patterns
**Objective**: Verify consistent interaction patterns
**Steps**:
1. Test similar actions across app
2. Check button placement consistency
3. Verify consistent terminology
4. Test predictable behaviors

**Expected Results**:
- Consistent interaction patterns
- Predictable element placement
- Same actions work similarly throughout
- Terminology consistent

### T013.17: Session Recovery and Auto-save
**Objective**: Test support for cognitive disabilities
**Steps**:
1. Start creating parameters
2. Simulate interruption
3. Return to app
4. Verify work preserved

**Expected Results**:
- Auto-save prevents data loss
- Session recovery available
- Clear indication of save status
- Easy to resume work

## Assistive Technology Testing

### T013.18: Voice Control Testing
**Objective**: Test voice control software compatibility
**Setup**: Dragon NaturallySpeaking or Voice Control
**Steps**:
1. Navigate using voice commands
2. Create parameters via voice
3. Categorize using voice
4. Test form completion

**Expected Results**:
- Voice commands recognized
- All actions possible via voice
- Clear voice command feedback
- No voice control conflicts

### T013.19: Switch Control Testing
**Objective**: Test switch navigation support
**Setup**: Switch control or simulation
**Steps**:
1. Navigate using switch input
2. Test parameter selection
3. Test categorization
4. Verify all features accessible

**Expected Results**:
- Switch navigation works smoothly
- All features accessible
- Clear scanning patterns
- Reasonable timing intervals

### T013.20: Eye Tracking Support
**Objective**: Test eye tracking software compatibility
**Setup**: Eye tracking device/software
**Steps**:
1. Navigate using eye tracking
2. Test dwell clicking
3. Test parameter interaction
4. Verify smooth operation

**Expected Results**:
- Eye tracking works accurately
- Dwell times appropriate
- No false activations
- Smooth eye navigation

## Mobile Accessibility Testing

### T013.21: Mobile Screen Reader Testing
**Objective**: Test mobile screen reader support
**Setup**: iOS VoiceOver or Android TalkBack
**Steps**:
1. Navigate app using gestures
2. Test parameter interaction
3. Test drag operations
4. Check modal accessibility

**Expected Results**:
- Touch exploration works
- Gestures function correctly
- Content properly announced
- Navigation intuitive

### T013.22: Mobile Magnification Testing
**Objective**: Test app with mobile magnification
**Setup**: iOS Zoom or Android Magnification
**Steps**:
1. Enable magnification
2. Navigate through app
3. Test drag operations
4. Verify layout adapts

**Expected Results**:
- Content remains usable when magnified
- Layout doesn't break
- Drag operations work with magnification
- Text remains readable

### T013.23: Mobile Touch Accommodations
**Objective**: Test touch accommodation features
**Setup**: iOS AssistiveTouch or Android accessibility features
**Steps**:
1. Test with touch accommodations
2. Verify gesture alternatives
3. Test with external switches
4. Check voice control integration

**Expected Results**:
- Touch accommodations work
- Alternative gestures available
- External devices supported
- Voice integration functions

## Testing Tools and Validation

### T013.24: Automated Accessibility Testing
**Objective**: Run automated accessibility scans
**Tools**: axe-core, WAVE, Lighthouse
**Steps**:
1. Run axe-core automated scan
2. Check WAVE web accessibility evaluation
3. Run Lighthouse accessibility audit
4. Address any issues found

**Expected Results**:
- No critical accessibility violations
- WCAG 2.1 AA compliance achieved
- High Lighthouse accessibility score
- Manual testing confirms automated results

### T013.25: User Testing with Disabilities
**Objective**: Conduct testing with actual users
**Participants**: Users with various disabilities
**Tasks**:
1. Create and categorize parameters
2. Export session data
3. Navigate using assistive technology
4. Provide feedback on usability

**Expected Results**:
- Tasks completed successfully
- Positive user feedback
- Identified improvements implemented
- Real-world usability confirmed

## Pass Criteria
- WCAG 2.1 AA compliance achieved
- All interactive elements keyboard accessible
- Screen readers work with all content
- Color contrast meets requirements
- Motor accessibility features functional
- Cognitive accessibility support adequate
- Mobile accessibility features work
- Automated testing passes
- User testing feedback positive

## Testing Checklist
```
☐ Screen reader navigation
☐ Keyboard-only navigation
☐ Focus management
☐ Color contrast validation
☐ High contrast mode support
☐ Reduced motion support
☐ Touch target sizing
☐ Alternative interaction methods
☐ Voice control compatibility
☐ Mobile accessibility features
☐ Automated testing tools
☐ User testing with disabilities
```

## Accessibility Statement Template
```
This application aims to conform to WCAG 2.1 AA standards.

Supported features:
- Screen reader compatibility
- Keyboard navigation
- High contrast support
- Reduced motion options
- Touch accessibility
- Voice control support

Known issues: [List any temporary limitations]
Contact: [Accessibility feedback contact]
Last updated: [Date]
```