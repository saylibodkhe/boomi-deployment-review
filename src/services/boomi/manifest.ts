import { boomiClient } from './client'
import { PackagedComponentManifest } from '@/types/boomi'

export const ManifestService = {
  /**
   * Get the component manifest for a packaged component
   * This returns all component IDs that are part of the package
   */
  get: async (packageId: string): Promise<PackagedComponentManifest> => {
    try {
      const response = await boomiClient.get<PackagedComponentManifest>(
        `/PackagedComponent/${packageId}/ComponentManifest`
      )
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
