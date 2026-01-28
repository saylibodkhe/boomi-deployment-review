// Extension type definitions for Boomi Component Overrides

export interface ComponentOverrides {
  Connections?: ConnectionOverrides
  Operations?: any
  PartnerOverrides?: any
  Properties?: any
  Extensions?: ExtensionsSection
  CrossReferenceOverrides?: any
  PGPOverrides?: any
  DefinedProcessPropertyOverrides?: DefinedProcessPropertyOverridesSection
}

export interface ConnectionOverrides {
  ConnectionOverride?: ConnectionOverride[]
}

export interface ConnectionOverride {
  '@id'?: string
  field?: ConnectionField[]
}

export interface ConnectionField {
  '@id'?: string
  '@label'?: string
  '@overrideable'?: string
  '@xpath'?: string
}

export interface ExtensionsSection {
  ObjectDefinitions?: ObjectDefinitionsSection
  DataMaps?: DataMapsSection
}

export interface ObjectDefinitionsSection {
  objectDefinition?: ExtensionObjectDefinition[]
  unusedProfiles?: any
}

export interface DataMapsSection {
  unusedMaps?: any[]
}

export interface DefinedProcessPropertyOverridesSection {
  OverrideableDefinedProcessPropertyComponent?: OverrideableComponent[]
}

export interface OverrideableComponent {
  '@componentId'?: string
  OverrideableDefinedProcessPropertyValue?: OverrideableProperty[]
}

export interface OverrideableProperty {
  '@key'?: string
  '@name'?: string
  '@overrideable'?: string
}

// Keep the old ComponentExtensions for backward compatibility
export interface ComponentExtensions {
  objectDefinitions?: ExtensionObjectDefinition[]
  unusedMaps?: any[]
}

export interface ExtensionObjectDefinition {
  '@connectionId'?: string
  '@connectorType'?: string
  '@id'?: string
  '@name'?: string
  '@objectType'?: string
  '@userDefined'?: string
  profiles?: ExtensionProfile[]
}

export interface ExtensionProfile {
  '@id'?: string
  '@name'?: string
  '@operationId'?: string
  '@operationProfilePath'?: string
  '@operationProfileRole'?: string
  '@operationType'?: string
  '@type'?: string
}

export interface ExtensionComparison {
  status: 'added' | 'removed' | 'modified' | 'unchanged' | 'notEnabled'
  objectDefinitionId: string
  name: string
  connectorType: string
  overrideType: 'Extension' | 'Connection' | 'Property' | 'Other' // Type of override
  sourceData?: ExtensionObjectDefinition | ConnectionOverride | any
  targetData?: ExtensionObjectDefinition | ConnectionOverride | any
  changes?: ExtensionChange[]
}

export interface ExtensionChange {
  field: string
  oldValue: any
  newValue: any
  changeType: 'added' | 'modified' | 'removed'
}

export interface ExtensionComparisonResult {
  componentId: string
  componentName: string
  sourceVersion: number
  targetVersion: number
  extensions: ExtensionComparison[]
  summary: {
    total: number
    added: number
    modified: number
    removed: number
    unchanged: number
    notEnabled: number
  }
  timestamp: string
}
