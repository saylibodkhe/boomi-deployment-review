import { useEffect } from 'react'
import { useExtensionStore } from '@/store/extensionStore'
import { ExtensionSummary } from './ExtensionSummary'
import { ExtensionTable } from './ExtensionTable'
import { RefreshCw, AlertCircle, FileCode } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface ExtensionComparisonProps {
  componentId: string
  componentName: string
  sourceVersion: number
  targetVersion: number
}

export const ExtensionComparison = ({
  componentId,
  componentName,
  sourceVersion,
  targetVersion,
}: ExtensionComparisonProps) => {
  const { comparisonResult, isLoading, error, fetchExtensionComparison } =
    useExtensionStore()

  // Fetch comparison on mount
  useEffect(() => {
    console.log('[ExtensionComparison] Component mounted/updated with props:', {
      componentId,
      componentName,
      sourceVersion,
      targetVersion,
      hasAllRequiredData: !!(componentId && sourceVersion && targetVersion),
    })

    if (componentId && sourceVersion && targetVersion) {
      console.log('[ExtensionComparison] ✓ All required data present - triggering fetch')
      console.log('[ExtensionComparison] Will fetch:')
      console.log(`  - Source: /Component/${componentId}~${sourceVersion}`)
      console.log(`  - Target: /Component/${componentId}~${targetVersion}`)

      fetchExtensionComparison(
        componentId,
        componentName,
        sourceVersion,
        targetVersion
      )
    } else {
      console.warn('[ExtensionComparison] ✗ Missing required data:', {
        hasComponentId: !!componentId,
        hasSourceVersion: !!sourceVersion,
        hasTargetVersion: !!targetVersion,
      })
    }
  }, [componentId, componentName, sourceVersion, targetVersion, fetchExtensionComparison])

  const handleRetry = () => {
    fetchExtensionComparison(
      componentId,
      componentName,
      sourceVersion,
      targetVersion
    )
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="text-center">
          <RefreshCw size={48} className="mx-auto text-blue-600 animate-spin mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Loading Component Overrides
          </h3>
          <p className="text-gray-600">
            Fetching and comparing component overrides (Connections, Extensions, Properties)...
          </p>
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
              Failed to Load Overrides
            </h3>
            <p className="text-sm text-red-700 mb-4">{error}</p>
            <Button variant="secondary" size="sm" onClick={handleRetry}>
              <RefreshCw size={16} className="mr-2" />
              Retry
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Empty state - no overrides found
  if (!comparisonResult || comparisonResult.extensions.length === 0) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="text-center max-w-md">
          <FileCode size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No Overrides Defined
          </h3>
          <p className="text-gray-600">
            This component does not define any overrides (Connections, Extensions, Properties, etc.) in the selected versions.
          </p>
        </div>
      </div>
    )
  }

  // Success state - display results
  return (
    <div className="space-y-6">
      {/* Version Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-900">
          <span className="font-medium">Component:</span> {comparisonResult.componentName}
          <span className="mx-4">|</span>
          <span className="font-medium">Comparing:</span> Version{' '}
          {comparisonResult.targetVersion} → Version{' '}
          {comparisonResult.sourceVersion}
        </p>
      </div>

      {/* Summary Cards */}
      <ExtensionSummary summary={comparisonResult.summary} />

      {/* Overrides Table */}
      <ExtensionTable extensions={comparisonResult.extensions} />
    </div>
  )
}
