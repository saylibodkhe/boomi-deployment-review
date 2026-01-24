import { boomiClient } from './client'
import { PackagedComponentManifest } from '@/types/boomi'

export const ManifestService = {
  /**
   * Get the component manifest for a packaged component
   * This returns all component IDs and versions that are part of the package
   */
  get: async (packageId: string): Promise<PackagedComponentManifest> => {
    try {
      console.log('[ManifestService] Fetching manifest for packageId:', packageId)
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
        data: response.data
      })
      console.log('[ManifestService] Full response.data:', JSON.stringify(response.data, null, 2))
      return response.data
    } catch (error) {
      console.error(
        `Failed to fetch manifest for package ${packageId}:`,
        error
      )
      throw error
    }
  },
}
