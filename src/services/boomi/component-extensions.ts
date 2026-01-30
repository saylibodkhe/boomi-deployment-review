import { boomiClient } from './client'
import { XMLParser } from 'fast-xml-parser'
import {
  ComponentExtensions,
  ComponentOverrides,
  ExtensionObjectDefinition,
  ExtensionComparison,
  ExtensionChange,
  ConnectionOverride,
  ConnectionField,
  OverrideableComponent,
  OverrideableProperty,
} from '@/types/extensions'
import { ComponentMetadataService } from './component-metadata'

/**
 * Fetch component extensions from the Component API
 * @param componentId The component ID
 * @param version The component version
 * @returns ComponentExtensions object or null if not found
 */
export const getComponentExtensions = async (
  componentId: string,
  version: number
): Promise<ComponentExtensions | null> => {
  const cacheKey = `${componentId}~${version}`

  try {
    console.log(``)
    console.log(`[ComponentExtensions] ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    console.log(`[ComponentExtensions] Fetching Component XML`)
    console.log(`[ComponentExtensions] Component ID: ${componentId}`)
    console.log(`[ComponentExtensions] Version:      ${version}`)
    console.log(`[ComponentExtensions] Cache Key:    ${cacheKey}`)
    console.log(`[ComponentExtensions] API Endpoint: /Component/${cacheKey}`)
    console.log(`[ComponentExtensions] ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)

    // Make API call to get component XML
    const response = await boomiClient.get(`/Component/${cacheKey}`, {
      headers: {
        Accept: 'application/xml',
      },
      responseType: 'text', // Get raw XML text
    })

    console.log(`[ComponentExtensions] ✅ Component XML fetched successfully`)
    console.log(`[ComponentExtensions] Response size: ${response.data.length} characters`)
    console.log(`[ComponentExtensions] Response type: ${typeof response.data}`)

    // Parse XML to extract extensions
    console.log(`[ComponentExtensions] 🔍 Parsing XML to extract extensions...`)
    const extensions = parseExtensions(response.data)

    if (!extensions) {
      console.log(`[ComponentExtensions] ⚠️  No extensions found in component ${cacheKey}`)
      console.log(`[ComponentExtensions] This component does not have processOverrides.Overrides.Extensions`)
      return null
    }

    const objDefCount = extensions.objectDefinitions?.length || 0
    console.log(`[ComponentExtensions] ✅ Found ${objDefCount} object definition(s)`)

    if (objDefCount > 0) {
      console.log(`[ComponentExtensions] Object Definition Details:`)
      extensions.objectDefinitions?.forEach((objDef, index) => {
        console.log(`[ComponentExtensions]   ${index + 1}. ID: ${objDef['@id']} | Name: ${objDef['@name']} | Type: ${objDef['@connectorType']}`)
        const profileCount = objDef.profiles?.length || 0
        console.log(`[ComponentExtensions]      → ${profileCount} profile(s)`)
      })
    }

    return extensions
  } catch (error) {
    console.error(``)
    console.error(`[ComponentExtensions] ❌ ERROR: Failed to fetch component ${cacheKey}`)
    console.error(`[ComponentExtensions] Component ID: ${componentId}`)
    console.error(`[ComponentExtensions] Version:      ${version}`)
    console.error(`[ComponentExtensions] Error details:`, error)

    if (error && typeof error === 'object' && 'response' in error) {
      const axiosError = error as any
      console.error(`[ComponentExtensions] HTTP Status:  ${axiosError.response?.status}`)
      console.error(`[ComponentExtensions] Status Text:  ${axiosError.response?.statusText}`)
      console.error(`[ComponentExtensions] Response:     `, axiosError.response?.data)
    }

    throw error
  }
}

/**
 * Get all component overrides (not just extensions)
 * @param componentId The component ID
 * @param version The component version
 * @returns ComponentOverrides object or null if not found
 */
export const getComponentOverrides = async (
  componentId: string,
  version: number
): Promise<ComponentOverrides | null> => {
  const cacheKey = `${componentId}~${version}`

  try {
    console.log(``)
    console.log(`[ComponentOverrides] ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    console.log(`[ComponentOverrides] Fetching Component XML`)
    console.log(`[ComponentOverrides] Component ID: ${componentId}`)
    console.log(`[ComponentOverrides] Version:      ${version}`)
    console.log(`[ComponentOverrides] Cache Key:    ${cacheKey}`)
    console.log(`[ComponentOverrides] API Endpoint: /Component/${cacheKey}`)
    console.log(`[ComponentOverrides] ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)

    // Make API call to get component XML
    const response = await boomiClient.get(`/Component/${cacheKey}`, {
      headers: {
        Accept: 'application/xml',
      },
      responseType: 'text',
    })

    console.log(`[ComponentOverrides] ✅ Component XML fetched successfully`)
    console.log(`[ComponentOverrides] Response size: ${response.data.length} characters`)

    // Parse XML to extract all overrides
    console.log(`[ComponentOverrides] 🔍 Parsing XML to extract all overrides...`)
    const overrides = parseOverrides(response.data)

    if (!overrides) {
      console.log(`[ComponentOverrides] ⚠️  No overrides found in component ${cacheKey}`)
      return null
    }

    // Log what we found
    console.log(`[ComponentOverrides] ✅ Overrides found:`)
    if (overrides.Connections?.ConnectionOverride) {
      console.log(`[ComponentOverrides]   • Connections: ${overrides.Connections.ConnectionOverride.length} connection(s)`)
    }
    if (overrides.Extensions?.ObjectDefinitions?.objectDefinition) {
      console.log(`[ComponentOverrides]   • Extensions: ${overrides.Extensions.ObjectDefinitions.objectDefinition.length} object definition(s)`)
    }
    if (overrides.DefinedProcessPropertyOverrides?.OverrideableDefinedProcessPropertyComponent) {
      console.log(`[ComponentOverrides]   • Process Properties: ${overrides.DefinedProcessPropertyOverrides.OverrideableDefinedProcessPropertyComponent.length} component(s)`)
    }

    return overrides
  } catch (error) {
    console.error(``)
    console.error(`[ComponentOverrides] ❌ ERROR: Failed to fetch component ${cacheKey}`)
    console.error(`[ComponentOverrides] Component ID: ${componentId}`)
    console.error(`[ComponentOverrides] Version:      ${version}`)
    console.error(`[ComponentOverrides] Error details:`, error)

    if (error && typeof error === 'object' && 'response' in error) {
      const axiosError = error as any
      console.error(`[ComponentOverrides] HTTP Status:  ${axiosError.response?.status}`)
      console.error(`[ComponentOverrides] Status Text:  ${axiosError.response?.statusText}`)
    }

    throw error
  }
}

/**
 * Parse XML component data and extract all overrides
 * Navigates to processOverrides.Overrides
 */
function parseOverrides(xmlData: string): ComponentOverrides | null {
  try {
    // Configure XML parser
    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@',
      parseAttributeValue: false,
      isArray: (tagName) => {
        // Force these to always be arrays
        return [
          'objectDefinition',
          'profile',
          'ConnectionOverride',
          'field',
          'OverrideableDefinedProcessPropertyComponent',
          'OverrideableDefinedProcessPropertyValue',
        ].includes(tagName)
      },
    })

    const parsed = parser.parse(xmlData)
    console.log('[ComponentOverrides] XML parsed successfully')

    // Navigate to Overrides section
    const component = parsed['bns:Component']
    if (!component) {
      console.warn('[ComponentOverrides] No bns:Component found in XML')
      return null
    }

    const processOverrides = component['bns:processOverrides']
    if (!processOverrides) {
      console.log('[ComponentOverrides] No processOverrides found')
      return null
    }

    const overrides = processOverrides.Overrides
    if (!overrides) {
      console.log('[ComponentOverrides] No Overrides found')
      return null
    }

    console.log('[ComponentOverrides] Found Overrides section')
    console.log('[ComponentOverrides] Available sections:', Object.keys(overrides).join(', '))

    // Return the entire Overrides object
    return overrides as ComponentOverrides
  } catch (error) {
    console.error('[ComponentOverrides] Error parsing XML:', error)
    throw new Error('Failed to parse component XML')
  }
}

/**
 * Parse XML component data and extract extensions (legacy function)
 * Navigates to processOverrides.Overrides.Extensions
 */
function parseExtensions(xmlData: string): ComponentExtensions | null {
  try {
    // Configure XML parser
    const parser = new XMLParser({
      ignoreAttributes: false, // Keep attributes like @name and @id
      attributeNamePrefix: '@', // Prefix for attributes
      parseAttributeValue: false, // Keep attribute values as strings
      isArray: (tagName) => {
        // Ensure these are always arrays even if single element
        return ['objectDefinition', 'profile'].includes(tagName)
      },
    })

    const parsed = parser.parse(xmlData)
    console.log('[ComponentExtensions] XML parsed successfully')

    // Navigate to Extensions section
    const component = parsed['bns:Component']
    if (!component) {
      console.warn('[ComponentExtensions] No bns:Component found in XML')
      return null
    }

    const processOverrides = component['bns:processOverrides']
    if (!processOverrides) {
      console.log('[ComponentExtensions] No processOverrides found')
      return null
    }

    const overrides = processOverrides.Overrides
    if (!overrides) {
      console.log('[ComponentExtensions] No Overrides found')
      return null
    }

    const extensions = overrides.Extensions
    if (!extensions) {
      console.log('[ComponentExtensions] No Extensions found')
      return null
    }

    // Extract object definitions
    const objectDefinitions =
      extensions.ObjectDefinitions?.objectDefinition || []

    // Ensure objectDefinitions is an array
    const objDefArray = Array.isArray(objectDefinitions)
      ? objectDefinitions
      : [objectDefinitions]

    // Extract unused maps
    const unusedMaps = extensions.DataMaps?.unusedMaps || []

    console.log(
      `[ComponentExtensions] Extracted ${objDefArray.length} object definitions`
    )

    return {
      objectDefinitions: objDefArray,
      unusedMaps: Array.isArray(unusedMaps) ? unusedMaps : [],
    }
  } catch (error) {
    console.error('[ComponentExtensions] Error parsing XML:', error)
    throw new Error('Failed to parse component XML')
  }
}

/**
 * Compare all overrides between source and target
 * @param source Source overrides
 * @param target Target overrides
 * @returns Array of all override comparisons
 */
export const compareOverrides = async (
  source: ComponentOverrides | null,
  target: ComponentOverrides | null
): Promise<ExtensionComparison[]> => {
  console.log('')
  console.log('[ComponentOverrides] ═══════════════════════════════════════════')
  console.log('[ComponentOverrides] Starting Overrides Comparison')
  console.log('[ComponentOverrides] ═══════════════════════════════════════════')

  const allComparisons: ExtensionComparison[] = []

  // Compare Connections (async - fetches component names)
  const connectionComparisons = await compareConnections(
    source?.Connections?.ConnectionOverride || [],
    target?.Connections?.ConnectionOverride || []
  )
  allComparisons.push(...connectionComparisons)
  console.log(`[ComponentOverrides] Connections: ${connectionComparisons.length} comparison(s)`)

  // Compare Extensions (ObjectDefinitions)
  const extensionComparisons = compareExtensions(
    source?.Extensions
      ? {
          objectDefinitions: source.Extensions.ObjectDefinitions?.objectDefinition || [],
          unusedMaps: source.Extensions.DataMaps?.unusedMaps || [],
        }
      : null,
    target?.Extensions
      ? {
          objectDefinitions: target.Extensions.ObjectDefinitions?.objectDefinition || [],
          unusedMaps: target.Extensions.DataMaps?.unusedMaps || [],
        }
      : null
  )
  allComparisons.push(...extensionComparisons)
  console.log(`[ComponentOverrides] Extensions: ${extensionComparisons.length} comparison(s)`)

  // Compare Process Properties
  const propertyComparisons = compareProcessProperties(
    source?.DefinedProcessPropertyOverrides?.OverrideableDefinedProcessPropertyComponent || [],
    target?.DefinedProcessPropertyOverrides?.OverrideableDefinedProcessPropertyComponent || []
  )
  allComparisons.push(...propertyComparisons)
  console.log(`[ComponentOverrides] Process Properties: ${propertyComparisons.length} comparison(s)`)

  console.log('')
  console.log('[ComponentOverrides] ═══════════════════════════════════════════')
  console.log('[ComponentOverrides] Comparison Complete')
  console.log('[ComponentOverrides] ═══════════════════════════════════════════')
  console.log(`[ComponentOverrides] Total comparisons:  ${allComparisons.length}`)
  console.log(`[ComponentOverrides]   • Added:          ${allComparisons.filter(c => c.status === 'added').length}`)
  console.log(`[ComponentOverrides]   • Modified:       ${allComparisons.filter(c => c.status === 'modified').length}`)
  console.log(`[ComponentOverrides]   • Removed:        ${allComparisons.filter(c => c.status === 'removed').length}`)
  console.log(`[ComponentOverrides]   • Unchanged:      ${allComparisons.filter(c => c.status === 'unchanged').length}`)
  console.log('[ComponentOverrides] ═══════════════════════════════════════════')
  console.log('')

  return allComparisons
}

/**
 * Check if a ConnectionOverride has all fields disabled (overrideable=false)
 * This indicates that the connection is defined but not enabled for overriding
 */
function isNotEnabled(conn: ConnectionOverride | undefined): boolean {
  if (!conn) return false
  const fields = conn.field || []
  if (fields.length === 0) return false
  return fields.every(f => f['@overrideable'] === 'false')
}

/**
 * Compare connection overrides
 * Fetches component names from ComponentMetadata API
 */
async function compareConnections(
  source: ConnectionOverride[],
  target: ConnectionOverride[]
): Promise<ExtensionComparison[]> {
  const comparisons: ExtensionComparison[] = []

  const sourceMap = new Map<string, ConnectionOverride>()
  const targetMap = new Map<string, ConnectionOverride>()

  source.forEach((conn) => {
    if (conn['@id']) {
      sourceMap.set(conn['@id'], conn)
    }
  })

  target.forEach((conn) => {
    if (conn['@id']) {
      targetMap.set(conn['@id'], conn)
    }
  })

  const allIds = new Set([...sourceMap.keys(), ...targetMap.keys()])

  // Fetch component metadata for all connection IDs to get their names
  console.log(`[ComponentOverrides] Fetching metadata for ${allIds.size} connection(s)...`)
  const componentMetadataMap = await ComponentMetadataService.getBatch(Array.from(allIds))
  console.log(`[ComponentOverrides] Fetched metadata for ${componentMetadataMap.size} connection(s)`)

  for (const id of allIds) {
    const sourceConn = sourceMap.get(id)
    const targetConn = targetMap.get(id)

    // Get component name from metadata, fallback to ID if not found
    const metadata = componentMetadataMap.get(id)
    const componentName = metadata?.name || `Connection ${id.substring(0, 8)}...`
    const componentType = metadata?.type || 'Connection'

    // CHECK FOR NOT ENABLED STATUS FIRST
    // If both source and target exist and both have all fields with overrideable=false,
    // then this connection is "Not Enabled"
    if (sourceConn && targetConn &&
        isNotEnabled(sourceConn) && isNotEnabled(targetConn)) {
      comparisons.push({
        status: 'notEnabled',
        objectDefinitionId: id,
        name: componentName,
        connectorType: componentType,
        overrideType: 'Connection',
        sourceData: sourceConn,
        targetData: targetConn,
        changes: [],
      })
      continue
    }

    if (sourceConn && !targetConn) {
      // Added
      comparisons.push({
        status: 'added',
        objectDefinitionId: id,
        name: componentName,
        connectorType: componentType,
        overrideType: 'Connection',
        sourceData: sourceConn,
        changes: [],
      })
    } else if (!sourceConn && targetConn) {
      // Removed
      comparisons.push({
        status: 'removed',
        objectDefinitionId: id,
        name: componentName,
        connectorType: componentType,
        overrideType: 'Connection',
        targetData: targetConn,
        changes: [],
      })
    } else if (sourceConn && targetConn) {
      // Compare fields
      const changes = compareConnectionFields(sourceConn, targetConn)

      comparisons.push({
        status: changes.length > 0 ? 'modified' : 'unchanged',
        objectDefinitionId: id,
        name: componentName,
        connectorType: componentType,
        overrideType: 'Connection',
        sourceData: sourceConn,
        targetData: targetConn,
        changes,
      })
    }
  }

  return comparisons
}

/**
 * Compare connection fields
 */
function compareConnectionFields(
  source: ConnectionOverride,
  target: ConnectionOverride
): ExtensionChange[] {
  const changes: ExtensionChange[] = []

  const sourceFields = source.field || []
  const targetFields = target.field || []

  const sourceFieldMap = new Map<string, ConnectionField>()
  const targetFieldMap = new Map<string, ConnectionField>()

  sourceFields.forEach(f => {
    if (f['@id']) sourceFieldMap.set(f['@id'], f)
  })

  targetFields.forEach(f => {
    if (f['@id']) targetFieldMap.set(f['@id'], f)
  })

  const allFieldIds = new Set([...sourceFieldMap.keys(), ...targetFieldMap.keys()])

  for (const fieldId of allFieldIds) {
    const sourceField = sourceFieldMap.get(fieldId)
    const targetField = targetFieldMap.get(fieldId)

    if (sourceField && !targetField) {
      changes.push({
        field: `Field: ${sourceField['@label'] || fieldId}`,
        oldValue: null,
        newValue: `overrideable=${sourceField['@overrideable']}`,
        changeType: 'added',
      })
    } else if (!sourceField && targetField) {
      changes.push({
        field: `Field: ${targetField['@label'] || fieldId}`,
        oldValue: `overrideable=${targetField['@overrideable']}`,
        newValue: null,
        changeType: 'removed',
      })
    } else if (sourceField && targetField) {
      // Check if overrideable changed
      if (sourceField['@overrideable'] !== targetField['@overrideable']) {
        changes.push({
          field: `Field: ${sourceField['@label'] || fieldId}`,
          oldValue: `overrideable=${targetField['@overrideable']}`,
          newValue: `overrideable=${sourceField['@overrideable']}`,
          changeType: 'modified',
        })
      }
      // Check if label changed
      if (sourceField['@label'] !== targetField['@label']) {
        changes.push({
          field: `Field ${fieldId} label`,
          oldValue: targetField['@label'],
          newValue: sourceField['@label'],
          changeType: 'modified',
        })
      }
    }
  }

  return changes
}

/**
 * Compare process properties
 */
function compareProcessProperties(
  source: OverrideableComponent[],
  target: OverrideableComponent[]
): ExtensionComparison[] {
  const comparisons: ExtensionComparison[] = []

  const sourceMap = new Map<string, OverrideableComponent>()
  const targetMap = new Map<string, OverrideableComponent>()

  source.forEach((comp) => {
    if (comp['@componentId']) {
      sourceMap.set(comp['@componentId'], comp)
    }
  })

  target.forEach((comp) => {
    if (comp['@componentId']) {
      targetMap.set(comp['@componentId'], comp)
    }
  })

  const allIds = new Set([...sourceMap.keys(), ...targetMap.keys()])

  for (const id of allIds) {
    const sourceComp = sourceMap.get(id)
    const targetComp = targetMap.get(id)

    if (sourceComp && !targetComp) {
      comparisons.push({
        status: 'added',
        objectDefinitionId: id,
        name: `Process Property Component ${id.substring(0, 8)}...`,
        connectorType: 'Property',
        overrideType: 'Property',
        sourceData: sourceComp,
        changes: [],
      })
    } else if (!sourceComp && targetComp) {
      comparisons.push({
        status: 'removed',
        objectDefinitionId: id,
        name: `Process Property Component ${id.substring(0, 8)}...`,
        connectorType: 'Property',
        overrideType: 'Property',
        targetData: targetComp,
        changes: [],
      })
    } else if (sourceComp && targetComp) {
      const changes = comparePropertyValues(sourceComp, targetComp)

      comparisons.push({
        status: changes.length > 0 ? 'modified' : 'unchanged',
        objectDefinitionId: id,
        name: `Process Property Component ${id.substring(0, 8)}...`,
        connectorType: 'Property',
        overrideType: 'Property',
        sourceData: sourceComp,
        targetData: targetComp,
        changes,
      })
    }
  }

  return comparisons
}

/**
 * Compare property values
 */
function comparePropertyValues(
  source: OverrideableComponent,
  target: OverrideableComponent
): ExtensionChange[] {
  const changes: ExtensionChange[] = []

  const sourceProps = source.OverrideableDefinedProcessPropertyValue || []
  const targetProps = target.OverrideableDefinedProcessPropertyValue || []

  const sourcePropMap = new Map<string, OverrideableProperty>()
  const targetPropMap = new Map<string, OverrideableProperty>()

  sourceProps.forEach(p => {
    if (p['@key']) sourcePropMap.set(p['@key'], p)
  })

  targetProps.forEach(p => {
    if (p['@key']) targetPropMap.set(p['@key'], p)
  })

  const allKeys = new Set([...sourcePropMap.keys(), ...targetPropMap.keys()])

  for (const key of allKeys) {
    const sourceProp = sourcePropMap.get(key)
    const targetProp = targetPropMap.get(key)

    if (sourceProp && !targetProp) {
      changes.push({
        field: `Property: ${sourceProp['@name'] || key}`,
        oldValue: null,
        newValue: `overrideable=${sourceProp['@overrideable']}`,
        changeType: 'added',
      })
    } else if (!sourceProp && targetProp) {
      changes.push({
        field: `Property: ${targetProp['@name'] || key}`,
        oldValue: `overrideable=${targetProp['@overrideable']}`,
        newValue: null,
        changeType: 'removed',
      })
    } else if (sourceProp && targetProp) {
      if (sourceProp['@overrideable'] !== targetProp['@overrideable']) {
        changes.push({
          field: `Property: ${sourceProp['@name'] || key}`,
          oldValue: `overrideable=${targetProp['@overrideable']}`,
          newValue: `overrideable=${sourceProp['@overrideable']}`,
          changeType: 'modified',
        })
      }
    }
  }

  return changes
}

/**
 * Compare extensions between source and target (legacy function)
 * @param source Source extensions
 * @param target Target extensions
 * @returns Array of extension comparisons
 */
export const compareExtensions = (
  source: ComponentExtensions | null,
  target: ComponentExtensions | null
): ExtensionComparison[] => {
  console.log('')
  console.log('[ComponentExtensions] ═══════════════════════════════════════════')
  console.log('[ComponentExtensions] Starting Extension Comparison')
  console.log('[ComponentExtensions] ═══════════════════════════════════════════')

  const sourceObjDefs = source?.objectDefinitions || []
  const targetObjDefs = target?.objectDefinitions || []

  console.log(`[ComponentExtensions] Source has ${sourceObjDefs.length} object definition(s)`)
  if (sourceObjDefs.length > 0) {
    console.log(`[ComponentExtensions] Source IDs: ${sourceObjDefs.map(od => od['@id']).join(', ')}`)
  }

  console.log(`[ComponentExtensions] Target has ${targetObjDefs.length} object definition(s)`)
  if (targetObjDefs.length > 0) {
    console.log(`[ComponentExtensions] Target IDs: ${targetObjDefs.map(od => od['@id']).join(', ')}`)
  }

  // Create maps keyed by @id
  const sourceMap = new Map<string, ExtensionObjectDefinition>()
  const targetMap = new Map<string, ExtensionObjectDefinition>()

  sourceObjDefs.forEach((objDef) => {
    if (objDef['@id']) {
      sourceMap.set(objDef['@id'], objDef)
    }
  })

  targetObjDefs.forEach((objDef) => {
    if (objDef['@id']) {
      targetMap.set(objDef['@id'], objDef)
    }
  })

  // Get all unique IDs
  const allIds = new Set([...sourceMap.keys(), ...targetMap.keys()])
  console.log(`[ComponentExtensions] Total unique IDs: ${allIds.size}`)

  const comparisons: ExtensionComparison[] = []

  for (const id of allIds) {
    const sourceObjDef = sourceMap.get(id)
    const targetObjDef = targetMap.get(id)

    const name =
      sourceObjDef?.['@name'] || targetObjDef?.['@name'] || 'Unknown'
    const connectorType =
      sourceObjDef?.['@connectorType'] ||
      targetObjDef?.['@connectorType'] ||
      'Unknown'

    if (sourceObjDef && !targetObjDef) {
      // Added in source
      console.log(`[ComponentExtensions] ${id} is ADDED`)
      comparisons.push({
        status: 'added',
        objectDefinitionId: id,
        name,
        connectorType,
        overrideType: 'Extension',
        sourceData: sourceObjDef,
        changes: [],
      })
    } else if (!sourceObjDef && targetObjDef) {
      // Removed from source (exists only in target)
      console.log(`[ComponentExtensions] ${id} is REMOVED`)
      comparisons.push({
        status: 'removed',
        objectDefinitionId: id,
        name,
        connectorType,
        overrideType: 'Extension',
        targetData: targetObjDef,
        changes: [],
      })
    } else if (sourceObjDef && targetObjDef) {
      // Exists in both - check if modified
      const changes = findChanges(sourceObjDef, targetObjDef)

      if (changes.length > 0) {
        console.log(`[ComponentExtensions] ${id} is MODIFIED (${changes.length} changes)`)
        comparisons.push({
          status: 'modified',
          objectDefinitionId: id,
          name,
          connectorType,
          overrideType: 'Extension',
          sourceData: sourceObjDef,
          targetData: targetObjDef,
          changes,
        })
      } else {
        console.log(`[ComponentExtensions] ${id} is UNCHANGED`)
        comparisons.push({
          status: 'unchanged',
          objectDefinitionId: id,
          name,
          connectorType,
          overrideType: 'Extension',
          sourceData: sourceObjDef,
          targetData: targetObjDef,
          changes: [],
        })
      }
    }
  }

  console.log('')
  console.log('[ComponentExtensions] ═══════════════════════════════════════════')
  console.log('[ComponentExtensions] Comparison Complete')
  console.log('[ComponentExtensions] ═══════════════════════════════════════════')
  console.log(`[ComponentExtensions] Total comparisons:  ${comparisons.length}`)
  console.log(`[ComponentExtensions]   • Added:          ${comparisons.filter(c => c.status === 'added').length}`)
  console.log(`[ComponentExtensions]   • Modified:       ${comparisons.filter(c => c.status === 'modified').length}`)
  console.log(`[ComponentExtensions]   • Removed:        ${comparisons.filter(c => c.status === 'removed').length}`)
  console.log(`[ComponentExtensions]   • Unchanged:      ${comparisons.filter(c => c.status === 'unchanged').length}`)
  console.log('[ComponentExtensions] ═══════════════════════════════════════════')
  console.log('')

  return comparisons
}

/**
 * Find changes between source and target object definitions
 */
function findChanges(
  source: ExtensionObjectDefinition,
  target: ExtensionObjectDefinition
): ExtensionChange[] {
  const changes: ExtensionChange[] = []

  // Compare attributes
  const attributes = [
    '@connectionId',
    '@connectorType',
    '@name',
    '@objectType',
    '@userDefined',
  ] as const

  for (const attr of attributes) {
    const sourceValue = source[attr]
    const targetValue = target[attr]

    if (sourceValue !== targetValue) {
      changes.push({
        field: attr.substring(1), // Remove @ prefix
        oldValue: targetValue,
        newValue: sourceValue,
        changeType: 'modified',
      })
    }
  }

  // Compare profiles
  const sourceProfiles = Array.isArray(source.profiles)
    ? source.profiles
    : source.profiles
    ? [source.profiles]
    : []
  const targetProfiles = Array.isArray(target.profiles)
    ? target.profiles
    : target.profiles
    ? [target.profiles]
    : []

  // Create maps for profile comparison (keyed by @id)
  const sourceProfileMap = new Map()
  const targetProfileMap = new Map()

  sourceProfiles.forEach((profile) => {
    if (profile['@id']) {
      sourceProfileMap.set(profile['@id'], profile)
    }
  })

  targetProfiles.forEach((profile) => {
    if (profile['@id']) {
      targetProfileMap.set(profile['@id'], profile)
    }
  })

  // Check for added profiles
  for (const [id, profile] of sourceProfileMap) {
    if (!targetProfileMap.has(id)) {
      changes.push({
        field: `Profile: ${profile['@name'] || id}`,
        oldValue: null,
        newValue: 'Added',
        changeType: 'added',
      })
    }
  }

  // Check for removed profiles
  for (const [id, profile] of targetProfileMap) {
    if (!sourceProfileMap.has(id)) {
      changes.push({
        field: `Profile: ${profile['@name'] || id}`,
        oldValue: 'Removed',
        newValue: null,
        changeType: 'removed',
      })
    }
  }

  // Check for modified profiles
  for (const [id, sourceProfile] of sourceProfileMap) {
    const targetProfile = targetProfileMap.get(id)
    if (targetProfile) {
      // Compare profile attributes
      const profileAttrs = [
        '@name',
        '@operationId',
        '@operationProfilePath',
        '@operationProfileRole',
        '@operationType',
        '@type',
      ] as const

      for (const attr of profileAttrs) {
        const sourceVal = sourceProfile[attr]
        const targetVal = targetProfile[attr]

        if (sourceVal !== targetVal) {
          changes.push({
            field: `Profile "${sourceProfile['@name'] || id}" ${attr.substring(1)}`,
            oldValue: targetVal,
            newValue: sourceVal,
            changeType: 'modified',
          })
        }
      }
    }
  }

  return changes
}

export const ComponentExtensionsService = {
  getComponentExtensions,
  getComponentOverrides,
  compareExtensions,
  compareOverrides,
}
