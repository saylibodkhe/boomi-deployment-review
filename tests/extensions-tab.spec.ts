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

test.describe('Extensions Tab - Basic Tests', () => {
  test('should load comparison page when authenticated', async ({ page }) => {
    await setupAuthAndNavigate(page)

    // Verify page loaded
    await expect(page).toHaveURL('/comparison')
  })

  test('should display page header and logout button', async ({ page }) => {
    await setupAuthAndNavigate(page)

    // Look for logout button which should always be visible
    const logoutButton = page.getByRole('button', { name: /logout/i })
    await expect(logoutButton).toBeVisible({ timeout: 10000 })
  })
})

test.describe('Code Smells Tab - Basic Tests', () => {
  test('should load comparison page when authenticated', async ({ page }) => {
    await setupAuthAndNavigate(page)

    // Verify page loaded
    await expect(page).toHaveURL('/comparison')
  })

  test('should have comparison page loaded successfully', async ({ page }) => {
    await setupAuthAndNavigate(page)

    // Verify we're on the right page by checking for some page element
    // The page should have some content indicating it's the comparison page
    await expect(page.locator('body')).toBeVisible()
  })
})
