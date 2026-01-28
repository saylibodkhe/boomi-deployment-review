import { useEffect } from 'react'
import { Select, SelectOption } from '@/components/ui/Select'
import { useSelectionStore } from '@/store/selectionStore'
import { useComponentMetadataStore } from '@/store/componentMetadataStore'

export const VersionSelector = () => {
  const { selectedPackageId, selectedVersionId, setSelectedVersion } =
    useSelectionStore()
  const { packagedComponents, isLoadingQuery, isLoadingMetadata } =
    useComponentMetadataStore()

  const isLoading = isLoadingQuery || isLoadingMetadata

  // Log selected version package ID
  useEffect(() => {
    if (selectedVersionId) {
      console.log('Selected Version Package ID:', selectedVersionId)
    }
  }, [selectedVersionId])

  // Filter packagedComponents to only show versions of the selected componentId
  // selectedPackageId contains the componentId (not pkg.id)
  const filteredVersions = selectedPackageId
    ? packagedComponents.filter((pkg) => pkg.componentId === selectedPackageId)
    : []

  // Deduplicate by pkg.id (in case the store has duplicate entries from delta syncs)
  const uniqueVersionsMap = new Map<string, typeof filteredVersions[0]>()
  filteredVersions.forEach((pkg) => {
    if (!uniqueVersionsMap.has(pkg.id)) {
      uniqueVersionsMap.set(pkg.id, pkg)
    }
  })

  // Sort by created date (newest first)
  const sortedVersions = Array.from(uniqueVersionsMap.values()).sort((a, b) => {
    if (a.createdDate && b.createdDate) {
      // Descending order: newest first
      return (
        new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime()
      )
    }
    return 0
  })

  // Map to select options using pkg.id as the value (each version's unique package ID)
  const versionOptions: SelectOption[] = sortedVersions.map((pkg) => ({
    value: pkg.id, // This is the unique package ID for this version
    label: `Version ${pkg.packageVersion || pkg.version || 'Unknown'}`,
    subtitle: pkg.createdDate
      ? `Created: ${new Date(pkg.createdDate).toLocaleDateString()}`
      : undefined,
  }))

  return (
    <div className="space-y-2">
      <Select
        label="Packaged Component Version to be Reviewed"
        options={versionOptions}
        value={selectedVersionId}
        onChange={setSelectedVersion}
        placeholder={
          isLoading
            ? 'Loading versions...'
            : selectedPackageId
            ? 'Select a version...'
            : 'Select a component first...'
        }
        isLoading={isLoading}
        disabled={!selectedPackageId || versionOptions.length === 0}
        searchable
      />
    </div>
  )
}