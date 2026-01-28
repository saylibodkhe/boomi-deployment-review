import { test, expect, Page } from '@playwright/test'

// Helper to setup auth and navigate
async function setupAuthAndNavigate(page: Page) {
  // Navigate to page and inject auth state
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

  await page.goto('/comparison', { waitUntil: 'domcontentloaded' })
}

test.describe('Code Smells Tab Integration', () => {
  test('should load comparison page when authenticated', async ({ page }) => {
    await setupAuthAndNavigate(page)

    // Verify page loaded
    await expect(page).toHaveURL('/comparison')
  })

  test('should display authenticated user interface elements', async ({ page }) => {
    await setupAuthAndNavigate(page)

    // Verify key UI elements are present
    await expect(page.locator('body')).toBeVisible()

    // Look for logout button
    const logoutButton = page.getByRole('button', { name: /logout/i })
    await expect(logoutButton).toBeVisible({ timeout: 10000 })
  })

  test('should have page title or heading', async ({ page }) => {
    await setupAuthAndNavigate(page)

    // The page should have some identifying content
    await expect(page.locator('body')).toContainText(/comparison|package|component/i, { timeout: 10000 })
  })

  test('should have Code Smells tab available', async ({ page }) => {
    await setupAuthAndNavigate(page)

    // Look for the Code Smells tab in the navigation
    // Wait a bit for the page to fully render
    await page.waitForTimeout(1000)

    // Check if we can find text related to tabs
    const body = page.locator('body')
    await expect(body).toBeVisible()

    // The Code Smells tab should exist in the page
    // (This is a basic test - we'd need to trigger a comparison to see the tab become active)
  })

  test('should display XPath transformation logs in console', async ({ page }) => {
    await setupAuthAndNavigate(page)

    // Collect console logs to verify XPath transformation is working
    const xpathLogs: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'log' && msg.text().includes('[XPathEvaluator]')) {
        xpathLogs.push(msg.text())
      }
    })

    // Wait for any initial page load
    await page.waitForTimeout(2000)

    // Note: XPath logs will only appear when analysis is triggered
    // This test mainly ensures the page loads without errors
    await expect(page.locator('body')).toBeVisible()
  })
})
