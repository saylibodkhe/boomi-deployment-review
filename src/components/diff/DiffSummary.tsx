import { DiffSummary as DiffSummaryType } from '@/types/diff'
import { PlusCircle, Edit, MinusCircle, Circle } from 'lucide-react'

interface DiffSummaryProps {
  summary: DiffSummaryType
}

export const DiffSummary = ({ summary }: DiffSummaryProps) => {
  const stats = [
    {
      label: 'Total',
      value: summary.total,
      icon: Circle,
      colorClass: 'text-gray-600 bg-gray-100',
    },
    {
      label: 'Added',
      value: summary.added,
      icon: PlusCircle,
      colorClass: 'text-diff-added-700 bg-diff-added-100',
    },
    {
      label: 'Modified',
      value: summary.modified,
      icon: Edit,
      colorClass: 'text-diff-modified-700 bg-diff-modified-100',
    },
    {
      label: 'Removed',
      value: summary.removed,
      icon: MinusCircle,
      colorClass: 'text-diff-removed-700 bg-diff-removed-100',
    },
    {
      label: 'Unchanged',
      value: summary.unchanged,
      icon: Circle,
      colorClass: 'text-diff-unchanged-600 bg-diff-unchanged-100',
    },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon
        return (
          <div
            key={stat.label}
            className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${stat.colorClass}`}>
                <Icon size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                <p className="text-sm text-gray-600">{stat.label}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
