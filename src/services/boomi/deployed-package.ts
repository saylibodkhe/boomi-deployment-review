import { boomiClient } from './client'
import { DeployedPackage, ApiResponse } from '@/types/boomi'

export const DeployedPackageService = {
  /**
   * Get the packageId for a component deployed in a specific environment
   *
   * @param componentId - The component ID
   * @param environmentId - The environment ID
   * @returns The packageId if found, null if not deployed
   * @throws Error if API call fails
   */
  getPackageIdForEnvironment: async (
    componentId: string,
    environmentId: string
  ): Promise<string | null> => {
    try {
      const response = await boomiClient.post<ApiResponse<DeployedPackage>>(
        '/DeployedPackage/query',
        {
          QueryFilter: {
            expression: {
              operator: 'and',
              nestedExpression: [
                {
                  operator: 'EQUALS',
                  property: 'environmentId',
                  argument: [environmentId],
                },
                {
                  operator: 'EQUALS',
                  property: 'componentId',
                  argument: [componentId],
                },
              ],
            },
          },
        }
      )

      const results = response.data.result || []

      if (results.length === 0) {
        console.log(
          `No deployment found for componentId: ${componentId} in environmentId: ${environmentId}`
        )
        return null // Component not deployed to environment
      }

      if (results.length > 1) {
        console.warn('Multiple deployments found, using first result')
      }

      const firstResult = results[0]
      if (!firstResult) {
        return null
      }

      const packageId = firstResult.packageId
      console.log(
        `Found packageId: ${packageId} for componentId: ${componentId} in environmentId: ${environmentId}`
      )

      return packageId
    } catch (error) {
      console.error('Failed to fetch deployed package:', error)
      throw error
    }
  },
}
