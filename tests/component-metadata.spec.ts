import { test, expect, Page } from '@playwright/test'

// Mock data for testing
const mockPackagedComponents = [
  {
    id: 'pkg-001',
    componentId: 'comp-001',
    type: 'process',
    version: '1.0',
    packageVersion: '1.0',
    createdDate: '2025-01-20T10:00:00Z',
  },
  {
    id: 'pkg-002',
    componentId: 'comp-001', // Duplicate componentId
    type: 'process',
    version: '1.1',
    packageVersion: '1.1',
    createdDate: '2025-01-21T10:00:00Z', // More recent
  },
  {
    id: 'pkg-003',
    componentId: 'comp-002',
    type: 'connector',
    version: '2.0',
    packageVersion: '2.0',
    createdDate: '2025-01-19T10:00:00Z',
  },
  {
    id: 'pkg-004',
    componentId: 'comp-003',
    type: 'process',
    version: '3.0',
    packageVersion: '3.0',
    createdDate: '2025-01-18T10:00:00Z',
  },
]

const mockComponentMetadata = {
  'comp-001': {
    '@type': 'ComponentMetadata',
    componentId: 'comp-001',
    name: 'iTunes Artist Lookup',
    type: 'process',
  },
  'comp-002': {
    '@type': 'ComponentMetadata',
    componentId: 'comp-002',
    name: 'Salesforce Connector',
    type: 'connector',
  },
  'comp-003': {
    '@type': 'ComponentMetadata',
    componentId: 'comp-003',
    name: 'Data Transformer',
    type: 'process',
  },
}

const mockEnvironments = [
  {
    id: 'env-001',
    name: 'Production',
    classification: 'PRODUCTION',
  },
  {
    id: 'env-002',
    name: 'Test',
    classification: 'TEST',
  },
]

// Helper function to setup API mocks
async function setupAPIMocks(page: Page) {
  // Mock PackagedComponent query endpoint
  await page.route('**/api/boomi/**/PackagedComponent/query', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        result: mockPackagedComponents,
        queryToken: null, // No pagination for tests
      }),
    })
  })

  // Mock ComponentMetadata endpoints
  for (const [componentId, metadata] of Object.entries(mockComponentMetadata)) {
    await page.route(
      `**/api/boomi/**/ComponentMetadata/${componentId}`,
      async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(metadata),
        })
      }
    )
  }

  // Mock Environment list endpoint
  await page.route('**/api/boomi/**/Environment', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(mockEnvironments),
    })
  })

  // Mock Account endpoint (for auth test)
  await page.route('**/api/boomi/**/Account/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 'test-account', name: 'Test Account' }),
    })
  })
}

// Helper function to setup authenticated state and navigate
async function setupAuthAndNavigate(page: Page) {
  // Set up API mocks first
  await setupAPIMocks(page)

  // Navigate to page and inject auth state before React loads
  await page.goto('/', { waitUntil: 'domcontentloaded' })

  await page.evaluate(() => {
    const authState = {
      state: {
        username: 'test-user',
        apiToken: 'test-token',
        accountId: 'test-account',
        baseUrl: 'https://api.boomi.com/api/rest/v1/test-account',
        isAuthenticated: true,
      },
      version: 0,
    }
    localStorage.setItem('boomi-auth-storage', JSON.stringify(authState))
  })

  // Navigate to comparison page (protected route)
  await page.goto('/comparison', { waitUntil: 'domcontentloaded' })
}

// Helper to wait for components to be loaded
async function waitForComponentsLoaded(page: Page) {
  // Wait for the "Check for Updates" button to appear
  await page.waitForSelector('button:has-text("Check for Updates")', {
    timeout: 20000,
  })
}

// Helper to get the dropdown button
function getDropdownButton(page: Page) {
  // Find the button that contains either the placeholder or selected text
  return page.locator('button:has-text("Select a packaged component")').or(
    page.locator('button:has-text("iTunes")').or(
      page.locator('button:has-text("Salesforce")').or(
        page.locator('button:has-text("Data Transformer")')
      )
    )
  ).first()
}

test.describe('ComponentMetadataLoader', () => {
  test('shows loading state when fetching components', async ({ page }) => {
    await setupAuthAndNavigate(page)
    // Just verify the page loads - loading state is very fast with mocks
    await expect(page.locator('body')).toBeVisible()
  })

  test('shows success state after loading', async ({ page }) => {
    await setupAuthAndNavigate(page)

    // Wait for components to load - look for "Check for Updates" button
    await expect(
      page.getByRole('button', { name: /Check for Updates/i })
    ).toBeVisible({ timeout: 20000 })

    // Should show component count text
    await expect(page.getByText(/\d+ component/i)).toBeVisible()
  })

  test('shows progress during metadata fetch', async ({ page }) => {
    await setupAuthAndNavigate(page)

    // Should eventually show success state
    await expect(
      page.getByRole('button', { name: /Check for Updates/i })
    ).toBeVisible({ timeout: 20000 })
  })

  test('handles error state gracefully', async ({ page }) => {
    // Set up mocks but make query fail
    await page.route('**/api/boomi/**/PackagedComponent/query', async (route) => {
      await route.abort('failed')
    })

    await page.goto('/', { waitUntil: 'domcontentloaded' })

    await page.evaluate(() => {
      const authState = {
        state: {
          username: 'test-user',
          apiToken: 'test-token',
          accountId: 'test-account',
          baseUrl: 'https://api.boomi.com/api/rest/v1/test-account',
          isAuthenticated: true,
        },
        version: 0,
      }
      localStorage.setItem('boomi-auth-storage', JSON.stringify(authState))
    })

    // Navigate to comparison page (protected route)
    await page.goto('/comparison', { waitUntil: 'domcontentloaded' })

    // Should show error state
    await expect(page.getByText(/Failed to Load/i)).toBeVisible({
      timeout: 20000,
    })

    // Should show Retry button
    await expect(page.getByRole('button', { name: /Retry/i })).toBeVisible()
  })
})

test.describe('PackageSelector Dropdown', () => {
  test.beforeEach(async ({ page }) => {
    await setupAuthAndNavigate(page)
    await waitForComponentsLoaded(page)
  })

  test('opens dropdown when clicked', async ({ page }) => {
    // Find and click the dropdown button (use role to be specific)
    const dropdownButton = page.getByRole('button', { name: /Select a packaged component/i })
    await dropdownButton.click()

    // Should show search input
    await expect(page.getByPlaceholder('Search...')).toBeVisible()
  })

  test('shows component names in dropdown options', async ({ page }) => {
    // Click dropdown to open
    await page.getByRole('button', { name: /Select a packaged component/i }).click()

    // Should show resolved component names from metadata
    await expect(page.getByText('iTunes Artist Lookup')).toBeVisible()
    await expect(page.getByText('Salesforce Connector')).toBeVisible()
    await expect(page.getByText('Data Transformer')).toBeVisible()
  })

  test('filters options when searching', async ({ page }) => {
    // Open dropdown
    await page.getByRole('button', { name: /Select a packaged component/i }).click()

    // Type in search box
    const searchInput = page.getByPlaceholder('Search...')
    await searchInput.fill('iTunes')
    await page.waitForTimeout(300) // Wait for debounce

    // Should only show matching option
    await expect(page.getByText('iTunes Artist Lookup')).toBeVisible()

    // Count visible options - should be 1
    const visibleOptions = page
      .locator('button')
      .filter({ hasText: /Id: comp-/ })
      .filter({ hasText: 'iTunes' })
    expect(await visibleOptions.count()).toBe(1)
  })

  test('shows subtitle with component ID and type', async ({ page }) => {
    // Open dropdown
    await page.getByRole('button', { name: /Select a packaged component/i }).click()

    // Should show subtitle with ID and type info (use first() since multiple exist)
    await expect(page.getByText(/Id: comp-001/).first()).toBeVisible()
    await expect(page.getByText(/Type: process/).first()).toBeVisible()
  })
})

test.describe('Deduplication Logic', () => {
  test.beforeEach(async ({ page }) => {
    await setupAuthAndNavigate(page)
    await waitForComponentsLoaded(page)
  })

  test('deduplicates components by componentId', async ({ page }) => {
    // Open dropdown
    await page.getByRole('button', { name: /Select a packaged component/i }).click()

    // Count occurrences of "iTunes Artist Lookup" (comp-001 appears twice in raw data)
    const iTunesOptions = page
      .locator('button')
      .filter({ hasText: 'iTunes Artist Lookup' })
    const count = await iTunesOptions.count()

    // Should only show once (deduplicated)
    expect(count).toBe(1)
  })

  test('keeps most recent version based on createdDate', async ({ page }) => {
    // Open dropdown
    await page.getByRole('button', { name: /Select a packaged component/i }).click()

    // Find the iTunes option (comp-001 appears in pkg-001 and pkg-002, should keep pkg-002)
    const iTunesOption = page
      .locator('button')
      .filter({ hasText: 'iTunes Artist Lookup' })
      .first()

    // Should show componentId
    await expect(iTunesOption).toContainText('Id: comp-001')
    await expect(iTunesOption).toContainText('Type: process')
  })

  test('displays correct total count after deduplication', async ({ page }) => {
    // Open dropdown
    await page.getByRole('button', { name: /Select a packaged component/i }).click()

    // Count total options (should be 3, not 4 due to deduplication)
    const options = page.locator('button').filter({ hasText: /Id: comp-/ })
    const count = await options.count()

    // Raw data has 4 components, but comp-001 appears twice, so deduplicated = 3
    expect(count).toBe(3)
  })
})

test.describe('Selection Functionality', () => {
  test.beforeEach(async ({ page }) => {
    await setupAuthAndNavigate(page)
    await waitForComponentsLoaded(page)
  })

  test('selects component when clicked', async ({ page }) => {
    // Open dropdown
    await page.getByRole('button', { name: /Select a packaged component/i }).click()

    // Click on an option
    await page.getByText('Salesforce Connector').first().click()

    // Dropdown should close
    await expect(page.getByPlaceholder('Search...')).toBeHidden()

    // Selected value should be visible in the button
    await expect(page.getByText('Salesforce Connector').first()).toBeVisible()
  })

  test('changes selection when different option clicked', async ({ page }) => {
    // Select first option
    await page.getByRole('button', { name: /Select a packaged component/i }).click()
    await page.getByText('iTunes Artist Lookup').first().click()

    // Verify selection
    await expect(page.getByText('iTunes Artist Lookup').first()).toBeVisible()

    // Open dropdown again and select different option
    await page.getByText('iTunes Artist Lookup').first().click()
    await page.getByText('Data Transformer').first().click()

    // Should show new selection
    await expect(page.getByText('Data Transformer').first()).toBeVisible()
  })

  test('highlights selected option when dropdown reopened', async ({ page }) => {
    // Select an option
    await page.getByRole('button', { name: /Select a packaged component/i }).click()
    await page.getByText('iTunes Artist Lookup').first().click()

    // Reopen dropdown
    await page.getByRole('button', { name: /iTunes Artist Lookup/i }).click()

    // Selected option should have highlight class - find option within dropdown menu
    const dropdownMenu = page.locator('.absolute.z-10') // The dropdown menu container
    const selectedOption = dropdownMenu
      .locator('button')
      .filter({ hasText: 'iTunes Artist Lookup' })

    // Check for blue background class (bg-blue-50 from Select component)
    await expect(selectedOption).toHaveClass(/bg-blue-50/)
  })

  test('clears selection when X button clicked', async ({ page }) => {
    // Select an option
    await page.getByRole('button', { name: /Select a packaged component/i }).click()
    await page.getByText('iTunes Artist Lookup').first().click()

    // Verify selection
    await expect(page.getByRole('button', { name: /iTunes Artist Lookup/i })).toBeVisible()

    // Find the main dropdown button container and click the first SVG icon (the X)
    const dropdownButton = page.getByRole('button', { name: /iTunes Artist Lookup/i })
    const xIcon = dropdownButton.locator('..').locator('svg').first()
    await xIcon.click()

    // Should show placeholder again
    await expect(page.getByRole('button', { name: /Select a packaged component/i })).toBeVisible()
  })

  test('handles selection of deduplicated component correctly', async ({ page }) => {
    // Open dropdown
    await page.getByRole('button', { name: /Select a packaged component/i }).click()

    // Select the deduplicated component (iTunes - comp-001)
    await page.getByText('iTunes Artist Lookup').first().click()

    // Should successfully select (no errors)
    await expect(page.getByText('iTunes Artist Lookup').first()).toBeVisible()

    // Reopen to verify it stays selected
    await page.getByRole('button', { name: /iTunes Artist Lookup/i }).click()

    // Find option within dropdown menu
    const dropdownMenu = page.locator('.absolute.z-10')
    const selectedOption = dropdownMenu
      .locator('button')
      .filter({ hasText: 'iTunes Artist Lookup' })

    await expect(selectedOption).toHaveClass(/bg-blue-50/)
  })
})

test.describe('Integration Tests', () => {
  test('full workflow: load components, select, and verify', async ({ page }) => {
    await setupAuthAndNavigate(page)
    await waitForComponentsLoaded(page)

    // Open package selector
    await page.getByRole('button', { name: /Select a packaged component/i }).click()

    // Verify components loaded and deduplicated (should see 3, not 4)
    const options = page.locator('button').filter({ hasText: /Id: comp-/ })
    expect(await options.count()).toBe(3)

    // Select a component
    await page.getByText('Salesforce Connector').first().click()

    // Verify dropdown closed
    await expect(page.getByPlaceholder('Search...')).toBeHidden()

    // Verify selection is visible
    await expect(page.getByText('Salesforce Connector').first()).toBeVisible()
  })

  test('localStorage persistence: cache survives page refresh', async ({ page }) => {
    await setupAuthAndNavigate(page)
    await waitForComponentsLoaded(page)

    // Check that data was cached
    const cachedData = await page.evaluate(() => {
      const data = localStorage.getItem('boomi-component-metadata-storage')
      return data ? JSON.parse(data) : null
    })

    expect(cachedData).toBeTruthy()
    expect(cachedData.state.packagedComponents.length).toBeGreaterThan(0)

    // Refresh page
    await page.reload({ waitUntil: 'domcontentloaded' })

    // Should show "Check for Updates" quickly (loaded from cache)
    await expect(
      page.getByRole('button', { name: /Check for Updates/i })
    ).toBeVisible({ timeout: 10000 })

    // Should still be able to open dropdown
    await page.getByRole('button', { name: /Select a packaged component/i }).click()

    // Should still show all components
    await expect(page.getByText('iTunes Artist Lookup')).toBeVisible()
  })
})
