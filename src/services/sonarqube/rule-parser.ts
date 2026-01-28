import { XMLParser } from 'fast-xml-parser'
import { SonarQubeRule } from '@/types/code-smells'

class RuleParserService {
  private rulesCache: SonarQubeRule[] | null = null

  /**
   * Parse sonarqube-rules.xml and extract all rules
   */
  async parseRules(): Promise<SonarQubeRule[]> {
    if (this.rulesCache) {
      console.log('[RuleParser] Using cached rules')
      return this.rulesCache
    }

    try {
      console.log('[RuleParser] Parsing sonarqube-rules.xml')

      // Fetch rules XML from public folder
      const response = await fetch('/sonarqube-rules.xml')
      if (!response.ok) {
        throw new Error(`Failed to fetch rules: ${response.status} ${response.statusText}`)
      }

      const xmlText = await response.text()

      const parser = new XMLParser({
        ignoreAttributes: false,
        attributeNamePrefix: '@',
        parseAttributeValue: false,
        isArray: (tagName) => ['rule', 'parameter'].includes(tagName)
      })

      const parsed = parser.parse(xmlText)
      const rulesArray = parsed.profile?.rules?.rule || []

      // Transform to our type structure
      const rules: SonarQubeRule[] = rulesArray.map((rule: any) => {
        // Extract expression and message from parameters array
        const params = rule.parameters?.parameter || []
        const expressionParam = params.find((p: any) => p.key === 'expression')
        const messageParam = params.find((p: any) => p.key === 'message')

        return {
          key: rule.key,
          type: rule.type as 'BUG' | 'CODE_SMELL',
          priority: rule.priority as 'MAJOR' | 'MINOR',
          name: rule.name,
          description: rule.description,
          expression: expressionParam?.value || '',
          message: messageParam?.value || ''
        }
      })

      console.log(`[RuleParser] Parsed ${rules.length} rules`)
      this.rulesCache = rules
      return rules

    } catch (error) {
      console.error('[RuleParser] Failed to parse rules:', error)
      throw new Error('Failed to load SonarQube rules')
    }
  }

  /**
   * Get a single rule by key
   */
  async getRuleByKey(key: string): Promise<SonarQubeRule | null> {
    const rules = await this.parseRules()
    return rules.find(r => r.key === key) || null
  }

  /**
   * Clear cache (for testing)
   */
  clearCache(): void {
    this.rulesCache = null
  }
}

export const RuleParser = new RuleParserService()
