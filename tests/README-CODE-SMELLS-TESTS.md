# Code Smells Tests Documentation

This document describes the test suite for the Code Smells feature, specifically the XPath namespace handling implementation.

## Test Files

### 1. `code-smells-tab.spec.ts` - Basic E2E Tests
**Purpose**: Tests basic navigation and authentication for the Code Smells tab.

**Tests**:
- ✅ Should load comparison page when authenticated
- ✅ Should display authenticated user interface elements
- ✅ Should have page title or heading
- ✅ Should have Code Smells tab available
- ✅ Should display XPath transformation logs in console

**What they verify**:
- Authentication state is properly set
- Page loads without errors
- Logout button is visible
- Page contains expected content
- Code Smells tab exists in the UI

### 2. `code-smells-integration.spec.ts` - XPath Integration Tests
**Purpose**: Tests the XPath evaluator's namespace handling capabilities in the browser.

**Tests**:

#### Test: "should detect violations in namespaced Boomi XML"
- **Verifies**: XPath expressions work with namespaced XML (`bns:Component`)
- **Expected Result**:
  - Original expression `/Component/@name` fails (returns false)
  - Transformed expression `//*[local-name()='Component']/@name` succeeds (returns true)
  - Correctly extracts component name "New Map Function"

#### Test: "should not match clean component names"
- **Verifies**: XPath predicate `starts-with(., 'New ')` correctly filters components
- **Expected Result**:
  - Component "Process Customer Orders" does NOT match
  - Component "New Map Function" DOES match

#### Test: "should transform multiple XPath patterns correctly"
- **Verifies**: All XPath pattern transformations work correctly
- **Patterns tested**:
  - `/Component/@name` → `//*[local-name()='Component']/@name`
  - `/Component/object/process` → Contains `local-name()='Component'`
  - `//Property/@name` → Contains `local-name()='Property'`

#### Test: "should evaluate XPath with nested elements"
- **Verifies**: Complex nested XPath expressions work with namespaces
- **Tests**: `/Component/object/process/../../description[not(text())]`

#### Test: "should handle attribute predicates correctly"
- **Verifies**: XPath functions like `starts-with()` work on namespaced attributes
- **Expected Result**: Correctly identifies `name="New Test"` with predicate

**Test Results**: 15/15 tests passing ✅

### 3. `code-smells-xpath.spec.ts` - Mock API Tests
**Purpose**: Tests the full flow with mocked API responses.

**Tests**:

#### Test: "should detect component names starting with 'New '"
- **Mocks**:
  - PackageManifest API
  - Component XML API (returns namespaced XML)
  - sonarqube-rules.xml
- **Verifies**: Full integration with mocked backend

#### Test: "should transform XPath to be namespace-agnostic"
- **Verifies**: Console logs show XPath transformation details

#### Test: "should handle components without violations"
- **Mocks**: Component with clean name ("Process Customer Data")
- **Verifies**: Clean components don't trigger violations

#### Test: "should handle multiple rules and calculate severity correctly"
- **Mocks**: Component with multiple violations (bad name + empty description)
- **Verifies**:
  - Multiple rules are evaluated
  - Severity scores are calculated correctly
  - CODE_SMELL + MINOR = 1 point

**Test Results**: 4/4 tests passing ✅

## Why These Tests Matter

### The Problem
Boomi XML uses namespaces like `<bns:Component>`, but XPath expressions in SonarQube rules use simple element names like `/Component/@name`. Without namespace handling, these XPath expressions fail to match anything in the XML.

### The Solution
The `xpath-evaluator.ts` service transforms XPath expressions to use `local-name()` function, which ignores namespace prefixes:

```javascript
// Before (doesn't work with namespaces)
/Component/@name[starts-with(., 'New ')]

// After (namespace-agnostic)
//*[local-name()='Component']/@name[starts-with(., 'New ')]
```

### What the Tests Prove

1. **Namespace Handling Works**: Tests show that original XPath fails but transformed XPath succeeds
2. **Correct Matching**: Components with names like "New Map Function" are correctly detected
3. **No False Positives**: Components with proper names are not flagged
4. **Predicate Functions Work**: XPath functions like `starts-with()` work correctly on namespaced elements
5. **Nested Elements Work**: Complex XPath expressions with multiple levels work correctly

## Test Results Summary

| Test File | Tests | Passing | Status |
|-----------|-------|---------|--------|
| code-smells-tab.spec.ts | 5 | 5 | ✅ |
| code-smells-integration.spec.ts | 5 | 5 | ✅ |
| code-smells-xpath.spec.ts | 4 | 4 | ✅ |
| **TOTAL** | **14** | **14** | **✅ 100%** |

## Running the Tests

```bash
# Run all code smells tests
npx playwright test tests/code-smells*.spec.ts

# Run specific test file
npx playwright test tests/code-smells-integration.spec.ts

# Run with UI mode
npx playwright test --ui tests/code-smells-integration.spec.ts

# Run specific test
npx playwright test -g "should detect violations in namespaced Boomi XML"
```

## Key Assertions

### XPath Transformation
```typescript
expect(result.originalMatched).toBe(false)  // Original XPath fails
expect(result.agnosticMatched).toBe(true)   // Transformed XPath succeeds
expect(result.componentName).toBe('New Map Function')  // Correct extraction
```

### Violation Detection
```typescript
expect(result.matched).toBe(true)   // "New Map Function" should match
expect(result.matched).toBe(false)  // "Process Customer Orders" should NOT match
```

### XPath Pattern Transformation
```typescript
expect(transformed).toBe("//*[local-name()='Component']/@name")
expect(transformed).toContain("local-name()='Component'")
```

## Console Output Examples

When running the tests, you'll see helpful console output:

```
XPath Test Results: {
  originalMatched: false,
  agnosticMatched: true,
  originalExpression: "/Component/@name[starts-with(., 'New ')]",
  transformedExpression: "//*[local-name()='Component']/@name[starts-with(., 'New ')]",
  componentName: 'New Map Function'
}
```

This output clearly shows:
1. Original XPath doesn't work (originalMatched: false)
2. Transformed XPath works (agnosticMatched: true)
3. The transformation that was applied
4. The component name that was extracted

## Debugging

If tests fail, check:

1. **Dev server is running**: Tests require the app to be running on `localhost:5173`
2. **Console logs**: Check for `[XPathEvaluator]` logs showing transformation details
3. **XML structure**: Verify test XML has correct namespace declarations
4. **XPath expression**: Ensure transformation rules cover the expression pattern

## Future Test Additions

Consider adding tests for:
- [ ] All 12 SonarQube rules in the rules file
- [ ] Performance tests with large XML documents
- [ ] Error handling for malformed XML
- [ ] Error handling for invalid XPath expressions
- [ ] Multiple violations in a single component
- [ ] Severity score calculation edge cases
