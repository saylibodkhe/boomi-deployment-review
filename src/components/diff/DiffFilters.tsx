import { DiffStatus } from '@/types/diff'

interface DiffFiltersProps {
  activeFilter: DiffStatus | 'all'
  onFilterChange: (filter: DiffStatus | 'all') => void
}

export const DiffFilters = ({
  activeFilter,
  onFilterChange,
}: DiffFiltersProps) => {
  const filters: Array<{ value: DiffStatus | 'all'; label: string }> = [
    { value: 'all', label: 'All' },
    { value: 'added', label: 'Added' },
    { value: 'modified', label: 'Modified' },
    { value: 'removed', label: 'Removed' },
    { value: 'unchanged', label: 'Unchanged' },
  ]

  const getButtonClasses = (filter: DiffStatus | 'all') => {
    const isActive = activeFilter === filter

    const baseClasses =
      'px-4 py-2 text-sm font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2'

    if (isActive) {
      switch (filter) {
        case 'added':
          return `${baseClasses} bg-diff-added-100 text-diff-added-800 border-2 border-diff-added-500 focus:ring-diff-added-500`
        case 'modified':
          return `${baseClasses} bg-diff-modified-100 text-diff-modified-800 border-2 border-diff-modified-500 focus:ring-diff-modified-500`
        case 'removed':
          return `${baseClasses} bg-diff-removed-100 text-diff-removed-800 border-2 border-diff-removed-500 focus:ring-diff-removed-500`
        case 'unchanged':
          return `${baseClasses} bg-diff-unchanged-100 text-diff-unchanged-700 border-2 border-diff-unchanged-500 focus:ring-diff-unchanged-500`
        default:
          return `${baseClasses} bg-blue-100 text-blue-800 border-2 border-blue-500 focus:ring-blue-500`
      }
    }

    return `${baseClasses} bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-gray-500`
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium text-gray-700 mr-2">Filter:</span>
      {filters.map((filter) => (
        <button
          key={filter.value}
          onClick={() => onFilterChange(filter.value)}
          className={getButtonClasses(filter.value)}
        >
          {filter.label}
        </button>
      ))}
    </div>
  )
}
