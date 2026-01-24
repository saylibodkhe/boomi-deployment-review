import { boomiClient } from './client'
import { DiffRequest, DiffResult } from '@/types/diff'

export const DiffService = {
  /**
   * Request a component diff between a packaged component and an environment
   */
  request: async (data: DiffRequest): Promise<DiffResult> => {
    try {
      console.log('[DiffService] Making ComponentDiffRequest (environment comparison)')
      console.log('[DiffService] Request URL:', '/ComponentDiffRequest')
      console.log('[DiffService] Request method:', 'POST')
      console.log('[DiffService] Request data:', JSON.stringify(data, null, 2))
      console.log('[DiffService] Data details:', {
        packagedComponentId: data.packagedComponentId,
        environmentId: data.environmentId,
        componentIdsCount: data.componentIds?.length,
        componentIds: data.componentIds,
      })

      const response = await boomiClient.post<any>(
        '/ComponentDiffRequest',
        data
      )

      console.log('[DiffService] Response received:', {
        status: response.status,
        statusText: response.statusText,
        hasData: !!response.data,
      })
      console.log('[DiffService] Response data:', JSON.stringify(response.data, null, 2))

      // The actual Boomi API response structure may vary
      // This is a best-effort transformation to our DiffResult type
      return transformDiffResponse(response.data, data)
    } catch (error) {
      console.error('[DiffService] !!! ERROR !!!')
      console.error('[DiffService] Failed to request component diff')
      console.error('[DiffService] Request data that caused error:', JSON.stringify(data, null, 2))
      console.error('[DiffService] Error:', error)
      if (error instanceof Error) {
        console.error('[DiffService] Error message:', error.message)
        console.error('[DiffService] Error stack:', error.stack)
      }
      // Log axios error details if available
      if ((error as any).response) {
        console.error('[DiffService] Response status:', (error as any).response.status)
        console.error('[DiffService] Response data:', (error as any).response.data)
        console.error('[DiffService] Response headers:', (error as any).response.headers)
      }
      if ((error as any).request) {
        console.error('[DiffService] Request that failed:', (error as any).request)
      }
      throw error
    }
  },
}

/**
 * Transform the Boomi API diff response into our DiffResult format
 */
function transformDiffResponse(apiResponse: any, request: DiffRequest): DiffResult {
  // This function will need to be adjusted based on actual Boomi API response structure
  // For now, we'll create a structure that matches our expected format

  const components = apiResponse.components || apiResponse.result || []

  // Calculate summary statistics
  const summary = {
    total: components.length,
    added: components.filter((c: any) => c.status === 'added').length,
    modified: components.filter((c: any) => c.status === 'modified').length,
    removed: components.filter((c: any) => c.status === 'removed').length,
    unchanged: components.filter((c: any) => c.status === 'unchanged').length,
  }

  return {
    packageId: request.packagedComponentId,
    environmentId: request.environmentId,
    packageName: apiResponse.packageName,
    environmentName: apiResponse.environmentName,
    components: components.map(transformComponent),
    summary,
    timestamp: new Date().toISOString(),
  }
}

/**
 * Transform a single component diff from Boomi API format to our format
 */
function transformComponent(apiComponent: any): any {
  return {
    id: apiComponent.id || apiComponent.componentId,
    name: apiComponent.name || apiComponent.componentName || 'Unknown',
    type: apiComponent.type || apiComponent.componentType || 'Unknown',
    status: determineStatus(apiComponent),
    changes: extractChanges(apiComponent),
    metadata: apiComponent.metadata || {},
  }
}

/**
 * Determine the diff status of a component
 */
function determineStatus(component: any): 'added' | 'modified' | 'removed' | 'unchanged' {
  if (component.status) {
    return component.status
  }

  // Fallback logic if status is not provided
  if (component.inPackage && !component.inEnvironment) return 'added'
  if (!component.inPackage && component.inEnvironment) return 'removed'
  if (component.hasChanges || component.differences?.length > 0) return 'modified'
  return 'unchanged'
}

/**
 * Extract property-level changes from a component
 */
function extractChanges(component: any): any[] {
  if (component.changes) {
    return component.changes
  }

  if (component.differences) {
    return component.differences.map((diff: any) => ({
      property: diff.property || diff.field || diff.name,
      oldValue: diff.oldValue || diff.environmentValue,
      newValue: diff.newValue || diff.packageValue,
      changeType: diff.changeType || 'modified',
    }))
  }

  return []
}
