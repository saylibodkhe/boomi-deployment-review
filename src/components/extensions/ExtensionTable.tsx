import React, { useState } from 'react'
import { ExtensionComparison, ConnectionOverride, ConnectionField, ExtensionChange } from '@/types/extensions'
import { Search, ArrowUpDown, ChevronRight, ChevronDown } from 'lucide-react'

interface ExtensionTableProps {
  extensions: ExtensionComparison[]
}

type SortColumn = 'name' | 'status'

/**
 * Component to render a single field row in the expanded view
 */
function FieldRow({
  sourceField,
  targetField,
  change
}: {
  sourceField?: ConnectionField
  targetField?: ConnectionField
  change?: ExtensionChange
}) {
  const field = sourceField || targetField
  const label = field?.['@label'] || 'Unknown Field'
  const overrideable = field?.['@overrideable'] || 'false'

  // Determine status
  let status: 'unchanged' | 'modified' | 'added' | 'removed' = 'unchanged'
  if (!sourceField && targetField) status = 'removed'
  else if (sourceField && !targetField) status = 'added'
  else if (change) status = 'modified'

  // Status badge styles
  const getFieldStatusBadge = (fieldStatus: string) => {
    const styles = {
      added: 'bg-diff-added-100 text-diff-added-700 border-diff-added-200',
      removed: 'bg-diff-removed-100 text-diff-removed-700 border-diff-removed-200',
      modified: 'bg-diff-modified-100 text-diff-modified-700 border-diff-modified-200',
      unchanged: 'bg-diff-unchanged-100 text-diff-unchanged-600 border-diff-unchanged-200',
    }

    const labels = {
      added: 'Added',
      removed: 'Removed',
      modified: 'Modified',
      unchanged: 'Unchanged',
    }

    const style = styles[fieldStatus as keyof typeof styles] || styles.unchanged
    const label = labels[fieldStatus as keyof typeof labels] || fieldStatus

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}>
        {label}
      </span>
    )
  }

  return (
    <tr className="bg-gray-50">
      {/* Column 1: Field Name - aligns with Component Name */}
      <td className="px-4 py-2">
        <div className="pl-16">
          <span className="font-medium text-sm">{label}</span>
          {/* Show old -> new for modified fields */}
          {change && change.changeType === 'modified' && (
            <div className="mt-1 text-xs">
              <span className="text-red-700">{String(change.oldValue)}</span>
              <span className="text-gray-400 mx-2">→</span>
              <span className="text-green-700">{String(change.newValue)}</span>
            </div>
          )}
        </div>
      </td>

      {/* Column 2: Extended badge - aligns with Override Type */}
      <td className="px-4 py-2">
        {overrideable === 'true' ? (
          <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
            Extended
          </span>
        ) : (
          <span className="text-xs text-gray-400">-</span>
        )}
      </td>

      {/* Column 3: Status badge - aligns with Status */}
      <td className="px-4 py-2">
        {getFieldStatusBadge(status)}
      </td>
    </tr>
  )
}

/**
 * Component to render the expanded fields list
 */
function ExpandedFieldsList({ extension }: { extension: ExtensionComparison }) {
  // For Connections, show all fields
  if (extension.overrideType === 'Connection') {
    const sourceFields = (extension.sourceData as ConnectionOverride)?.field || []
    const targetFields = (extension.targetData as ConnectionOverride)?.field || []

    // Build a map of all unique field IDs
    const allFieldIds = new Set([
      ...sourceFields.map(f => f['@id']),
      ...targetFields.map(f => f['@id'])
    ])

    return (
      <>
        {/* Header row for Fields */}
        <tr className="bg-gray-100">
          <td colSpan={3} className="px-4 py-2">
            <h4 className="text-sm font-medium text-gray-900 pl-10">
              Fields:
            </h4>
          </td>
        </tr>

        {/* Field rows */}
        {Array.from(allFieldIds).map(fieldId => {
          const sourceField = sourceFields.find(f => f['@id'] === fieldId)
          const targetField = targetFields.find(f => f['@id'] === fieldId)
          const change = extension.changes?.find(c => c.field === fieldId)

          return (
            <FieldRow
              key={fieldId}
              sourceField={sourceField}
              targetField={targetField}
              change={change}
            />
          )
        })}
      </>
    )
  }

  // For Extensions and other types, show existing changes view in a single colspan row
  return (
    <tr className="bg-gray-50">
      <td colSpan={3} className="px-4 py-4">
        <div className="ml-8 space-y-2">
          <h4 className="text-sm font-medium text-gray-900 mb-2">
            Changes:
          </h4>
          {extension.changes?.map((change, index) => (
            <div key={index} className="flex items-start gap-4 text-sm">
              <div className="flex-1">
                <span className="font-medium text-gray-700">
                  {change.field}:
                </span>
              </div>
              <div className="flex-1 flex items-center gap-2">
                {change.changeType === 'modified' && (
                  <>
                    <span className="text-diff-removed-700 font-mono bg-diff-removed-50 px-2 py-1 rounded">
                      {String(change.oldValue || 'null')}
                    </span>
                    <span className="text-gray-400">→</span>
                    <span className="text-diff-added-700 font-mono bg-diff-added-50 px-2 py-1 rounded">
                      {String(change.newValue || 'null')}
                    </span>
                  </>
                )}
                {change.changeType === 'added' && (
                  <span className="text-diff-added-700 font-mono bg-diff-added-50 px-2 py-1 rounded">
                    {String(change.newValue || 'Added')}
                  </span>
                )}
                {change.changeType === 'removed' && (
                  <span className="text-diff-removed-700 font-mono bg-diff-removed-50 px-2 py-1 rounded">
                    {String(change.oldValue || 'Removed')}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </td>
    </tr>
  )
}

export const ExtensionTable = ({ extensions }: ExtensionTableProps) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortColumn>('name')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  // Apply filters, search, and sort
  let processedExtensions = extensions || []

  // Search
  if (searchQuery) {
    const query = searchQuery.toLowerCase()
    processedExtensions = processedExtensions.filter(
      (ext) =>
        ext.name.toLowerCase().includes(query) ||
        ext.connectorType.toLowerCase().includes(query) ||
        ext.objectDefinitionId.toLowerCase().includes(query)
    )
  }

  // Sort
  processedExtensions = [...processedExtensions].sort((a, b) => {
    let comparison = 0

    switch (sortBy) {
      case 'name':
        comparison = a.name.localeCompare(b.name)
        break
      case 'status':
        comparison = a.status.localeCompare(b.status)
        break
    }

    return sortOrder === 'asc' ? comparison : -comparison
  })

  const toggleSort = (column: SortColumn) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(column)
      setSortOrder('asc')
    }
  }

  const toggleRow = (id: string) => {
    const newExpanded = new Set(expandedRows)
    if (newExpanded.has(id)) {
      newExpanded.delete(id)
    } else {
      newExpanded.add(id)
    }
    setExpandedRows(newExpanded)
  }

  const getSortIcon = (column: SortColumn) => {
    if (sortBy !== column) {
      return <ArrowUpDown size={14} className="opacity-40" />
    }
    return (
      <ArrowUpDown
        size={14}
        className={`${sortOrder === 'desc' ? 'rotate-180' : ''}`}
      />
    )
  }

  const getStatusBadge = (status: string) => {
    const styles = {
      added: 'bg-diff-added-100 text-diff-added-700 border-diff-added-200',
      removed: 'bg-diff-removed-100 text-diff-removed-700 border-diff-removed-200',
      modified:
        'bg-diff-modified-100 text-diff-modified-700 border-diff-modified-200',
      unchanged:
        'bg-diff-unchanged-100 text-diff-unchanged-600 border-diff-unchanged-200',
      notEnabled: 'bg-purple-100 text-purple-700 border-purple-200',
    }

    const labels = {
      added: 'Added',
      removed: 'Removed',
      modified: 'Modified',
      unchanged: 'Unchanged',
      notEnabled: 'Not Enabled',
    }

    const style = styles[status as keyof typeof styles] || styles.unchanged
    const label = labels[status as keyof typeof labels] || status

    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}
      >
        {label}
      </span>
    )
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
      {/* Search bar */}
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search overrides by name, type, or ID..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th
                className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => toggleSort('name')}
              >
                <div className="flex items-center gap-2">
                  Component Name
                  {getSortIcon('name')}
                </div>
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                Override Type
              </th>
              <th
                className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => toggleSort('status')}
              >
                <div className="flex items-center gap-2">
                  Status
                  {getSortIcon('status')}
                </div>
              </th>
            </tr>
          </thead>          <tbody className="divide-y divide-gray-200">
            {processedExtensions.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-gray-500">
                  No overrides found
                </td>
              </tr>
            ) : (
              processedExtensions.map((extension) => {
                const isExpanded = expandedRows.has(extension.objectDefinitionId)

                return (
                  <React.Fragment key={extension.objectDefinitionId}>
                    <tr className="hover:bg-gray-50">
                      {/* Component Name Cell - Clickable with integrated chevron */}
                      <td
                        className="px-4 py-3 cursor-pointer"
                        onClick={() => toggleRow(extension.objectDefinitionId)}
                      >
                        <div className="flex items-center gap-2">
                          {isExpanded ? (
                            <ChevronDown size={16} className="text-gray-400" />
                          ) : (
                            <ChevronRight size={16} className="text-gray-400" />
                          )}
                          <span className="text-sm font-medium text-gray-900">
                            {extension.name}
                          </span>
                        </div>
                      </td>

                      {/* Override Type Cell */}
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-800">
                          {extension.overrideType}
                        </span>
                      </td>

                      {/* Status Cell */}
                      <td className="px-4 py-3">
                        {getStatusBadge(extension.status)}
                      </td>
                    </tr>

                    {/* Expanded View */}
                    {isExpanded && (
                      <ExpandedFieldsList extension={extension} />
                    )}
                  </React.Fragment>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-200">
        <p className="text-sm text-gray-600">
          Showing {processedExtensions.length} of {extensions?.length || 0}{' '}
          overrides
        </p>
      </div>
    </div>
  )
}
