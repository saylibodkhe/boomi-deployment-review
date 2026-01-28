import { PlusCircle, Edit, MinusCircle, Circle, AlertCircle } from 'lucide-react'

interface ExtensionSummaryProps {
  summary: {
    total: number
    added: number
    modified: number
    removed: number
    unchanged: number
    notEnabled: number
  }
}

export const ExtensionSummary = ({ summary }: ExtensionSummaryProps) => {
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
    {
      label: 'Not Enabled',
      value: summary.notEnabled,
      icon: AlertCircle,
      colorClass: 'text-purple-700 bg-purple-100',
    },
  ]

  return (
    <div data-testid="extension-summary" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon

        return (
          <div
            key={stat.label}
            className="bg-white rounded-lg p-4 shadow-sm border border-gray-200"
          >
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${stat.colorClass}`}>
                <Icon size={20} />
              </div>
              <div className="text-left">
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
