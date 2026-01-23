// Component Diff Type Definitions

export type DiffStatus = 'added' | 'modified' | 'removed' | 'unchanged'

export interface PropertyChange {
  property: string
  oldValue: any
  newValue: any
  changeType?: 'added' | 'modified' | 'removed'
}

export interface ComponentDiff {
  id: string
  name: string
  type: string
  status: DiffStatus
  changes: PropertyChange[]
  metadata?: Record<string, any>
}

export interface DiffSummary {
  total: number
  added: number
  modified: number
  removed: number
  unchanged: number
}

export interface DiffResult {
  packageId: string
  environmentId: string
  packageName?: string
  environmentName?: string
  components: ComponentDiff[]
  summary: DiffSummary
  timestamp: string
}

export interface DiffRequest {
  packagedComponentId: string
  environmentId: string
  componentIds: string[]
}

export interface CategorizedDiff {
  added: ComponentDiff[]
  modified: ComponentDiff[]
  removed: ComponentDiff[]
  unchanged: ComponentDiff[]
}
