import { RuleParser } from '@/services/sonarqube/rule-parser'
import { XPathEvaluator } from '@/services/sonarqube/xpath-evaluator'
import {
  ComponentAnalysis,
  CodeSmellAnalysisResult
} from '@/types/code-smells'
import { boomiClient } from './client'

/**
 * Determine severity level from score
 */
function getSeverityLevel(score: number): ComponentAnalysis['severityLevel'] {
  if (score === 0) return 'clean'
  if (score >= 8) return 'critical'   // Red
  if (score >= 4) return 'high'       // Orange
  if (score >= 2) return 'medium'     // Yellow
  return 'low'                         // Light yellow
}

class CodeSmellAnalysisService {
  /**
   * Fetch Component XML for a specific version
   */
  private async fetchComponentXML(componentId: string, version: number): Promise<string> {
    const cacheKey = `${componentId}~${version}`

    try {
      const response = await boomiClient.get(`/Component/${cacheKey}`, {
        headers: { Accept: 'application/xml' },
        responseType: 'text'
      })

      return response.data
    } catch (error) {
      console.error(`[CodeSmellAnalysis] Failed to fetch XML for ${cacheKey}:`, error)
      throw error
    }
  }

  /**
   * Extract component name from Component XML
   */
  private extractComponentNameFromXML(xmlText: string): string | null {
    try {
      const parser = new DOMParser()
      const xmlDoc = parser.parseFromString(xmlText, 'text/xml')

      // Check for parsing errors
      const parseError = xmlDoc.querySelector('parsererror')
      if (parseError) {
        return null
      }

      // Look for Component element with name attribute
      // Try both with and without namespace prefix
      const component = xmlDoc.querySelector('Component') || xmlDoc.querySelector('[*|Component]')
      if (component) {
        const name = component.getAttribute('name')
        if (name) {
          return name
        }
      }

      // Try querySelector for namespaced attribute
      const componentWithNS = xmlDoc.documentElement
      if (componentWithNS && componentWithNS.hasAttribute('name')) {
        return componentWithNS.getAttribute('name')
      }

      return null
    } catch (error) {
      console.error('[CodeSmellAnalysis] Error extracting component name from XML:', error)
      return null
    }
  }

  /**
   * Extract component type from Component XML (bns:Component @type attribute)
   */
  private extractComponentTypeFromXML(xmlText: string): string | null {
    try {
      const parser = new DOMParser()
      const xmlDoc = parser.parseFromString(xmlText, 'text/xml')

      // Check for parsing errors
      const parseError = xmlDoc.querySelector('parsererror')
      if (parseError) {
        return null
      }

      // Look for Component element with type attribute
      // Try both with and without namespace prefix
      const component = xmlDoc.querySelector('Component') || xmlDoc.querySelector('[*|Component]')
      if (component) {
        const type = component.getAttribute('type')
        if (type) {
          return type
        }
      }

      // Try querySelector for namespaced attribute
      const componentWithNS = xmlDoc.documentElement
      if (componentWithNS && componentWithNS.hasAttribute('type')) {
        return componentWithNS.getAttribute('type')
      }

      return null
    } catch (error) {
      console.error('[CodeSmellAnalysis] Error extracting component type from XML:', error)
      return null
    }
  }

  /**
   * Analyze a single component
   */
  async analyzeComponent(
    componentId: string,
    componentName: string,
    componentType: string,
    version: number
  ): Promise<ComponentAnalysis> {
    console.log(`[CodeSmellAnalysis] Analyzing ${componentName} (${componentId}~${version})`)

    try {
      // Fetch XML and rules in parallel
      const [xmlText, rules] = await Promise.all([
        this.fetchComponentXML(componentId, version),
        RuleParser.parseRules()
      ])

      // Extract actual component name from XML if metadata name is just componentId
      let actualComponentName = componentName
      if (componentName === componentId || componentName === 'Unknown') {
        const extractedName = this.extractComponentNameFromXML(xmlText)
        if (extractedName) {
          actualComponentName = extractedName
          console.log(`[CodeSmellAnalysis] Extracted component name from XML: ${extractedName}`)
        }
      }

      // Extract component type from XML (bns:Component @type attribute)
      let actualComponentType = componentType
      const extractedType = this.extractComponentTypeFromXML(xmlText)
      if (extractedType) {
        actualComponentType = extractedType
        console.log(`[CodeSmellAnalysis] Extracted component type from XML: ${extractedType}`)
      }

      // Evaluate all rules against the XML
      const violations = XPathEvaluator.evaluateAllRules(xmlText, rules)

      // Calculate severity score (sum of all violation severities)
      const severityScore = violations.reduce((sum, v) => sum + v.severity, 0)
      const severityLevel = getSeverityLevel(severityScore)

      console.log(`[CodeSmellAnalysis] ${actualComponentName}: ${violations.length} violations, score: ${severityScore}`)

      return {
        componentId,
        componentName: actualComponentName,
        componentType: actualComponentType,
        version,
        violations,
        severityScore,
        severityLevel
      }

    } catch (error) {
      console.error(`[CodeSmellAnalysis] Error analyzing ${componentName}:`, error)

      // Return empty analysis on error (component still appears in list)
      return {
        componentId,
        componentName,
        componentType,
        version,
        violations: [],
        severityScore: 0,
        severityLevel: 'clean'
      }
    }
  }

  /**
   * Analyze all components in a package
   * Uses parallel fetching with concurrency limit
   */
  async analyzePackage(
    components: Array<{
      componentId: string
      componentName: string
      componentType: string
      version: number
    }>,
    packageId: string,
    packageName: string,
    packageVersion: number,
    onProgress?: (completed: number, total: number) => void
  ): Promise<CodeSmellAnalysisResult> {
    console.log(`[CodeSmellAnalysis] Starting analysis of ${components.length} components`)

    const CONCURRENCY_LIMIT = 5
    const analyses: ComponentAnalysis[] = []
    let completed = 0

    // Process in batches with concurrency limit
    for (let i = 0; i < components.length; i += CONCURRENCY_LIMIT) {
      const batch = components.slice(i, i + CONCURRENCY_LIMIT)

      const batchResults = await Promise.all(
        batch.map(comp =>
          this.analyzeComponent(
            comp.componentId,
            comp.componentName,
            comp.componentType,
            comp.version
          )
        )
      )

      analyses.push(...batchResults)
      completed += batchResults.length

      if (onProgress) {
        onProgress(completed, components.length)
      }
    }

    // Sort by severity score (highest first)
    analyses.sort((a, b) => b.severityScore - a.severityScore)

    // Calculate summary statistics
    const summary = this.calculateSummary(analyses)

    return {
      packageId,
      packageName,
      packageVersion,
      components: analyses,
      summary,
      timestamp: new Date().toISOString()
    }
  }

  /**
   * Calculate summary statistics
   */
  private calculateSummary(analyses: ComponentAnalysis[]) {
    const componentsWithViolations = analyses.filter(a => a.violations.length > 0).length
    const allViolations = analyses.flatMap(a => a.violations)

    return {
      totalComponents: analyses.length,
      componentsWithViolations,
      totalViolations: allViolations.length,
      violationsByType: {
        bugs: allViolations.filter(v => v.type === 'BUG').length,
        codeSmells: allViolations.filter(v => v.type === 'CODE_SMELL').length
      },
      violationsBySeverity: {
        critical: allViolations.filter(v => v.severity === 4).length,
        high: allViolations.filter(v => v.severity === 3).length,
        medium: allViolations.filter(v => v.severity === 2).length,
        low: allViolations.filter(v => v.severity === 1).length
      }
    }
  }
}

export const CodeSmellAnalysis = new CodeSmellAnalysisService()
