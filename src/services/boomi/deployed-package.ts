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

  /**
   * Query all deployed packages for a specific environment
   * This returns all components that are currently deployed to an environment
   *
   * @param environmentId - The environment ID
   * @returns Array of DeployedPackage objects
   * @throws Error if API call fails
   */
  queryByEnvironmentId: async (environmentId: string): Promise<DeployedPackage[]> => {
    try {
      const allDeployedPackages: DeployedPackage[] = []
      let queryToken: string | undefined = undefined
      let pageCount = 0
      const MAX_PAGES = 100 // Safety limit to prevent infinite loops

      do {
        pageCount++

        if (pageCount > MAX_PAGES) {
          console.warn(
            'Reached maximum page limit for deployed packages query'
          )
          break
        }

        let response: any

        if (queryToken) {
          // For pagination: use queryMore endpoint with plain text body
          console.log('Fetching next page with queryMore...')
          response = await boomiClient.post<ApiResponse<DeployedPackage>>(
            '/DeployedPackage/queryMore',
            queryToken,
            {
              headers: {
                'Content-Type': 'text/plain',
              },
            }
          )
        } else {
          // For initial request: use query endpoint with JSON body
          const requestBody = {
            QueryFilter: {
              expression: {
                operator: 'EQUALS',
                property: 'environmentId',
                argument: [environmentId],
              },
            },
          }
          console.log(
            'DeployedPackage query by environmentId:',
            JSON.stringify(requestBody, null, 2)
          )
          response = await boomiClient.post<ApiResponse<DeployedPackage>>(
            '/DeployedPackage/query',
            requestBody
          )
        }

        const result = response.data.result || []
        allDeployedPackages.push(...result)

        // Check if there are more pages
        queryToken = response.data.queryToken

        console.log(
          `Fetched page ${pageCount}: ${result.length} deployed components (total: ${allDeployedPackages.length})`
        )
      } while (queryToken) // Continue if queryToken exists

      console.log(
        `Query complete: ${allDeployedPackages.length} total components deployed in environment ${environmentId}`
      )
      return allDeployedPackages
    } catch (error) {
      console.error(
        `Failed to query deployed packages for environment ${environmentId}:`,
        error
      )
      throw error
    }
  },
}
