import { SonarQubeRule, RuleViolation } from '@/types/code-smells'

/**
 * Calculate severity points based on rule type and priority
 */
function calculateSeverity(type: 'BUG' | 'CODE_SMELL', priority: 'MAJOR' | 'MINOR'): number {
  if (type === 'BUG' && priority === 'MAJOR') return 4
  if (type === 'BUG' && priority === 'MINOR') return 3
  if (type === 'CODE_SMELL' && priority === 'MAJOR') return 2
  if (type === 'CODE_SMELL' && priority === 'MINOR') return 1
  return 0
}

class XPathEvaluatorService {
  /**
   * Namespace resolver for Boomi XML
   * Maps common namespace prefixes used in XPath expressions
   */
  private namespaceResolver(prefix: string | null): string | null {
    const namespaces: Record<string, string> = {
      'bns': 'http://www.boomi.com/2006/process/ns',
      // Add more if needed
    }
    return prefix ? (namespaces[prefix] || null) : null
  }

  /**
   * Convert XPath expression to be namespace-agnostic
   * Replaces element names with local-name() checks for known Boomi elements
   */
  private makeNamespaceAgnostic(expression: string): string {
    let updated = expression

    // Map of element-based XPath patterns to namespace-agnostic versions
    const replacements: Array<[RegExp, string]> = [
      // /Component/@name -> //*[local-name()='Component']/@name
      [/\/Component\/@/g, "//*[local-name()='Component']/@"],

      // /Component/object -> //*[local-name()='Component']/*[local-name()='object']
      [/\/Component\/object/g, "//*[local-name()='Component']/*[local-name()='object']"],

      // /object/process -> /*[local-name()='object']/*[local-name()='process']
      [/\/object\/process/g, "/*[local-name()='object']/*[local-name()='process']"],

      // /process/../.. -> /*[local-name()='process']/../..
      [/\/process\//g, "/*[local-name()='process']/"],

      // /description[ -> /*[local-name()='description'][
      [/\/description\[/g, "/*[local-name()='description']["],

      // //SubProcess -> //*[local-name()='SubProcess']
      [/\/\/SubProcess/g, "//*[local-name()='SubProcess']"],

      // //Property -> //*[local-name()='Property']
      [/\/\/Property/g, "//*[local-name()='Property']"],

      // /properties/document -> /*[local-name()='properties']/*[local-name()='document']
      [/\/properties\/document/g, "/*[local-name()='properties']/*[local-name()='document']"],

      // /password -> /*[local-name()='password']
      [/\/password(?![a-zA-Z])/g, "/*[local-name()='password']"],

      // //ObjectDefinition -> //*[local-name()='ObjectDefinition']
      [/\/\/ObjectDefinition/g, "//*[local-name()='ObjectDefinition']"],
    ]

    // Apply all replacements
    for (const [pattern, replacement] of replacements) {
      updated = updated.replace(pattern, replacement)
    }

    return updated
  }

  /**
   * Evaluate a single rule against component XML
   * Uses browser's built-in XPath API via DOMParser
   */
  evaluateRule(xmlText: string, rule: SonarQubeRule): RuleViolation | null {
    try {
      // Parse XML string to DOM
      const parser = new DOMParser()
      const xmlDoc = parser.parseFromString(xmlText, 'text/xml')

      // Check for parsing errors
      const parseError = xmlDoc.querySelector('parsererror')
      if (parseError) {
        console.error('[XPathEvaluator] XML parsing error:', parseError.textContent)
        return null
      }

      // Make XPath expression namespace-agnostic
      const namespaceAgnosticExpression = this.makeNamespaceAgnostic(rule.expression)

      console.log(`[XPathEvaluator] Rule: ${rule.key}`)
      console.log(`[XPathEvaluator] Original: ${rule.expression}`)
      console.log(`[XPathEvaluator] Transformed: ${namespaceAgnosticExpression}`)

      // Evaluate XPath expression
      const result = xmlDoc.evaluate(
        namespaceAgnosticExpression,
        xmlDoc,
        this.namespaceResolver.bind(this), // namespace resolver
        XPathResult.ANY_TYPE,
        null
      )

      // Check if any nodes matched
      let hasMatch = false
      let matchedNodeInfo = ''

      if (result.resultType === XPathResult.BOOLEAN_TYPE) {
        hasMatch = result.booleanValue
      } else {
        // For node results, check if we got any nodes
        const node = result.iterateNext()
        if (node) {
          hasMatch = true
          // Capture some context about the match
          matchedNodeInfo = this.getNodeContext(node)
        }
      }

      // If XPath matched, return a violation
      if (hasMatch) {
        return {
          ruleKey: rule.key,
          ruleName: rule.name,
          type: rule.type,
          priority: rule.priority,
          message: rule.message,
          matchedNode: matchedNodeInfo,
          severity: calculateSeverity(rule.type, rule.priority)
        }
      }

      return null

    } catch (error) {
      console.error(`[XPathEvaluator] Error evaluating rule ${rule.key}:`, error)
      return null
    }
  }

  /**
   * Evaluate all rules against component XML
   */
  evaluateAllRules(xmlText: string, rules: SonarQubeRule[]): RuleViolation[] {
    const violations: RuleViolation[] = []

    for (const rule of rules) {
      const violation = this.evaluateRule(xmlText, rule)
      if (violation) {
        violations.push(violation)
      }
    }

    return violations
  }

  /**
   * Get context information about a matched node
   */
  private getNodeContext(node: Node): string {
    if (node.nodeType === Node.ATTRIBUTE_NODE) {
      const attr = node as Attr
      return `@${attr.name}="${attr.value}" on <${attr.ownerElement?.nodeName}>`
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const elem = node as Element
      return `<${elem.nodeName}>`
    } else {
      return node.nodeName
    }
  }
}

export const XPathEvaluator = new XPathEvaluatorService()
