// Boomi API Type Definitions

export interface PackagedComponent {
  id: string
  packageId?: string // Unique package ID from Boomi API
  name: string
  type: string
  version: string
  packageVersion?: string
  description?: string
  createdDate?: string
  modifiedDate?: string
  folderId?: string
  folderName?: string
  componentId?: string
  componentVersion?: number
  componentType?: string
  processName?: string
  deleted?: boolean
  shareable?: boolean
  fullyPubliclyConsumable?: boolean
  branchName?: string
}

export interface Environment {
  '@type'?: string // e.g., "Environment"
  id: string
  name: string
  classification: string
  type?: string
  description?: string
  accountId?: string
}

export interface ComponentInfo {
  '@type'?: string
  id: string
  version: number
}

export interface PackagedComponentManifest {
  '@type'?: string
  packageId: string
  componentInfo: ComponentInfo[]
}

export interface ApiResponse<T> {
  '@type'?: string // e.g., "QueryResult"
  result: T[]
  numberOfResults?: number
}

export interface DeployedPackage {
  '@type'?: string
  deploymentId: string
  version?: number
  packageId: string
  packageVersion?: string
  environmentId: string
  componentId: string
  componentVersion?: number
  componentType?: string
  deployedDate?: string
  deployedBy?: string
  notes?: string
  active?: boolean
  branchName?: string
}

export interface ApiError {
  code: string
  message: string
  details?: string
}

// Component Diff Request/Response Types
export interface ComponentDiffRequestPayload {
  componentId: string
  sourceVersion: number
  targetVersion: number
}

export interface ChangeKey {
  '@type'?: string
  'key-part'?: Array<{
    '@type'?: string
    attribute: string
    value: string
  }>
  elementName: string
}

export interface ChangeValue {
  '@type'?: string
  value: string
  xpath: string
}

export interface Change {
  '@type'?: string
  elementKey?: ChangeKey
  newValue?: ChangeValue
  oldValue?: ChangeValue
  type: 'element' | 'attribute'
  changedParticleName: string
}

export interface ChangeAggregation {
  '@type'?: string
  change?: Change[]
  total: number
}

export interface GenericDiff {
  '@type'?: string
  addition?: ChangeAggregation
  modification?: ChangeAggregation
  deletion?: ChangeAggregation
}

export interface ComponentDiffResponse {
  '@type'?: string
  GenericDiff?: GenericDiff
  message?: string
}

// Component API Response (XML-based)
export interface ComponentXMLResponse {
  component?: any // The XML structure varies by component type
  [key: string]: any // Allow any XML structure
}

// Shape information from Component XML
export interface ComponentShape {
  shapeId: string
  shapeName: string
}
