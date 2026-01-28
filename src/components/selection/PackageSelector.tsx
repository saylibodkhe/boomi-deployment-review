import { Select, SelectOption } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { useSelectionStore } from '@/store/selectionStore'
import { useComponentMetadataStore } from '@/store/componentMetadataStore'
import { CheckCircle } from 'lucide-react'

export const PackageSelector = () => {
  const { selectedPackageId, setSelectedPackage } = useSelectionStore()

  const {
    packagedComponents,
    isLoadingQuery,
    isLoadingMetadata,
    clearCache,
    fetchComponentsWithMetadata,
  } = useComponentMetadataStore()

  const isLoading = isLoadingQuery || isLoadingMetadata

  // Deduplicate by componentId (same component can be in multiple packages)
  // Keep the most recent version based on createdDate
  const deduplicatedComponents = packagedComponents.reduce(
    (acc, pkg) => {
      const existing = acc.get(pkg.componentId)
      if (!existing) {
        acc.set(pkg.componentId, pkg)
      } else {
        // Keep the one with the most recent createdDate
        // Priority: both have dates (use newer) > one has date (use that one) > neither has date (keep existing)
        const pkgHasDate = !!pkg.createdDate
        const existingHasDate = !!existing.createdDate

        if (pkgHasDate && existingHasDate) {
          // Both have dates - keep the newer one
          if (pkg.createdDate! > existing.createdDate!) {
            acc.set(pkg.componentId, pkg)
          }
        } else if (pkgHasDate && !existingHasDate) {
          // Only new one has date - prefer it
          acc.set(pkg.componentId, pkg)
        }
        // If only existing has date or neither has date, keep existing (no action needed)
      }
      return acc
    },
    new Map<string, typeof packagedComponents[0]>()
  )

  // Transform deduplicated packages to select options with resolved component names
  // Filter out components where metadata wasn't found (name = componentId or "Unknown Component")
  // Sort by component name for better UX
  const options: SelectOption[] = Array.from(deduplicatedComponents.values())
    .filter(
      (pkg) =>
        pkg.componentName !== pkg.componentId &&
        pkg.componentName !== 'Unknown Component'
    )
    .map((pkg) => ({
      value: pkg.componentId,
      label: pkg.componentName, // Now showing the resolved name from ComponentMetadata!
      subtitle: `Id: ${pkg.componentId} | Type: ${pkg.componentType}`,
    }))
    .sort((a, b) => a.label.localeCompare(b.label))

  // Create a set of valid option values for quick lookup
  const validOptionValues = new Set(options.map((opt) => opt.value))

  // If the selected package ID is not in the options, it might be a pkg.id instead of componentId
  // Convert it to componentId for consistency
  let effectiveValue = selectedPackageId

  if (selectedPackageId && !validOptionValues.has(selectedPackageId)) {
    // Check if selectedPackageId is a pkg.id, find the corresponding componentId
    const selectedPkg = packagedComponents.find(
      (pkg) => pkg.id === selectedPackageId
    )
    if (selectedPkg) {
      // Get the deduplicated version and use its componentId
      const deduplicatedPkg = deduplicatedComponents.get(
        selectedPkg.componentId
      )
      if (deduplicatedPkg) {
        effectiveValue = deduplicatedPkg.componentId
        // Update the store to use the componentId
        setSelectedPackage(deduplicatedPkg.componentId)
      }
    }
  }

  const handleClearCache = async () => {
    clearCache()
    await fetchComponentsWithMetadata(true)
  }

  return (
    <div className="space-y-2">
      <Select
        label="Packaged Component"
        options={options}
        value={effectiveValue}
        onChange={setSelectedPackage}
        placeholder={
          isLoading ? 'Loading components...' : 'Select a packaged component...'
        }
        isLoading={isLoading}
        searchable
      />
      <div className="flex gap-2 items-center">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => fetchComponentsWithMetadata()}
          disabled={isLoading}
        >
          Check for Updates
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleClearCache}
          disabled={isLoading}
        >
          Clear Cache & Refetch
        </Button>
        {packagedComponents.length > 0 && (
          <div className="flex items-center gap-2 text-sm text-green-800">
            <CheckCircle size={20} className="text-green-600" />
            <span>
              {packagedComponents.length} component
              {packagedComponents.length !== 1 ? 's' : ''} loaded
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
