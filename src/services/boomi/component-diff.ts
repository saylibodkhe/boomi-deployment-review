import { boomiClient } from './client'
import {
  ComponentDiffRequestPayload,
  ComponentDiffResponse,
} from '@/types/boomi'

export const ComponentDiffService = {
  /**
   * Request a diff between two versions of the same component
   */
  request: async (
    payload: ComponentDiffRequestPayload
  ): Promise<ComponentDiffResponse> => {
    try {
      console.log('[ComponentDiffService] Making ComponentDiffRequest')
      console.log('[ComponentDiffService] Request URL:', '/ComponentDiffRequest')
      console.log('[ComponentDiffService] Request method:', 'POST')
      console.log('[ComponentDiffService] Request payload:', JSON.stringify(payload, null, 2))
      console.log('[ComponentDiffService] Payload details:', {
        componentId: payload.componentId,
        sourceVersion: payload.sourceVersion,
        targetVersion: payload.targetVersion,
        componentIdType: typeof payload.componentId,
        sourceVersionType: typeof payload.sourceVersion,
        targetVersionType: typeof payload.targetVersion,
      })

      const response = await boomiClient.post<ComponentDiffResponse>(
        '/ComponentDiffRequest',
        payload
      )

      console.log('[ComponentDiffService] Response received:', {
        status: response.status,
        statusText: response.statusText,
        hasData: !!response.data,
      })
      console.log('[ComponentDiffService] Response data:', JSON.stringify(response.data, null, 2))

      return response.data
    } catch (error) {
      console.error('[ComponentDiffService] !!! ERROR !!!')
      console.error('[ComponentDiffService] Failed to request component diff for:', payload.componentId)
      console.error('[ComponentDiffService] Payload that caused error:', JSON.stringify(payload, null, 2))
      console.error('[ComponentDiffService] Error:', error)
      if (error instanceof Error) {
        console.error('[ComponentDiffService] Error message:', error.message)
        console.error('[ComponentDiffService] Error stack:', error.stack)
      }
      // Log axios error details if available
      if ((error as any).response) {
        console.error('[ComponentDiffService] Response status:', (error as any).response.status)
        console.error('[ComponentDiffService] Response data:', (error as any).response.data)
        console.error('[ComponentDiffService] Response headers:', (error as any).response.headers)
      }
      if ((error as any).request) {
        console.error('[ComponentDiffService] Request that failed:', (error as any).request)
      }
      throw error
    }
  },
}