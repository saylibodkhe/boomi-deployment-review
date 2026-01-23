# Playwright Test Suite for Boomi Deployment Review

This directory contains end-to-end tests for the Boomi Deployment Review application using Playwright.

## Test Coverage

### 1. ComponentMetadataLoader Tests
Tests for the loading, progress, and error states of component metadata:
- Shows loading state when fetching components
- Shows success state after loading
- Shows progress during metadata fetch
- Handles error states gracefully with retry functionality

### 2. PackageSelector Dropdown Tests
Tests for the dropdown functionality:
- Opens dropdown when clicked
- Shows resolved component names from ComponentMetadata API
- Filters options when searching
- Shows subtitle with component ID and type

### 3. Deduplication Logic Tests
Tests to verify proper deduplication of components:
- Deduplicates components by componentId
- Keeps most recent version based on createdDate
- Displays correct total count after deduplication (3 instead of 4)

### 4. Selection Functionality Tests
Tests for selecting and managing selections:
- Selects component when clicked
- Changes selection when different option clicked
- Highlights selected option when dropdown reopened
- Clears selection when X button clicked
- Handles selection of deduplicated components correctly

### 5. Integration Tests
End-to-end workflow tests:
- Full workflow: load components, select, and verify
- localStorage persistence: cache survives page refresh

## Running the Tests

### Run all tests
```bash
npx playwright test
```

### Run specific test file
```bash
npx playwright test tests/component-metadata.spec.ts
```

### Run tests in a specific browser
```bash
npx playwright test --project=chromium
npx playwright test --project=firefox
npx playwright test --project=webkit
```

### Run tests in headed mode (watch the browser)
```bash
npx playwright test --headed
```

### Run tests with UI mode (interactive debugging)
```bash
npx playwright test --ui
```

### Debug a specific test
```bash
npx playwright test --debug
```

## Test Configuration

The tests are configured in [playwright.config.ts](../playwright.config.ts) with:
- **baseURL**: `http://localhost:5173` (Vite dev server)
- **webServer**: Automatically starts `npm run dev` before tests
- **browsers**: Chromium, Firefox, and WebKit
- **retries**: 2 on CI, 0 locally
- **timeout**: 30 seconds per test

## Mock Data

The tests use mocked Boomi API responses to ensure:
- Fast, reliable test execution
- No dependency on real Boomi API
- Predictable test data

### Mocked Endpoints:
- `POST /api/boomi/*/PackagedComponent/query` - Returns 4 packaged components (2 with duplicate componentId)
- `GET /api/boomi/*/ComponentMetadata/{id}` - Returns component metadata with resolved names
- `GET /api/boomi/*/Environment` - Returns 2 test environments
- `GET /api/boomi/*/Account/*` - Returns test account info

## Test Data

### Packaged Components (4 total, deduplicated to 3):
- `pkg-001` - comp-001 (iTunes Artist Lookup) - version 1.0 - 2025-01-20
- `pkg-002` - comp-001 (iTunes Artist Lookup) - version 1.1 - 2025-01-21 ✓ (most recent, kept after deduplication)
- `pkg-003` - comp-002 (Salesforce Connector) - version 2.0 - 2025-01-19
- `pkg-004` - comp-003 (Data Transformer) - version 3.0 - 2025-01-18

### Expected Behavior:
- `comp-001` appears twice but only `pkg-002` (more recent) is shown in dropdown
- Total dropdown options after deduplication: 3

## Viewing Test Results

### HTML Report
After running tests, view the HTML report:
```bash
npx playwright show-report
```

### Screenshots and Traces
Failed tests automatically capture:
- Screenshots at the point of failure
- Full traces for debugging (viewable with `npx playwright show-trace`)

## Troubleshooting

### Tests timing out
- Increase timeout in test: `test('...', async ({ page }) => { test.setTimeout(60000); ... })`
- Check if dev server is starting properly: `npm run dev`

### API mocks not working
- Verify route patterns match actual API calls
- Use `page.on('request')` to log requests
- Check browser DevTools network tab with `--headed` mode

### Authentication issues
- Tests use `setupAuthState()` to inject auth token into localStorage
- Clear localStorage in tests if needed: `await page.evaluate(() => localStorage.clear())`

## Best Practices

1. **Always use `beforeEach`** to set up test state consistently
2. **Use semantic selectors** like `getByLabel`, `getByRole`, `getByText`
3. **Wait for explicit conditions** instead of arbitrary timeouts
4. **Mock external APIs** to avoid flakiness
5. **Test user flows**, not implementation details

## Adding New Tests

When adding new tests:
1. Add test to appropriate `test.describe()` block
2. Use existing mock data or add new fixtures
3. Follow naming convention: `test('should...')`
4. Add appropriate assertions for all scenarios
5. Update this README if adding new test suites
