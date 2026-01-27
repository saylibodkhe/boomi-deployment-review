import { ComponentDiff } from '@/types/diff'
import { ChevronRight, ChevronDown } from 'lucide-react'
import { getStatusColorClasses, formatStatus } from '@/utils/diff'
import { DiffDetail } from './DiffDetail'

interface DiffRowProps {
  component: ComponentDiff
  isExpanded: boolean
  onToggle: () => void
}

export const DiffRow = ({ component, isExpanded, onToggle }: DiffRowProps) => {
  const hasChanges = component.changes && component.changes.length > 0

  return (
    <>
      <tr className="hover:bg-gray-50 transition-colors">
        {/* Expand button */}
        <td className="px-4 py-3">
          {hasChanges && (
            <button
              onClick={onToggle}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              aria-label={isExpanded ? 'Collapse' : 'Expand'}
            >
              {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
            </button>
          )}
        </td>

        {/* Component name */}
        <td className="px-4 py-3">
          <div className="font-medium text-gray-900">{component.name}</div>
          <div className="text-xs text-gray-500 mt-0.5">{component.id}</div>
        </td>

        {/* Type */}
        <td className="px-4 py-3">
          <span className="text-sm text-gray-700">{component.type}</span>
        </td>

        {/* Status */}
        <td className="px-4 py-3">
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColorClasses(
              component.status
            )}`}
          >
            {formatStatus(component.status)}
          </span>
        </td>

        {/* Changes count */}
        <td className="px-4 py-3">
          {hasChanges ? (
            <span className="text-sm text-gray-600">
              {component.changes.length}{' '}
              {component.changes.length === 1 ? 'change' : 'changes'}
            </span>
          ) : (
            <span className="text-sm text-gray-400">No changes</span>
          )}
        </td>
      </tr>

      {/* Expanded details */}
      {isExpanded && hasChanges && (
        <tr>
          <td colSpan={5} className="px-4 py-0 bg-gray-50">
            <DiffDetail changes={component.changes} componentType={component.type} />
          </td>
        </tr>
      )}
    </>
  )
}
