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
  componentId?: string // The selected component ID from PackageSelector
  sourceVersion?: number // Version of the selected component in source package
  targetVersion?: number // Version of the selected component in target package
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
