import { Button } from '@/components/ui/Button'
import { useSelectionStore } from '@/store/selectionStore'
import { useDiffStore } from '@/store/diffStore'
import { X, GitCompare } from 'lucide-react'

export const SelectionSummary = () => {
  const {
    packagedComponents,
    environments,
    selectedPackageId,
    selectedEnvironmentId,
    clearSelection,
  } = useSelectionStore()

  const { fetchManifestAndDiff, isLoadingManifest, isLoadingDiff } =
    useDiffStore()

  const selectedPackage = packagedComponents.find(
    (p) => p.id === selectedPackageId
  )
  const selectedEnvironment = environments.find(
    (e) => e.id === selectedEnvironmentId
  )

  const canCompare = selectedPackageId && selectedEnvironmentId
  const isLoading = isLoadingManifest || isLoadingDiff

  const handleCompare = () => {
    if (canCompare && !isLoading) {
      fetchManifestAndDiff(selectedPackageId, selectedEnvironmentId)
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
