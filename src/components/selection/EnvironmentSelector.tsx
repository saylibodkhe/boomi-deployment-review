import { useEffect } from 'react'
import { Select, SelectOption } from '@/components/ui/Select'
import { useSelectionStore } from '@/store/selectionStore'
import { useComponentMetadataStore } from '@/store/componentMetadataStore'

export const EnvironmentSelector = () => {
  const {
    environments,
    selectedEnvironmentId,
    isLoadingEnvironments,
    environmentsError,
    fetchEnvironments,
    setSelectedEnvironment,
    selectedPackageId,
    selectedCompareToVersionId,
    setSelectedCompareToVersion,
    isLoadingCompareToPackageId,
    compareToPackageIdError,
  } = useSelectionStore()

  const { packagedComponents, isLoadingQuery, isLoadingMetadata } =
    useComponentMetadataStore()

  // Fetch environments on mount
  useEffect(() => {
    if (environments.length === 0 && !isLoadingEnvironments) {
      fetchEnvironments()
    }
  }, [])

  // Build grouped options array with both environments and versions
  const options: SelectOption[] = []

  // Section 1: Environments Header
  options.push({
    value: '__environments_header__',
    label: 'Environments',
    isGroupHeader: true,
  })

  // Section 1: Environment Items (sorted, indented)
  const sortedEnvironments = environments
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))

  sortedEnvironments.forEach((env) => {
    options.push({
      value: `env:${env.id}`,
      label: env.name,
      subtitle: `Id: ${env.id}`,
      indent: true,
    })
  })

  // Section 2: Versions Header
  options.push({
    value: '__versions_header__',
    label: 'Versions',
    isGroupHeader: true,
  })

  // Section 2: Version Items (filtered, sorted, indented)
  if (selectedPackageId) {
    const filteredVersions = packagedComponents.filter(
      (pkg) => pkg.componentId === selectedPackageId
    )

    // Deduplicate by package ID
    const uniqueVersionsMap = new Map()
    filteredVersions.forEach((pkg) => {
      if (!uniqueVersionsMap.has(pkg.id)) {
        uniqueVersionsMap.set(pkg.id, pkg)
      }
    })

    // Sort by creation date (newest first)
    const sortedVersions = Array.from(uniqueVersionsMap.values()).sort(
      (a, b) => {
        if (a.createdDate && b.createdDate) {
          return (
            new Date(b.createdDate).getTime() -
            new Date(a.createdDate).getTime()
          )
        }
        return 0
      }
    )

    sortedVersions.forEach((pkg) => {
      options.push({
        value: `ver:${pkg.id}`,
        label: `Version ${pkg.packageVersion || pkg.version || 'Unknown'}`,
        subtitle: pkg.createdDate
          ? `Created: ${new Date(pkg.createdDate).toLocaleDateString()}`
          : undefined,
        indent: true,
      })
    })
  }

  // Determine current value (either env or version)
  const currentValue = selectedEnvironmentId
    ? `env:${selectedEnvironmentId}`
    : selectedCompareToVersionId
    ? `ver:${selectedCompareToVersionId}`
    : null

  // Handle selection - parse prefix and route appropriately
  const handleChange = (value: string | null) => {
    if (!value) {
      setSelectedEnvironment(null)
      setSelectedCompareToVersion(null)
      return
    }

    if (value.startsWith('env:')) {
      const envId = value.substring(4)
      setSelectedEnvironment(envId)
      setSelectedCompareToVersion(null)
    } else if (value.startsWith('ver:')) {
      const verId = value.substring(4)
      setSelectedCompareToVersion(verId)
      setSelectedEnvironment(null)
    }
  }

  const isLoading =
    isLoadingEnvironments ||
    isLoadingQuery ||
    isLoadingMetadata ||
    isLoadingCompareToPackageId

  return (
    <div>
      <Select
        label="Currently Deployed Packaged Component Version In"
        options={options}
        value={currentValue}
        onChange={handleChange}
        placeholder={
          isLoading
            ? isLoadingCompareToPackageId
              ? 'Loading deployment info...'
              : 'Loading options...'
            : 'Select an environment or version...'
        }
        isLoading={isLoading}
        error={environmentsError || undefined}
        searchable
      />
      {compareToPackageIdError && (
        <p className="text-sm text-red-600 mt-1">{compareToPackageIdError}</p>
      )}
    </div>
  )
}
