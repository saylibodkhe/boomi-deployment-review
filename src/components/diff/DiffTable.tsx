import { useState } from 'react'
import { ComponentDiff, DiffStatus } from '@/types/diff'
import { DiffRow } from './DiffRow'
import { Search, ArrowUpDown } from 'lucide-react'
import { useDebounce } from '@/hooks/useDebounce'
import {
  searchComponents,
  sortComponents,
  filterByStatus,
} from '@/utils/diff'

interface DiffTableProps {
  components: ComponentDiff[]
  activeFilter: DiffStatus | 'all'
}

export const DiffTable = ({ components, activeFilter }: DiffTableProps) => {
  console.log('[DiffTable] Rendering with:', {
    componentsType: typeof components,
    isArray: Array.isArray(components),
    componentsLength: components?.length,
    activeFilter
  })

  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'name' | 'type' | 'status'>('name')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  const debouncedSearch = useDebounce(searchQuery, 300)

  // Apply filters, search, and sort
  let processedComponents = components || []
  console.log('[DiffTable] Initial processedComponents:', processedComponents.length)

  // Filter by status
  processedComponents = filterByStatus(processedComponents, activeFilter)
  console.log('[DiffTable] After filterByStatus:', processedComponents.length)

  // Search
  if (debouncedSearch) {
    processedComponents = searchComponents(processedComponents, debouncedSearch)
    console.log('[DiffTable] After searchComponents:', processedComponents.length)
  }

  // Sort
  processedComponents = sortComponents(processedComponents, sortBy, sortOrder)
  console.log('[DiffTable] After sortComponents:', processedComponents.length)

  const toggleSort = (column: 'name' | 'type' | 'status') => {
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

  const getSortIcon = (column: 'name' | 'type' | 'status') => {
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
            placeholder="Search components by name, type, or ID..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="w-12 px-4 py-3"></th>
              <th
                className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => toggleSort('name')}
              >
                <div className="flex items-center gap-2">
                  Component Name
                  {getSortIcon('name')}
                </div>
              </th>
              <th
                className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                onClick={() => toggleSort('type')}
              >
                <div className="flex items-center gap-2">
                  Type
                  {getSortIcon('type')}
                </div>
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
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                Changes
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {processedComponents.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                  No components found
                </td>
              </tr>
            ) : (
              processedComponents.map((component) => (
                <DiffRow
                  key={component.id}
                  component={component}
                  isExpanded={expandedRows.has(component.id)}
                  onToggle={() => toggleRow(component.id)}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-200">
        <p className="text-sm text-gray-600">
          Showing {processedComponents.length} of {components?.length || 0} components
        </p>
      </div>
    </div>
  )
}
