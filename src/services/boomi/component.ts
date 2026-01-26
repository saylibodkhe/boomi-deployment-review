import { boomiClient } from './client'
import { XMLParser } from 'fast-xml-parser'

// Shape information extracted from Component XML
export interface ComponentShape {
  shapeId: string // The shape number (e.g., "1", "2", "3")
  shapeName: string // The @name attribute (e.g., "Start", "End", "Connector")
}

// Cache for component shapes to avoid repeated API calls
const componentShapeCache = new Map<string, Map<string, string>>()

/**
 * Get component details including shape information
 * @param componentId The component ID
 * @param version The component version
 * @returns Map of shape IDs to shape names
 */
export const ComponentService = {
  /**
   * Fetch component XML and extract shape names
   */
  getShapeNames: async (
    componentId: string,
    version: number
  ): Promise<Map<string, string>> => {
    const cacheKey = `${componentId}~${version}`

    // Check cache first
    if (componentShapeCache.has(cacheKey)) {
      console.log(
        `[ComponentService] Shape names found in cache for ${cacheKey}`
      )
      return componentShapeCache.get(cacheKey)!
    }

    try {
      console.log(
        `[ComponentService] Fetching component XML for ${componentId}~${version}`
      )

      // Make API call to get component XML
      // The client will automatically set Accept header to application/json,
      // but the Boomi API returns XML for Component endpoints
      const response = await boomiClient.get(`/Component/${cacheKey}`, {
        headers: {
          Accept: 'application/xml',
        },
        responseType: 'text', // Get raw XML text
      })

      console.log(`[ComponentService] Component XML fetched successfully`)
      console.log(`[ComponentService] XML response length: ${response.data.length} characters`)

      // Log a preview of the XML to understand structure
      const xmlPreview = response.data.substring(0, 500)
      console.log(`[ComponentService] XML preview (first 500 chars):`, xmlPreview)

      // Parse XML to extract shape information
      const shapeMap = parseShapeNames(response.data)
      console.log(
        `[ComponentService] Extracted ${shapeMap.size} shapes from component XML`
      )

      if (shapeMap.size > 0) {
        console.log(`[ComponentService] Shape IDs found:`, Array.from(shapeMap.keys()))
        console.log(`[ComponentService] Shape names:`, Array.from(shapeMap.values()))
      }

      // Cache the result
      componentShapeCache.set(cacheKey, shapeMap)

      return shapeMap
    } catch (error) {
      console.error(
        `[ComponentService] Failed to fetch component ${cacheKey}:`,
        error
      )
      // Return empty map on error so processing can continue
      return new Map<string, string>()
    }
  },

  /**
   * Get a single shape name by ID
   */
  getShapeName: async (
    componentId: string,
    version: number,
    shapeId: string
  ): Promise<string | null> => {
    const shapeMap = await ComponentService.getShapeNames(componentId, version)
    return shapeMap.get(shapeId) || null
  },

  /**
   * Clear the shape cache (useful for testing or memory management)
   */
  clearCache: () => {
    componentShapeCache.clear()
    console.log('[ComponentService] Shape cache cleared')
  },
}

/**
 * Parse XML component data and extract shape names
 * Looks for <bns:shape id="X" name="ShapeName"> elements
 */
function parseShapeNames(xmlData: string): Map<string, string> {
  const shapeMap = new Map<string, string>()

  try {
    // Configure XML parser
    const parser = new XMLParser({
      ignoreAttributes: false, // Keep attributes like @name and @id
      attributeNamePrefix: '@', // Prefix for attributes
      parseAttributeValue: false, // Keep attribute values as strings
    })

    const parsed = parser.parse(xmlData)
    console.log('[ComponentService] XML parsed successfully')

    // Navigate through the parsed structure to find shapes
    // The structure varies, but shapes are typically in a shapes array or similar
    // We need to search recursively for any element with shape information
    extractShapesRecursive(parsed, shapeMap)

    console.log(
      `[ComponentService] Found ${shapeMap.size} shapes:`,
      Array.from(shapeMap.entries())
    )
  } catch (error) {
    console.error('[ComponentService] Error parsing XML:', error)
  }

  return shapeMap
}

/**
 * Recursively search for shape elements in parsed XML
 */
function extractShapesRecursive(
  obj: any,
  shapeMap: Map<string, string>,
  depth: number = 0,
  parentKey: string = 'root'
): void {
  if (!obj || typeof obj !== 'object') {
    return
  }

  const indent = '  '.repeat(depth)

  // Check if this object is a shape element
  // Looking for shape elements with @name attribute that matches pattern 'shapeXX'
  if (obj['@name']) {
    const nameAttr = String(obj['@name'])

    // Check if this is a shape element (name starts with 'shape' followed by number/text)
    if (nameAttr.startsWith('shape') && parentKey.toLowerCase().includes('shape')) {
      const shapeId = nameAttr // e.g., "shape30"

      // Use @userlabel as the primary name, fall back to @shapetype
      let shapeName = ''
      if (obj['@userlabel'] && String(obj['@userlabel']).trim() !== '') {
        shapeName = String(obj['@userlabel'])
      } else if (obj['@shapetype']) {
        shapeName = String(obj['@shapetype'])
      } else {
        shapeName = shapeId // Use the shape ID itself as last resort
      }

      // Log what we found with full context
      console.log(
        `${indent}[ComponentService] Found shape element at ${parentKey}:`
      )
      console.log(`${indent}  Shape ID (@name): "${shapeId}"`)
      console.log(`${indent}  User Label (@userlabel): "${obj['@userlabel'] || '(empty)'}"`)
      console.log(`${indent}  Shape Type (@shapetype): "${obj['@shapetype'] || '(empty)'}"`)
      console.log(`${indent}  Final Shape Name: "${shapeName}"`)
      console.log(`${indent}  Parent key: "${parentKey}"`)

      shapeMap.set(shapeId, shapeName)
      console.log(
        `${indent}  ✓ ADDED to shape map: ${shapeId} -> ${shapeName}`
      )
    }
  }

  // Traverse all properties
  for (const key in obj) {
    const fullKey = `${parentKey}.${key}`

    // Check if this key contains 'shape' and process accordingly
    if (key.toLowerCase().includes('shape')) {
      console.log(
        `${indent}[ComponentService] Found shape-related key: "${key}" at depth ${depth}`
      )

      if (Array.isArray(obj[key])) {
        console.log(`${indent}  Shape array with ${obj[key].length} elements`)
        // Process array of shapes
        obj[key].forEach((shape: any, index: number) => {
          console.log(`${indent}  Processing shape array item ${index}:`)
          if (shape['@name'] && String(shape['@name']).startsWith('shape')) {
            const shapeId = String(shape['@name']) // e.g., "shape30"

            // Use @userlabel as the primary name, fall back to @shapetype
            let shapeName = ''
            if (shape['@userlabel'] && String(shape['@userlabel']).trim() !== '') {
              shapeName = String(shape['@userlabel'])
            } else if (shape['@shapetype']) {
              shapeName = String(shape['@shapetype'])
            } else {
              shapeName = shapeId
            }

            console.log(`${indent}    Shape ID (@name): "${shapeId}"`)
            console.log(`${indent}    User Label (@userlabel): "${shape['@userlabel'] || '(empty)'}"`)
            console.log(`${indent}    Shape Type (@shapetype): "${shape['@shapetype'] || '(empty)'}"`)
            console.log(`${indent}    Final Shape Name: "${shapeName}"`)

            shapeMap.set(shapeId, shapeName)
            console.log(
              `${indent}    ✓ ADDED: ${shapeId} -> ${shapeName}`
            )
          }
          // Recurse into each shape object
          extractShapesRecursive(shape, shapeMap, depth + 1, `${fullKey}[${index}]`)
        })
      } else {
        // Single shape object
        extractShapesRecursive(obj[key], shapeMap, depth + 1, fullKey)
      }
    } else {
      // Recurse into other nested objects (but limit depth to avoid too much logging)
      if (depth < 10) {
        extractShapesRecursive(obj[key], shapeMap, depth + 1, fullKey)
      }
    }
  }
}
