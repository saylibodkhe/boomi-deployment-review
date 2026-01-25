import { boomiClient } from './client'
import { PackagedComponentManifest } from '@/types/boomi'

export const ManifestService = {
  /**
   * Get the component manifest for a packaged component
   * This returns all component IDs and versions that are part of the package
   */
  get: async (packageId: string): Promise<PackagedComponentManifest> => {
    try {
      console.log('[ManifestService] Making GET request')
      console.log('[ManifestService] Request URL:', `/PackagedComponentManifest/${packageId}`)
      console.log('[ManifestService] Request method:', 'GET')
      console.log('[ManifestService] Package ID:', packageId)
      console.log('[ManifestService] Package ID type:', typeof packageId)

      const response = await boomiClient.get<PackagedComponentManifest>(
        `/PackagedComponentManifest/${packageId}`
      )

      console.log('[ManifestService] Response received:', {
        status: response.status,
        statusText: response.statusText,
        hasData: !!response.data,
        dataType: typeof response.data,
        hasComponentInfo: !!response.data?.componentInfo,
        componentInfoLength: response.data?.componentInfo?.length,
      })
      console.log('[ManifestService] Full response.data:', JSON.stringify(response.data, null, 2))

      // Log each component in the manifest
      if (response.data?.componentInfo && Array.isArray(response.data.componentInfo)) {
        console.log(`[ManifestService] Manifest contains ${response.data.componentInfo.length} components:`)
        response.data.componentInfo.forEach((comp, index) => {
          console.log(`  [${index}] id: ${comp.id}, version: ${comp.version}`)
        })
      }

      return response.data
    } catch (error) {
      console.error('[ManifestService] !!! ERROR !!!')
      console.error('[ManifestService] Failed to fetch manifest for package:', packageId)
      console.error('[ManifestService] Error:', error)
      if (error instanceof Error) {
        console.error('[ManifestService] Error message:', error.message)
        console.error('[ManifestService] Error stack:', error.stack)
      }
      // Log axios error details if available
      if ((error as any).response) {
        console.error('[ManifestService] Response status:', (error as any).response.status)
        console.error('[ManifestService] Response data:', (error as any).response.data)
        console.error('[ManifestService] Response headers:', (error as any).response.headers)
      }
      throw error
    }
  },
}
