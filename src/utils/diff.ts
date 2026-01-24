import { DiffResult, CategorizedDiff, ComponentDiff, DiffStatus } from '@/types/diff'

/**
 * Categorize diff components by their status
 */
export const categorizeDifferences = (
  diffResult: DiffResult
): CategorizedDiff => {
  const components = diffResult.components

  return {
    added: components.filter((c) => c.status === 'added'),
    modified: components.filter((c) => c.status === 'modified'),
    removed: components.filter((c) => c.status === 'removed'),
    unchanged: components.filter((c) => c.status === 'unchanged'),
  }
}

/**
 * Filter components by status
 */
export const filterByStatus = (
  components: ComponentDiff[],
  status: DiffStatus | 'all'
): ComponentDiff[] => {
  if (!components || !Array.isArray(components)) {
    console.warn('[filterByStatus] components is not an array:', components)
    return []
  }
  if (status === 'all') {
    return components
  }
  return components.filter((c) => c.status === status)
}

/**
 * Sort components by a given field
 */
export const sortComponents = (
  components: ComponentDiff[],
  sortBy: 'name' | 'type' | 'status',
  order: 'asc' | 'desc' = 'asc'
): ComponentDiff[] => {
  if (!components || !Array.isArray(components)) {
    console.warn('[sortComponents] components is not an array:', components)
    return []
  }
  const sorted = [...components].sort((a, b) => {
    let comparison = 0

    switch (sortBy) {
      case 'name':
        comparison = a.name.localeCompare(b.name)
        break
      case 'type':
        comparison = a.type.localeCompare(b.type)
        break
      case 'status':
        comparison = a.status.localeCompare(b.status)
        break
    }

    return order === 'asc' ? comparison : -comparison
  })

  return sorted
}

/**
 * Search components by name or type
 */
export const searchComponents = (
  components: ComponentDiff[],
  query: string
): ComponentDiff[] => {
  if (!components || !Array.isArray(components)) {
    console.warn('[searchComponents] components is not an array:', components)
    return []
  }
  if (!query.trim()) {
    return components
  }

  const lowerQuery = query.toLowerCase()

  return components.filter(
    (c) =>
      c.name.toLowerCase().includes(lowerQuery) ||
      c.type.toLowerCase().includes(lowerQuery) ||
      c.id.toLowerCase().includes(lowerQuery)
  )
}

/**
 * Get status badge color classes
 */
export const getStatusColorClasses = (status: DiffStatus): string => {
  switch (status) {
    case 'added':
      return 'bg-diff-added-50 border-diff-added-200 text-diff-added-800'
    case 'modified':
      return 'bg-diff-modified-50 border-diff-modified-200 text-diff-modified-800'
    case 'removed':
      return 'bg-diff-removed-50 border-diff-removed-200 text-diff-removed-800'
    case 'unchanged':
      return 'bg-diff-unchanged-50 border-diff-unchanged-200 text-diff-unchanged-600'
    default:
      return 'bg-gray-50 border-gray-200 text-gray-600'
  }
}

/**
 * Get status text color classes
 */
export const getStatusTextColor = (status: DiffStatus): string => {
  switch (status) {
    case 'added':
      return 'text-diff-added-700'
    case 'modified':
      return 'text-diff-modified-700'
    case 'removed':
      return 'text-diff-removed-700'
    case 'unchanged':
      return 'text-diff-unchanged-600'
    default:
      return 'text-gray-600'
  }
}

/**
 * Format status for display
 */
export const formatStatus = (status: DiffStatus): string => {
  return status.charAt(0).toUpperCase() + status.slice(1)
}
