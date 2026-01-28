import {
  AlertTriangle,
  AlertOctagon,
  Shield,
  Bug,
  Code,
  CheckCircle
} from 'lucide-react'

interface CodeSmellsSummaryProps {
  summary: {
    totalComponents: number
    componentsWithViolations: number
    totalViolations: number
    violationsByType: {
      bugs: number
      codeSmells: number
    }
    violationsBySeverity: {
      critical: number
      high: number
      medium: number
      low: number
    }
  }
}

export const CodeSmellsSummary = ({ summary }: CodeSmellsSummaryProps) => {
  const stats = [
    {
      label: 'Components',
      value: summary.totalComponents,
      subtitle: `${summary.componentsWithViolations} with issues`,
      icon: Shield,
      colorClass: 'text-gray-700 bg-gray-100'
    },
    {
      label: 'Total Violations',
      value: summary.totalViolations,
      icon: AlertOctagon,
      colorClass: 'text-red-700 bg-red-100'
    },
    {
      label: 'Bugs',
      value: summary.violationsByType.bugs,
      icon: Bug,
      colorClass: 'text-orange-700 bg-orange-100'
    },
    {
      label: 'Code Smells',
      value: summary.violationsByType.codeSmells,
      icon: Code,
      colorClass: 'text-yellow-700 bg-yellow-100'
    },
    {
      label: 'Critical',
      value: summary.violationsBySeverity.critical,
      subtitle: 'Bug + Major',
      icon: AlertOctagon,
      colorClass: 'text-red-700 bg-red-100'
    },
    {
      label: 'High',
      value: summary.violationsBySeverity.high,
      subtitle: 'Bug + Minor',
      icon: AlertTriangle,
      colorClass: 'text-orange-700 bg-orange-100'
    },
    {
      label: 'Medium',
      value: summary.violationsBySeverity.medium,
      subtitle: 'Code Smell + Major',
      icon: AlertTriangle,
      colorClass: 'text-yellow-700 bg-yellow-100'
    },
    {
      label: 'Low',
      value: summary.violationsBySeverity.low,
      subtitle: 'Code Smell + Minor',
      icon: CheckCircle,
      colorClass: 'text-blue-700 bg-blue-100'
    }
  ]

  return (
    <div data-testid="code-smells-summary" className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon

        return (
          <div
            key={stat.label}
            className="bg-white rounded-lg p-4 shadow-sm border border-gray-200"
          >
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-lg ${stat.colorClass}`}>
                <Icon size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                <p className="text-sm text-gray-600 truncate">{stat.label}</p>
                {stat.subtitle && (
                  <p className="text-xs text-gray-500 mt-0.5">{stat.subtitle}</p>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
