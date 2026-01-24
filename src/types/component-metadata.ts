// Component Metadata Type Definitions

// Query Filter Types
export interface QueryFilterExpression {
  operator: 'IS_NOT_NULL' | 'EQUALS' | 'CONTAINS' | 'GREATER_THAN' | 'and' | 'or'
  property?: string
  argument?: string[]
  nestedExpression?: QueryFilterExpression[] // For complex queries
}

export interface QueryFilter {
  expression: QueryFilterExpression
}

export interface QueryRequest {
  QueryFilter: QueryFilter
  queryToken?: string
}

export interface QueryResult<T> {
  '@type': 'QueryResult'
  result: T[]
  queryToken?: string // Present if there are more pages
  numberOfResults?: number
}

// Component Metadata Types
export interface ComponentMetadata {
  '@type': 'ComponentMetadata'
  componentId: string
  name: string // THIS is what we display in UI
  type: string // e.g., 'process', 'connector', 'map'
  version?: number
  createdDate?: string
  createdBy?: string
  modifiedDate?: string
  modifiedBy?: string
  deleted?: boolean
  currentVersion?: boolean
  folderName?: string
  folderId?: string
  branchName?: string
  branchId?: string
}

// Extended PackagedComponent (with resolved name)
export interface PackagedComponentWithName {
  id: string
  componentId: string
  componentType: string
  componentName: string // Resolved from ComponentMetadata
  version?: string
  packageVersion?: string
  createdDate?: string
}

// Store State Types
export interface ComponentMetadataState {
  // Data
  componentsMap: Record<string, ComponentMetadata> // componentId -> metadata
  packagedComponents: PackagedComponentWithName[]

  // Cache metadata
  lastFetchedAt: number | null
  lastCreatedDate: string | null // Most recent createdDate for delta queries

  // Loading states
  isLoadingQuery: boolean
  isLoadingMetadata: boolean
  fetchProgress: {
    total: number
    completed: number
  } | null

  // Errors
  queryError: string | null
  metadataError: string | null

  // Actions
  fetchComponentsWithMetadata: (forceFull?: boolean) => Promise<void>
  refreshCache: () => Promise<void>
  clearCache: () => void
  isInitialLoad: () => boolean
}
