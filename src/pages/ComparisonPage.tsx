import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useDiffStore } from '@/store/diffStore'
import { Button } from '@/components/ui/Button'
import { PackageSelector } from '@/components/selection/PackageSelector'
import { VersionSelector } from '@/components/selection/VersionSelector'
import { EnvironmentSelector } from '@/components/selection/EnvironmentSelector'
import { SelectionSummary } from '@/components/selection/SelectionSummary'
import { ComponentMetadataLoader } from '@/components/metadata/ComponentMetadataLoader'
import { DiffSummary } from '@/components/diff/DiffSummary'
import { DiffFilters } from '@/components/diff/DiffFilters'
import { DiffTable } from '@/components/diff/DiffTable'
import { LogOut, AlertCircle, RefreshCw, ArrowRight } from 'lucide-react'
import { DiffStatus } from '@/types/diff'

export const ComparisonPage = () => {
  const navigate = useNavigate()
  const { clearCredentials } = useAuthStore()
  const { diffResult, error, isLoadingManifest, isLoadingDiff, clearDiff } =
    useDiffStore()

  const [activeFilter, setActiveFilter] = useState<DiffStatus | 'all'>('all')

  // Debug logging
  console.log('[ComparisonPage] Render state:', {
    hasDiffResult: !!diffResult,
    diffResultType: typeof diffResult,
    hasError: !!error,
    error,
    isLoadingManifest,
    isLoadingDiff,
    componentsCount: diffResult?.components?.length
  })

  const handleLogout = () => {
    clearCredentials()
    navigate('/')
  }

  const handleClearResults = () => {
    clearDiff()
    setActiveFilter('all')
  }

  const isLoading = isLoadingManifest || isLoadingDiff

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <h1 className="text-2xl font-bold text-gray-900">
              Boomi Code Review
            </h1>
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              <LogOut size={16} className="mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-8">
          {/* Selection Section */}
          <section className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">
              Select Components to Compare
            </h2>

            {/* Component Metadata Loader */}
            <div className="mb-6">
              <ComponentMetadataLoader />
            </div>

            <div className="space-y-6 mb-6">
              <PackageSelector />
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-6">
                <VersionSelector />
                <div className="hidden md:block space-y-2">
                  <label className="block text-sm font-medium text-gray-700 text-center">
                    Compare To
                  </label>
                  <div className="flex items-center justify-center h-10">
                    <ArrowRight size={24} className="text-gray-400" />
                  </div>
                </div>
                <EnvironmentSelector />
              </div>
            </div>

            <SelectionSummary />
          </section>

          {/* Error Display */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle size={20} className="text-red-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-red-900 mb-1">
                  Error Loading Comparison
                </h3>
                <p className="text-sm text-red-700">{error}</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleClearResults}
              >
                Dismiss
              </Button>
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
              <div className="inline-flex items-center gap-3">
                <RefreshCw size={20} className="text-blue-600 animate-spin" />
                <span className="text-blue-900 font-medium">
                  {isLoadingManifest
                    ? 'Loading component manifest...'
                    : 'Comparing components...'}
                </span>
              </div>
            </div>
          )}

          {/* Diff Results */}
          {diffResult && !isLoading && (
            <section className="space-y-6">
              {/* Results Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Comparison Results
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">
                    {diffResult.packageName && (
                      <span>
                        Package: <strong>{diffResult.packageName}</strong>
                      </span>
                    )}
                    {diffResult.environmentName && (
                      <span className="ml-4">
                        Environment: <strong>{diffResult.environmentName}</strong>
                      </span>
                    )}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleClearResults}
                >
                  <RefreshCw size={16} className="mr-2" />
                  Clear Results
                </Button>
              </div>

              {/* Summary Cards */}
              {diffResult.summary && (
                <DiffSummary
                  summary={diffResult.summary}
                  activeFilter={activeFilter}
                  onFilterChange={setActiveFilter}
                />
              )}

              {/* Filters */}
              <DiffFilters
                activeFilter={activeFilter}
                onFilterChange={setActiveFilter}
              />

              {/* Diff Table */}
              {diffResult.components && Array.isArray(diffResult.components) ? (
                <DiffTable
                  components={diffResult.components}
                  activeFilter={activeFilter}
                />
              ) : (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <p className="text-sm text-yellow-800">
                    Invalid component data. Components is not an array.
                  </p>
                  <pre className="text-xs mt-2 text-yellow-700">
                    {JSON.stringify(diffResult, null, 2)}
                  </pre>
                </div>
              )}
            </section>
          )}

          {/* Empty State */}
          {!diffResult && !isLoading && !error && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
              <div className="max-w-md mx-auto">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <RefreshCw size={32} className="text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  No Comparison Yet
                </h3>
                <p className="text-gray-600">
                  Select a packaged component and an environment above, then click
                  "Compare" to see the differences.
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
