import { useEffect } from 'react'
import { useComponentMetadataStore } from '@/store/componentMetadataStore'
import { AlertCircle, RefreshCw, CheckCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'

export const ComponentMetadataLoader = () => {
  const {
    isLoadingQuery,
    isLoadingMetadata,
    fetchProgress,
    queryError,
    metadataError,
    isInitialLoad,
    packagedComponents,
    fetchComponentsWithMetadata,
  } = useComponentMetadataStore()

  // Auto-fetch on mount
  useEffect(() => {
    if (
      packagedComponents.length === 0 &&
      !isLoadingQuery &&
      !isLoadingMetadata
    ) {
      fetchComponentsWithMetadata()
    }
  }, [])

  const isLoading = isLoadingQuery || isLoadingMetadata
  const hasError = queryError || metadataError
  const hasCache = packagedComponents.length > 0

  // Loading state
  if (isLoading) {
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <RefreshCw
            size={20}
            className="text-blue-600 animate-spin flex-shrink-0 mt-0.5"
          />
          <div className="flex-1">
            <p className="text-sm font-medium text-blue-900">
              {isLoadingQuery &&
                (isInitialLoad()
                  ? 'Fetching all packaged components...'
                  : 'Checking for new components...')}
              {isLoadingMetadata && 'Fetching component names...'}
            </p>

            {fetchProgress && fetchProgress.total > 0 && (
              <div className="mt-2">
                <div className="flex justify-between text-xs text-blue-700 mb-1">
                  <span>Progress</span>
                  <span>
                    {fetchProgress.completed} / {fetchProgress.total}
                  </span>
                </div>
                <div className="w-full bg-blue-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${(fetchProgress.completed / fetchProgress.total) * 100}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Error state
  if (hasError) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
        <AlertCircle
          size={20}
          className="text-red-600 flex-shrink-0 mt-0.5"
        />
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-red-900 mb-1">
            Failed to Load Component Metadata
          </h3>
          <p className="text-sm text-red-700">{queryError || metadataError}</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => fetchComponentsWithMetadata(true)}
        >
          Retry
        </Button>
      </div>
    )
  }

  // Success state with cache
  if (hasCache) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
        <CheckCircle size={20} className="text-green-600 flex-shrink-0" />
        <div className="flex-1">
          <p className="text-sm text-green-800">
            {packagedComponents.length} component
            {packagedComponents.length !== 1 ? 's' : ''} loaded
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => fetchComponentsWithMetadata()}
        >
          <RefreshCw size={16} className="mr-2" />
          Check for Updates
        </Button>
      </div>
    )
  }

  // Initial empty state (shouldn't normally be visible)
  return null
}
