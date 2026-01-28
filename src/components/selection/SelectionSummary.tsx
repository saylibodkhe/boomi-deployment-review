import { Button } from '@/components/ui/Button'
import { useSelectionStore } from '@/store/selectionStore'
import { useDiffStore } from '@/store/diffStore'
import { X, GitCompare } from 'lucide-react'

export const SelectionSummary = () => {
  const {
    packagedComponents,
    environments,
    selectedPackageId,
    selectedVersionId,
    selectedEnvironmentId,
    selectedCompareToVersionId,
    selectedCompareToPackageId,
    isLoadingCompareToPackageId,
    compareToPackageIdError,
    clearSelection,
  } = useSelectionStore()

  const { fetchManifestAndDiff, fetchPackageToPackageDiff, isLoadingManifest, isLoadingDiff } =
    useDiffStore()

  const selectedPackage = packagedComponents.find(
    (p) => p.id === selectedPackageId
  )
  const selectedEnvironment = environments.find(
    (e) => e.id === selectedEnvironmentId
  )

  const canCompare =
    selectedVersionId &&
    ((selectedEnvironmentId && selectedCompareToPackageId) ||
      selectedCompareToVersionId) &&
    !compareToPackageIdError &&
    !isLoadingCompareToPackageId
  const isLoading =
    isLoadingManifest || isLoadingDiff || isLoadingCompareToPackageId

  const handleCompare = () => {
    console.log('=== COMPARE BUTTON CLICKED ===')
    console.log('Selection state:', {
      canCompare,
      isLoading,
      selectedVersionId,
      selectedEnvironmentId,
      selectedCompareToPackageId,
      selectedCompareToVersionId,
      compareToPackageIdError,
      isLoadingCompareToPackageId,
    })

    if (!canCompare || isLoading || !selectedVersionId) {
      console.log('❌ Early return - conditions not met:', {
        canCompare,
        isLoading,
        selectedVersionId,
        reason: !canCompare ? 'canCompare is false' : isLoading ? 'isLoading is true' : 'no selectedVersionId'
      })
      return
    }

    console.log('✓ Passed initial checks, determining comparison type...')
    console.log('Condition checks:', {
      'selectedEnvironmentId exists': !!selectedEnvironmentId,
      'selectedCompareToPackageId exists': !!selectedCompareToPackageId,
      'selectedCompareToVersionId exists': !!selectedCompareToVersionId,
      'Will do environment comparison': !!(selectedEnvironmentId && selectedCompareToPackageId),
      'Will do version comparison': !!selectedCompareToVersionId,
    })

    if (selectedEnvironmentId && selectedCompareToPackageId) {
      // Environment comparison: use fetched packageId from deployed environment
      console.log('>>> ✓ Calling fetchManifestAndDiff (Environment comparison)')
      console.log('    Source Package (version dropdown):', selectedVersionId)
      console.log('    Target Package (deployed in environment):', selectedCompareToPackageId)
      console.log('    Environment ID:', selectedEnvironmentId)
      console.log('    Component ID:', selectedPackageId)
      fetchManifestAndDiff(selectedVersionId, selectedCompareToPackageId, selectedPackageId || undefined)
    } else if (selectedCompareToVersionId) {
      // Package-to-package version comparison
      console.log('>>> ✓ Calling fetchPackageToPackageDiff (Version-to-version comparison)')
      console.log('    Source:', selectedVersionId)
      console.log('    Target:', selectedCompareToVersionId)
      console.log('    Component ID:', selectedPackageId)
      fetchPackageToPackageDiff(selectedVersionId, selectedCompareToVersionId, selectedPackageId || undefined)
    } else {
      console.warn('>>> ❌ No comparison type matched!', {
        hasEnvironment: !!selectedEnvironmentId,
        hasCompareToPackageId: !!selectedCompareToPackageId,
        hasCompareToVersionId: !!selectedCompareToVersionId,
        reason: selectedEnvironmentId && !selectedCompareToPackageId
          ? 'Environment selected but no compareToPackageId (component may not be deployed)'
          : 'No valid comparison configuration'
      })
    }
  }

  if (!selectedPackage && !selectedEnvironment) {
    return null
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2">
          <h3 className="text-sm font-semibold text-blue-900">
            Selected for Comparison
          </h3>

          {selectedPackage && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-blue-700">Package:</span>
              <span className="text-sm font-medium text-blue-900">
                {selectedPackage.name}
              </span>
              <span className="text-xs text-blue-600">
                (v{selectedPackage.version})
              </span>
            </div>
          )}

          {selectedEnvironment && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-blue-700">Environment:</span>
              <span className="text-sm font-medium text-blue-900">
                {selectedEnvironment.name}
              </span>
              <span className="text-xs text-blue-600">
                ({selectedEnvironment.classification})
              </span>
              {isLoadingCompareToPackageId && (
                <span className="text-xs text-blue-600 animate-pulse">
                  (Loading...)
                </span>
              )}
              {compareToPackageIdError && (
                <span className="text-xs text-red-600">(Not deployed)</span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={handleCompare}
            disabled={!canCompare || isLoading}
            isLoading={isLoading}
          >
            <GitCompare size={16} className="mr-2" />
            {isLoadingManifest
              ? 'Loading Manifest...'
              : isLoadingDiff
              ? 'Comparing...'
              : 'Compare'}
          </Button>

          <button
            onClick={clearSelection}
            className="p-1 text-blue-600 hover:text-blue-800 rounded transition-colors"
            title="Clear selection"
          >
            <X size={20} />
          </button>
        </div>
      </div>
    </div>
  )
}
