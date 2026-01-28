import React, { useState } from 'react'
import { ComponentAnalysis, RuleViolation } from '@/types/code-smells'
import { Search, ArrowUpDown, ChevronRight, ChevronDown, AlertCircle } from 'lucide-react'

interface CodeSmellsTableProps {
  components: ComponentAnalysis[]
}

type SortColumn = 'name' | 'severity' | 'violations'

/**
 * Get severity badge styling
 */
function getSeverityBadge(level: ComponentAnalysis['severityLevel']) {
  const styles = {
    critical: 'bg-red-100 text-red-800 border-red-200',
    high: 'bg-orange-100 text-orange-800 border-orange-200',
    medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    low: 'bg-blue-100 text-blue-800 border-blue-200',
    clean: 'bg-green-100 text-green-800 border-green-200'
  }

  const labels = {
    critical: 'Critical',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    clean: 'Clean'
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[level]}`}>
      {labels[level]}
    </span>
  )
}

/**
 * Get violation type badge
 */
function getViolationTypeBadge(type: 'BUG' | 'CODE_SMELL') {
  if (type === 'BUG') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-800">
        Bug
      </span>
    )
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
      Code Smell
    </span>
  )
}

/**
 * Get priority badge
 */
function getPriorityBadge(priority: 'MAJOR' | 'MINOR') {
  if (priority === 'MAJOR') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
        Major
      </span>
    )
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
      Minor
    </span>
  )
}

/**
 * Expandable violation details
 */
function ViolationsList({ violations }: { violations: RuleViolation[] }) {
  if (violations.length === 0) {
    return (
      <tr className="bg-green-50">
        <td colSpan={4} className="px-4 py-6 text-center">
          <div className="text-green-700 font-medium">
            ✓ No violations found - Clean code!
          </div>
        </td>
      </tr>
    )
  }

  // Group by severity
  const violationsBySeverity = {
    critical: violations.filter(v => v.severity === 4),
    high: violations.filter(v => v.severity === 3),
    medium: violations.filter(v => v.severity === 2),
    low: violations.filter(v => v.severity === 1)
  }

  return (
    <>
      {Object.entries(violationsBySeverity).map(([severity, viols]) => {
        if (viols.length === 0) return null

        return (
          <React.Fragment key={severity}>
            {/* Severity group header */}
            <tr className="bg-gray-100">
              <td colSpan={4} className="px-4 py-2">
                <h4 className="text-sm font-semibold text-gray-900 uppercase">
                  {severity} Severity ({viols.length})
                </h4>
              </td>
            </tr>

            {/* Violations */}
            {viols.map((violation, idx) => (
              <tr key={`${violation.ruleKey}-${idx}`} className="bg-gray-50 border-b border-gray-200">
                <td className="px-4 py-3">
                  <div className="pl-8">
                    <div className="font-medium text-sm text-gray-900">
                      {violation.ruleName}
                    </div>
                    <div className="text-sm text-gray-700 mt-1">
                      {violation.message}
                    </div>
                    {violation.matchedNode && (
                      <div className="text-xs text-gray-500 mt-1 font-mono">
                        Match: {violation.matchedNode}
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  {getViolationTypeBadge(violation.type)}
                </td>
                <td className="px-4 py-3">
                  {getPriorityBadge(violation.priority)}
                </td>
                <td className="px-4 py-3 text-center">
                  <span className="font-semibold text-gray-900">
                    {violation.severity} pt{violation.severity !== 1 ? 's' : ''}
                  </span>
                </td>
              </tr>
            ))}
          </React.Fragment>
        )
      })}
    </>
  )
}

export const CodeSmellsTable = ({ components }: CodeSmellsTableProps) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortColumn>('severity')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc') // Worst first by default
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  // Filter and sort
  let processedComponents = components || []

  // Search
  if (searchQuery) {
    const query = searchQuery.toLowerCase()
    processedComponents = processedComponents.filter(comp =>
      comp.componentName.toLowerCase().includes(query) ||
      comp.componentType.toLowerCase().includes(query)
    )
  }

  // Sort
  processedComponents = [...processedComponents].sort((a, b) => {
    let comparison = 0

    switch (sortBy) {
      case 'name':
        comparison = a.componentName.localeCompare(b.componentName)
        break
      case 'severity':
        comparison = a.severityScore - b.severityScore
        break
      case 'violations':
        comparison = a.violations.length - b.violations.length
        break
    }

    return sortOrder === 'asc' ? comparison : -comparison
  })

  const toggleSort = (column: SortColumn) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(column)
      setSortOrder('desc') // Default to desc (worst first)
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
            placeholder="Search components by name or type..."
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
                Type
              </th>
              <th
                className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => toggleSort('violations')}
              >
                <div className="flex items-center gap-2">
                  Violations
                  {getSortIcon('violations')}
                </div>
              </th>
              <th
                className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => toggleSort('severity')}
              >
                <div className="flex items-center gap-2">
                  Severity
                  {getSortIcon('severity')}
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {processedComponents.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                  No components found
                </td>
              </tr>
            ) : (
              processedComponents.map((component) => {
                const isExpanded = expandedRows.has(component.componentId)

                return (
                  <React.Fragment key={component.componentId}>
                    {/* Component row */}
                    <tr className="hover:bg-gray-50">
                      <td
                        className="px-4 py-3 cursor-pointer"
                        onClick={() => toggleRow(component.componentId)}
                      >
                        <div className="flex items-center gap-2">
                          {isExpanded ? (
                            <ChevronDown size={16} className="text-gray-400" />
                          ) : (
                            <ChevronRight size={16} className="text-gray-400" />
                          )}
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {component.componentName}
                            </div>
                            <div className="text-xs text-gray-500">
                              v{component.version}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-800">
                          {component.componentType}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {component.violations.length > 0 && (
                            <AlertCircle size={16} className="text-orange-600" />
                          )}
                          <span className="text-sm font-medium text-gray-900">
                            {component.violations.length}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {getSeverityBadge(component.severityLevel)}
                          <span className="text-sm text-gray-600">
                            Score: {component.severityScore}
                          </span>
                        </div>
                      </td>
                    </tr>

                    {/* Expanded details */}
                    {isExpanded && (
                      <ViolationsList violations={component.violations} />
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
          Showing {processedComponents.length} of {components.length} component(s)
        </p>
      </div>
    </div>
  )
}
