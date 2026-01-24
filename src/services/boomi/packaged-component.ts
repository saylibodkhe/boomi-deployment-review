import { boomiClient } from './client'
import { PackagedComponent, ApiResponse } from '@/types/boomi'
import { QueryResult } from '@/types/component-metadata'

export const PackagedComponentService = {
  /**
   * List all packaged components
   */
  list: async (): Promise<PackagedComponent[]> => {
    try {
      const response = await boomiClient.get<ApiResponse<PackagedComponent>>(
        '/PackagedComponent'
      )

      // Handle both array response and ApiResponse wrapper
      if (Array.isArray(response.data)) {
        return response.data
      }

      return response.data.result || []
    } catch (error) {
      console.error('Failed to fetch packaged components:', error)
      throw error
    }
  },

  /**
   * Get a specific packaged component by ID
   */
  getById: async (id: string): Promise<PackagedComponent> => {
    try {
      const response = await boomiClient.get<PackagedComponent>(
        `/PackagedComponent/${id}`
      )
      return response.data
    } catch (error) {
      console.error(`Failed to fetch packaged component ${id}:`, error)
      throw error
    }
  },

  /**
   * Query all packaged components with pagination support
   * Uses IS_NOT_NULL filter to get all components that have a componentId
   */
  queryAll: async (): Promise<PackagedComponent[]> => {
    try {
      const allComponents: PackagedComponent[] = []
      let queryToken: string | undefined = undefined
      let pageCount = 0
      const MAX_PAGES = 100 // Safety limit to prevent infinite loops

      do {
        pageCount++

        if (pageCount > MAX_PAGES) {
          console.warn(
            'Reached maximum page limit for packaged components query'
          )
          break
        }

        let response: any

        if (queryToken) {
          // For pagination: use queryMore endpoint with plain text body
          console.log('Fetching next page with queryMore...')
          response = await boomiClient.post<QueryResult<PackagedComponent>>(
            '/PackagedComponent/queryMore',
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
                operator: 'IS_NOT_NULL',
                property: 'componentId',
              },
            },
          }
          console.log(
            'PackagedComponent initial query:',
            JSON.stringify(requestBody, null, 2)
          )
          response = await boomiClient.post<QueryResult<PackagedComponent>>(
            '/PackagedComponent/query',
            requestBody
          )
        }

        const result = response.data.result || []
        allComponents.push(...result)

        // Check if there are more pages
        queryToken = response.data.queryToken

        console.log(
          `Fetched page ${pageCount}: ${result.length} components (total: ${allComponents.length})`
        )
      } while (queryToken) // Continue if queryToken exists

      console.log(
        `Query complete: ${allComponents.length} total packaged components fetched`
      )
      return allComponents
    } catch (error) {
      console.error('Failed to query packaged components:', error)
      throw error
    }
  },

  /**
   * Query all components within a specific package by packageId
   * This returns all components that are part of a specific package version
   */
  queryByPackageId: async (packageId: string): Promise<PackagedComponent[]> => {
    try {
      const allComponents: PackagedComponent[] = []
      let queryToken: string | undefined = undefined
      let pageCount = 0
      const MAX_PAGES = 100 // Safety limit to prevent infinite loops

      do {
        pageCount++

        if (pageCount > MAX_PAGES) {
          console.warn(
            'Reached maximum page limit for package components query'
          )
          break
        }

        let response: any

        if (queryToken) {
          // For pagination: use queryMore endpoint with plain text body
          console.log('Fetching next page with queryMore...')
          response = await boomiClient.post<QueryResult<PackagedComponent>>(
            '/PackagedComponent/queryMore',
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
                property: 'packageId',
                argument: [packageId],
              },
            },
          }
          console.log(
            'PackagedComponent query by packageId:',
            JSON.stringify(requestBody, null, 2)
          )
          response = await boomiClient.post<QueryResult<PackagedComponent>>(
            '/PackagedComponent/query',
            requestBody
          )
        }

        const result = response.data.result || []
        allComponents.push(...result)

        // Check if there are more pages
        queryToken = response.data.queryToken

        console.log(
          `Fetched page ${pageCount}: ${result.length} components in package (total: ${allComponents.length})`
        )
      } while (queryToken) // Continue if queryToken exists

      console.log(
        `Query complete: ${allComponents.length} total components in package ${packageId}`
      )
      return allComponents
    } catch (error) {
      console.error(
        `Failed to query components for package ${packageId}:`,
        error
      )
      throw error
    }
  },

  /**
   * Query packaged components created after a specific date (delta sync)
   * Uses GREATER_THAN filter on createdDate to get only new components
   */
  queryDelta: async (sinceDate: string): Promise<PackagedComponent[]> => {
    try {
      const allComponents: PackagedComponent[] = []
      let queryToken: string | undefined = undefined
      let pageCount = 0
      const MAX_PAGES = 100 // Safety limit to prevent infinite loops

      do {
        pageCount++

        if (pageCount > MAX_PAGES) {
          console.warn(
            'Reached maximum page limit for delta packaged components query'
          )
          break
        }

        let response: any

        if (queryToken) {
          // For pagination: use queryMore endpoint with plain text body
          console.log('Fetching next page of delta with queryMore...')
          response = await boomiClient.post<QueryResult<PackagedComponent>>(
            '/PackagedComponent/queryMore',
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
                operator: 'GREATER_THAN',
                property: 'createdDate',
                argument: [sinceDate],
              },
            },
          }
          console.log(
            'PackagedComponent delta query since',
            sinceDate,
            ':',
            JSON.stringify(requestBody, null, 2)
          )
          response = await boomiClient.post<QueryResult<PackagedComponent>>(
            '/PackagedComponent/query',
            requestBody
          )
        }

        const result = response.data.result || []
        allComponents.push(...result)

        // Check if there are more pages
        queryToken = response.data.queryToken

        console.log(
          `Fetched delta page ${pageCount}: ${result.length} new components (total: ${allComponents.length})`
        )
      } while (queryToken) // Continue if queryToken exists

      console.log(
        `Delta query complete: ${allComponents.length} new packaged components fetched since ${sinceDate}`
      )
      return allComponents
    } catch (error) {
      console.error(
        `Failed to query delta packaged components since ${sinceDate}:`,
        error
      )
      throw error
    }
  },
}
