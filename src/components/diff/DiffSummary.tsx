import { DiffSummary as DiffSummaryType, DiffStatus } from '@/types/diff'
import { PlusCircle, Edit, MinusCircle, Circle } from 'lucide-react'

interface DiffSummaryProps {
  summary: DiffSummaryType
  activeFilter?: DiffStatus | 'all'
  onFilterChange?: (filter: DiffStatus | 'all') => void
}

export const DiffSummary = ({ summary, activeFilter, onFilterChange }: DiffSummaryProps) => {
  const stats = [
    {
      label: 'Total',
      value: summary.total,
      icon: Circle,
      colorClass: 'text-gray-600 bg-gray-100',
      filter: 'all' as const,
    },
    {
      label: 'Added',
      value: summary.added,
      icon: PlusCircle,
      colorClass: 'text-diff-added-700 bg-diff-added-100',
      filter: 'added' as DiffStatus,
    },
    {
      label: 'Modified',
      value: summary.modified,
      icon: Edit,
      colorClass: 'text-diff-modified-700 bg-diff-modified-100',
      filter: 'modified' as DiffStatus,
    },
    {
      label: 'Removed',
      value: summary.removed,
      icon: MinusCircle,
      colorClass: 'text-diff-removed-700 bg-diff-removed-100',
      filter: 'removed' as DiffStatus,
    },
    {
      label: 'Unchanged',
      value: summary.unchanged,
      icon: Circle,
      colorClass: 'text-diff-unchanged-600 bg-diff-unchanged-100',
      filter: 'unchanged' as DiffStatus,
    },
  ]

  const getCardClasses = (filter: DiffStatus | 'all') => {
    const isActive = activeFilter === filter
    const baseClasses = 'bg-white rounded-lg p-4 shadow-sm transition-all duration-200'

    if (onFilterChange) {
      // If clickable, add hover and cursor styles
      const interactiveClasses = 'cursor-pointer hover:shadow-md hover:scale-105'
      if (isActive) {
        // Active state with colored border
        switch (filter) {
          case 'added':
            return `${baseClasses} ${interactiveClasses} border-2 border-diff-added-500 ring-2 ring-diff-added-200`
          case 'modified':
            return `${baseClasses} ${interactiveClasses} border-2 border-diff-modified-500 ring-2 ring-diff-modified-200`
          case 'removed':
            return `${baseClasses} ${interactiveClasses} border-2 border-diff-removed-500 ring-2 ring-diff-removed-200`
          case 'unchanged':
            return `${baseClasses} ${interactiveClasses} border-2 border-diff-unchanged-500 ring-2 ring-diff-unchanged-200`
          default:
            return `${baseClasses} ${interactiveClasses} border-2 border-blue-500 ring-2 ring-blue-200`
        }
      }
      return `${baseClasses} ${interactiveClasses} border border-gray-200`
    }

    // Non-clickable (fallback)
    return `${baseClasses} border border-gray-200`
  }

  const handleClick = (filter: DiffStatus | 'all') => {
    if (onFilterChange) {
      onFilterChange(filter)
    }
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon
        const isActive = activeFilter === stat.filter

        return (
          <button
            key={stat.label}
            onClick={() => handleClick(stat.filter)}
            className={getCardClasses(stat.filter)}
            disabled={!onFilterChange}
            title={onFilterChange ? `Filter by ${stat.label.toLowerCase()}` : undefined}
          >
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${stat.colorClass} ${isActive ? 'scale-110' : ''} transition-transform`}>
                <Icon size={20} />
              </div>
              <div className="text-left">
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                <p className="text-sm text-gray-600">{stat.label}</p>
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}
