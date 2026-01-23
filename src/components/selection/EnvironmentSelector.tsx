import { useEffect } from 'react'
import { Select, SelectOption } from '@/components/ui/Select'
import { useSelectionStore } from '@/store/selectionStore'

export const EnvironmentSelector = () => {
  const {
    environments,
    selectedEnvironmentId,
    isLoadingEnvironments,
    environmentsError,
    fetchEnvironments,
    setSelectedEnvironment,
  } = useSelectionStore()

  // Fetch environments on mount
  useEffect(() => {
    if (environments.length === 0 && !isLoadingEnvironments) {
      fetchEnvironments()
    }
  }, [])

  // Transform environments to select options (sorted alphanumerically by name)
  const options: SelectOption[] = environments
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((env) => ({
      value: env.id,
      label: env.name,
      subtitle: `Id: ${env.id}`,
    }))

  return (
    <Select
      label="Environment"
      options={options}
      value={selectedEnvironmentId}
      onChange={setSelectedEnvironment}
      placeholder="Select an environment..."
      isLoading={isLoadingEnvironments}
      error={environmentsError || undefined}
      searchable
    />
  )
}
