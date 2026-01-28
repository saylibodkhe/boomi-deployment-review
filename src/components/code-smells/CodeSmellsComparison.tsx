import { useEffect } from 'react'
import { useCodeSmellStore } from '@/store/codeSmellStore'
import { CodeSmellsSummary } from './CodeSmellsSummary'
import { CodeSmellsTable } from './CodeSmellsTable'
import { RefreshCw, AlertCircle, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface CodeSmellsComparisonProps {
  packageId: string
  packageVersion: number
}

export const CodeSmellsComparison = ({
  packageId,
  packageVersion
}: CodeSmellsComparisonProps) => {
  const { analysisResult, isLoading, progress, error, analyzePackage } =
    useCodeSmellStore()

  // Auto-analyze on mount
  useEffect(() => {
    console.log('[CodeSmellsComparison] Component mounted with:', {
      packageId,
      packageVersion
    })

    if (packageId && packageVersion) {
      console.log('[CodeSmellsComparison] Triggering analysis...')
      analyzePackage(packageId, packageVersion)
    }
  }, [packageId, packageVersion, analyzePackage])

  const handleRetry = () => {
    analyzePackage(packageId, packageVersion)
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="text-center">
          <RefreshCw size={48} className="mx-auto text-blue-600 animate-spin mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Analyzing Code Smells
          </h3>
          <p className="text-gray-600 mb-2">
            Evaluating SonarQube rules against component XML...
          </p>
          {progress && (
            <p className="text-sm text-gray-500">
              Progress: {progress.current} / {progress.total} components
            </p>
          )}
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-start gap-3">
          <AlertCircle size={24} className="text-red-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-red-900 mb-2">
              Analysis Failed
            </h3>
            <p className="text-sm text-red-700 mb-4">{error}</p>
            <Button variant="secondary" size="sm" onClick={handleRetry}>
              <RefreshCw size={16} className="mr-2" />
              Retry Analysis
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Empty state
  if (!analysisResult || analysisResult.components.length === 0) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="text-center max-w-md">
          <AlertTriangle size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No Components to Analyze
          </h3>
          <p className="text-gray-600">
            No components found for the selected package version.
          </p>
        </div>
      </div>
    )
  }

  // Success state
  return (
    <div className="space-y-6">
      {/* Package Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-900">
          <span className="font-medium">Package Version:</span> {analysisResult.packageVersion}
          <span className="mx-4">|</span>
          <span className="font-medium">Components Analyzed:</span> {analysisResult.components.length}
          <span className="mx-4">|</span>
          <span className="font-medium">With Issues:</span> {analysisResult.summary.componentsWithViolations}
        </p>
      </div>

      {/* Summary Cards */}
      <CodeSmellsSummary summary={analysisResult.summary} />

      {/* Components Table */}
      <CodeSmellsTable components={analysisResult.components} />
    </div>
  )
}
