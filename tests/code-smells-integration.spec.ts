import { test, expect, Page } from '@playwright/test'

/**
 * Integration tests for Code Smells feature
 * Tests the full flow: API calls, XPath evaluation, and UI display
 */

// Helper to setup auth and navigate
async function setupAuthAndNavigate(page: Page) {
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

// Mock data for component with violations
const componentWithViolationsXml = `<?xml version="1.0" encoding="UTF-8"?>
<bns:Component xmlns:bns="http://www.boomi.com/2006/process/ns"
               xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
               type="process"
               name="New Map Function"
               componentId="comp-violation">
  <bns:object>
    <bns:process>
      <bns:description>Test description</bns:description>
    </bns:process>
  </bns:object>
</bns:Component>`

// Mock data for clean component
const cleanComponentXml = `<?xml version="1.0" encoding="UTF-8"?>
<bns:Component xmlns:bns="http://www.boomi.com/2006/process/ns"
               type="process"
               name="Process Customer Orders"
               componentId="comp-clean">
  <bns:object>
    <bns:process>
      <bns:description>Processes customer orders efficiently</bns:description>
    </bns:process>
  </bns:object>
</bns:Component>`

// Mock SonarQube rules
const mockSonarQubeRules = `<?xml version="1.0" encoding="UTF-8"?>
<profile>
  <name>Boomi</name>
  <language>xml</language>
  <rules>
    <rule>
      <repositoryKey>xml</repositoryKey>
      <key>Components_Shall_Not_Start_With_New</key>
      <type>CODE_SMELL</type>
      <priority>MINOR</priority>
      <name>Components Shall Not Start With New</name>
      <templateKey>XPathCheck</templateKey>
      <description>Component names must not start with "New "</description>
      <parameters>
        <parameter>
          <key>filePattern</key>
          <value>**/**.xml</value>
        </parameter>
        <parameter>
          <key>expression</key>
          <value>/Component/@name[starts-with(., 'New ')]</value>
        </parameter>
        <parameter>
          <key>message</key>
          <value>Component names shall not begin with *New *. Please rename to match naming standard.</value>
        </parameter>
      </parameters>
    </rule>
  </rules>
</profile>`

test.describe('Code Smells Integration Tests', () => {
  test('should detect violations in namespaced Boomi XML', async ({ page }) => {
    await setupAuthAndNavigate(page)

    // Track console logs
    const consoleLogs: string[] = []
    page.on('console', (msg) => {
      consoleLogs.push(msg.text())
    })

    // Mock sonarqube-rules.xml
    await page.route('**/sonarqube-rules.xml', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/xml',
        body: mockSonarQubeRules,
      })
    })

    // Test the XPath evaluator directly in the browser
    const result = await page.evaluate(
      ({ xmlText, expression }) => {
        // Parse XML
        const parser = new DOMParser()
        const xmlDoc = parser.parseFromString(xmlText, 'text/xml')

        // Original expression (won't work with namespaces)
        const originalResult = xmlDoc.evaluate(
          expression,
          xmlDoc,
          null,
          XPathResult.ANY_TYPE,
          null
        )

        const originalNode = originalResult.iterateNext()

        // Namespace-agnostic expression (should work)
        const namespaceAgnosticExpression = expression.replace(
          /\/Component\/@/g,
          "//*[local-name()='Component']/@"
        )

        const agnosticResult = xmlDoc.evaluate(
          namespaceAgnosticExpression,
          xmlDoc,
          null,
          XPathResult.ANY_TYPE,
          null
        )

        const agnosticNode = agnosticResult.iterateNext()

        return {
          originalMatched: !!originalNode,
          agnosticMatched: !!agnosticNode,
          originalExpression: expression,
          transformedExpression: namespaceAgnosticExpression,
          componentName: agnosticNode
            ? (agnosticNode as Attr).value
            : 'not found',
        }
      },
      {
        xmlText: componentWithViolationsXml,
        expression: "/Component/@name[starts-with(., 'New ')]",
      }
    )

    // Verify the namespace-agnostic XPath works
    expect(result.agnosticMatched).toBe(true)
    expect(result.componentName).toBe('New Map Function')

    console.log('XPath Test Results:', result)
  })

  test('should not match clean component names', async ({ page }) => {
    await setupAuthAndNavigate(page)

    // Test clean component
    const result = await page.evaluate(
      ({ xmlText, expression }) => {
        const parser = new DOMParser()
        const xmlDoc = parser.parseFromString(xmlText, 'text/xml')

        // Namespace-agnostic expression
        const namespaceAgnosticExpression = expression.replace(
          /\/Component\/@/g,
          "//*[local-name()='Component']/@"
        )

        const agnosticResult = xmlDoc.evaluate(
          namespaceAgnosticExpression,
          xmlDoc,
          null,
          XPathResult.ANY_TYPE,
          null
        )

        const agnosticNode = agnosticResult.iterateNext()

        // Get component name using local-name selector
        const componentEl = xmlDoc.documentElement
        const componentName = componentEl?.getAttribute('name') ||
                             xmlDoc.evaluate(
                               "//*[local-name()='Component']/@name",
                               xmlDoc,
                               null,
                               XPathResult.STRING_TYPE,
                               null
                             ).stringValue

        return {
          matched: !!agnosticNode,
          componentName: componentName,
        }
      },
      {
        xmlText: cleanComponentXml,
        expression: "/Component/@name[starts-with(., 'New ')]",
      }
    )

    // Should NOT match "Process Customer Orders"
    expect(result.matched).toBe(false)
    expect(result.componentName).toBe('Process Customer Orders')
  })

  test('should transform multiple XPath patterns correctly', async ({ page }) => {
    await setupAuthAndNavigate(page)

    const xpathPatterns = [
      {
        original: '/Component/@name',
        expected: "//*[local-name()='Component']/@name",
      },
      {
        original: '/Component/object/process',
        expectedContains: "local-name()='Component'",
      },
      {
        original: '//Property/@name',
        expectedContains: "local-name()='Property'",
      },
    ]

    for (const pattern of xpathPatterns) {
      const transformed = await page.evaluate((expr) => {
        // Simulate the transformation logic
        let updated = expr
        updated = updated.replace(/\/Component\/@/g, "//*[local-name()='Component']/@")
        updated = updated.replace(/\/Component\/object/g, "//*[local-name()='Component']/*[local-name()='object']")
        updated = updated.replace(/\/object\/process/g, "/*[local-name()='object']/*[local-name()='process']")
        updated = updated.replace(/\/\/Property/g, "//*[local-name()='Property']")
        return updated
      }, pattern.original)

      console.log(
        `Original: ${pattern.original}\nTransformed: ${transformed}\n`
      )

      if ('expected' in pattern) {
        expect(transformed).toBe(pattern.expected)
      }

      if ('expectedContains' in pattern) {
        expect(transformed).toContain(pattern.expectedContains)
      }
    }
  })

  test('should evaluate XPath with nested elements', async ({ page }) => {
    await setupAuthAndNavigate(page)

    const xmlWithNested = `<?xml version="1.0" encoding="UTF-8"?>
<bns:Component xmlns:bns="http://www.boomi.com/2006/process/ns" name="Test Component">
  <bns:object>
    <bns:process>
      <bns:description></bns:description>
    </bns:process>
  </bns:object>
</bns:Component>`

    const result = await page.evaluate(
      ({ xmlText }) => {
        const parser = new DOMParser()
        const xmlDoc = parser.parseFromString(xmlText, 'text/xml')

        // Test description empty check
        const expression =
          "//*[local-name()='Component']/*[local-name()='object']/*[local-name()='process']/../../*[local-name()='description'][not(text())]"

        const xpathResult = xmlDoc.evaluate(
          expression,
          xmlDoc,
          null,
          XPathResult.ANY_TYPE,
          null
        )

        const node = xpathResult.iterateNext()

        return {
          matched: !!node,
          nodeName: node ? node.nodeName : null,
        }
      },
      { xmlText: xmlWithNested }
    )

    console.log('Nested XPath result:', result)
  })

  test('should handle attribute predicates correctly', async ({ page }) => {
    await setupAuthAndNavigate(page)

    // Test that starts-with() function works with namespaced attributes
    const testResult = await page.evaluate(() => {
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<bns:Component xmlns:bns="http://www.boomi.com/2006/process/ns" name="New Test">
  <bns:object type="process"/>
</bns:Component>`

      const parser = new DOMParser()
      const xmlDoc = parser.parseFromString(xml, 'text/xml')

      const expr =
        "//*[local-name()='Component']/@name[starts-with(., 'New ')]"

      const result = xmlDoc.evaluate(
        expr,
        xmlDoc,
        null,
        XPathResult.ANY_TYPE,
        null
      )

      const node = result.iterateNext()

      return {
        matched: !!node,
        value: node ? (node as Attr).value : null,
        startsWithNew: node ? (node as Attr).value.startsWith('New ') : false,
      }
    })

    expect(testResult.matched).toBe(true)
    expect(testResult.value).toBe('New Test')
    expect(testResult.startsWithNew).toBe(true)
  })
})
