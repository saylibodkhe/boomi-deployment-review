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
  processName?: string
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

export interface ComponentManifestEntry {
  componentId: string
  componentType: string
  componentName?: string
  packageVersion?: string
}

export interface PackagedComponentManifest {
  packageId: string
  packageVersion: string
  components: ComponentManifestEntry[]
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
