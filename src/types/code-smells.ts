// SonarQube rule structure
export interface SonarQubeRule {
  key: string                    // e.g., "Password_must_be_extensible"
  type: 'BUG' | 'CODE_SMELL'
  priority: 'MAJOR' | 'MINOR'
  name: string
  description: string
  expression: string             // XPath expression
  message: string                // Violation message
}

// Individual violation found in component
export interface RuleViolation {
  ruleKey: string
  ruleName: string
  type: 'BUG' | 'CODE_SMELL'
  priority: 'MAJOR' | 'MINOR'
  message: string
  matchedNode?: string           // XPath match context (optional)
  severity: number               // 1-4 points based on type+priority
}

// Analysis result for a single component
export interface ComponentAnalysis {
  componentId: string
  componentName: string
  componentType: string
  version: number
  violations: RuleViolation[]
  severityScore: number          // Sum of all violation severities
  severityLevel: 'critical' | 'high' | 'medium' | 'low' | 'clean'  // Color coding
}

// Overall analysis result for package
export interface CodeSmellAnalysisResult {
  packageId: string
  packageName: string
  packageVersion: number
  components: ComponentAnalysis[]
  summary: {
    totalComponents: number
    componentsWithViolations: number
    totalViolations: number
    violationsByType: {
      bugs: number
      codeSmells: number
    }
    violationsBySeverity: {
      critical: number  // BUG+MAJOR (4 pts)
      high: number      // BUG+MINOR (3 pts)
      medium: number    // CODE_SMELL+MAJOR (2 pts)
      low: number       // CODE_SMELL+MINOR (1 pt)
    }
  }
  timestamp: string
}
