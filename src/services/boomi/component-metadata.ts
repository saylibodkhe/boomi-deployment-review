import { boomiClient } from './client'
import { ComponentMetadata } from '@/types/component-metadata'

export const ComponentMetadataService = {
  /**
   * Get component metadata by componentId
   * This provides the human-readable name for a component
   */
  getById: async (componentId: string): Promise<ComponentMetadata> => {
    try {
      const response = await boomiClient.get<ComponentMetadata>(
        `/ComponentMetadata/${componentId}`
      )
      return response.data
    } catch (error) {
      console.error(
        `Failed to fetch component metadata for ${componentId}:`,
        error
      )
      throw error
    }
  },

  /**
   * Get multiple component metadata in parallel with concurrency limit
   * This prevents overwhelming the API with too many simultaneous requests
   */
  getBatch: async (
    componentIds: string[],
    onProgress?: (completed: number, total: number) => void,
    concurrencyLimit: number = 5
  ): Promise<Map<string, ComponentMetadata>> => {
    const results = new Map<string, ComponentMetadata>()
    const errors: string[] = []

    // Process in batches to control concurrency
    for (let i = 0; i < componentIds.length; i += concurrencyLimit) {
      const batch = componentIds.slice(i, i + concurrencyLimit)

      const batchResults = await Promise.allSettled(
        batch.map((id) => ComponentMetadataService.getById(id))
      )

      batchResults.forEach((result, index) => {
        const componentId = batch[index]
        if (!componentId) return

        if (result.status === 'fulfilled') {
          results.set(componentId, result.value)
        } else {
          errors.push(
            `Failed to fetch metadata for ${componentId}: ${result.reason}`
          )
          console.error(
            `Failed to fetch metadata for ${componentId}:`,
            result.reason
          )
        }
      })

      // Report progress
      if (onProgress) {
        onProgress(
          Math.min(i + batch.length, componentIds.length),
          componentIds.length
        )
      }
    }

    if (errors.length > 0) {
      console.warn(
        `Failed to fetch ${errors.length}/${componentIds.length} component metadata`
      )
    }

    return results
  },
}
