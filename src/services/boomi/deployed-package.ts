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
   * Query deployed packages for a specific component in a specific environment
   * This returns the deployment information for a single component in an environment
   *
   * @param componentId - The component ID
   * @param environmentId - The environment ID
   * @returns Array of DeployedPackage objects (usually 0 or 1 result)
   * @throws Error if API call fails
   */
  queryByComponentAndEnvironment: async (
    componentId: string,
    environmentId: string
  ): Promise<DeployedPackage[]> => {
    try {
      console.log('[DeployedPackageService] Querying by component and environment')
      console.log('  componentId:', componentId)
      console.log('  environmentId:', environmentId)

      const requestBody = {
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

      console.log('[DeployedPackageService] Request body:', JSON.stringify(requestBody, null, 2))

      const response = await boomiClient.post<ApiResponse<DeployedPackage>>(
        '/DeployedPackage/query',
        requestBody
      )

      const results = response.data.result || []

      console.log(`[DeployedPackageService] Query returned ${results.length} result(s)`)
      if (results.length > 0) {
        const firstResult = results[0]
        if (firstResult) {
          console.log('  Result:', {
            componentId: firstResult.componentId,
            componentVersion: firstResult.componentVersion,
            packageId: firstResult.packageId,
            environmentId: firstResult.environmentId,
          })
        }
      }

      return results
    } catch (error) {
      console.error('[DeployedPackageService] !!! ERROR !!!')
      console.error(
        `[DeployedPackageService] Failed to query deployed package for component ${componentId} in environment ${environmentId}:`,
        error
      )
      if (error instanceof Error) {
        console.error('[DeployedPackageService] Error message:', error.message)
        console.error('[DeployedPackageService] Error stack:', error.stack)
      }
      if ((error as any).response) {
        console.error('[DeployedPackageService] Response status:', (error as any).response.status)
        console.error('[DeployedPackageService] Response data:', (error as any).response.data)
      }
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
      console.log('[DeployedPackageService] Starting query for environmentId:', environmentId)
      console.log('[DeployedPackageService] Environment ID type:', typeof environmentId)

      const allDeployedPackages: DeployedPackage[] = []
      let queryToken: string | undefined = undefined
      let pageCount = 0
      const MAX_PAGES = 100 // Safety limit to prevent infinite loops

      do {
        pageCount++

        if (pageCount > MAX_PAGES) {
          console.warn(
            '[DeployedPackageService] Reached maximum page limit for deployed packages query'
          )
          break
        }

        let response: any

        if (queryToken) {
          // For pagination: use queryMore endpoint with plain text body
          console.log('[DeployedPackageService] Fetching next page with queryMore...')
          console.log('[DeployedPackageService] Request URL:', '/DeployedPackage/queryMore')
          console.log('[DeployedPackageService] Request method:', 'POST')
          console.log('[DeployedPackageService] Request body (queryToken):', queryToken)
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
          console.log('[DeployedPackageService] Making initial query request')
          console.log('[DeployedPackageService] Request URL:', '/DeployedPackage/query')
          console.log('[DeployedPackageService] Request method:', 'POST')
          console.log('[DeployedPackageService] Request body:', JSON.stringify(requestBody, null, 2))
          response = await boomiClient.post<ApiResponse<DeployedPackage>>(
            '/DeployedPackage/query',
            requestBody
          )
        }

        const result = response.data.result || []
        allDeployedPackages.push(...result)

        // Log each deployed package in this page
        console.log(`[DeployedPackageService] Page ${pageCount} contains ${result.length} deployed components:`)
        result.forEach((deployed: DeployedPackage, index: number) => {
          console.log(`  [${index}] componentId: ${deployed.componentId}, componentVersion: ${deployed.componentVersion}, packageId: ${deployed.packageId}`)
        })

        // Check if there are more pages
        queryToken = response.data.queryToken

        console.log(
          `[DeployedPackageService] Fetched page ${pageCount}: ${result.length} deployed components (total: ${allDeployedPackages.length})`
        )
        if (queryToken) {
          console.log('[DeployedPackageService] More pages available, continuing...')
        }
      } while (queryToken) // Continue if queryToken exists

      console.log(
        `[DeployedPackageService] Query complete: ${allDeployedPackages.length} total components deployed in environment ${environmentId}`
      )

      // Log summary of all deployed packages
      console.log('[DeployedPackageService] Summary of all deployed components:')
      allDeployedPackages.forEach((deployed, index) => {
        console.log(`  [${index}] componentId: ${deployed.componentId}, version: ${deployed.componentVersion}`)
      })

      return allDeployedPackages
    } catch (error) {
      console.error('[DeployedPackageService] !!! ERROR !!!')
      console.error(
        `[DeployedPackageService] Failed to query deployed packages for environment ${environmentId}:`,
        error
      )
      if (error instanceof Error) {
        console.error('[DeployedPackageService] Error message:', error.message)
        console.error('[DeployedPackageService] Error stack:', error.stack)
      }
      // Log axios error details if available
      if ((error as any).response) {
        console.error('[DeployedPackageService] Response status:', (error as any).response.status)
        console.error('[DeployedPackageService] Response data:', (error as any).response.data)
        console.error('[DeployedPackageService] Response headers:', (error as any).response.headers)
      }
      throw error
    }
  },
}
