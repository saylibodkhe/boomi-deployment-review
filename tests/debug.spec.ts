import { test, expect } from '@playwright/test'

test('debug: check what page shows', async ({ page }) => {
  // Navigate and inject auth
  await page.goto('/')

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

  await page.reload({ waitUntil: 'networkidle' })

  // Take screenshot
  await page.screenshot({ path: 'test-debug.png', fullPage: true })

  // Log the HTML
  const html = await page.content()
  console.log('Page HTML length:', html.length)

  // Log any text on the page
  const bodyText = await page.locator('body').textContent()
  console.log('Body text:', bodyText)

  // Check if we're on login page or main page
  const isLoginPage = await page.getByText(/Sign in to Boomi/i).isVisible().catch(() => false)
  const hasComparisonPage = await page.getByText(/Select Components to Compare/i).isVisible().catch(() => false)

  console.log('Is login page:', isLoginPage)
  console.log('Has comparison page:', hasComparisonPage)
})
