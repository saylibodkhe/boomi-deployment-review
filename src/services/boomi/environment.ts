import { boomiClient } from './client'
import { Environment, ApiResponse } from '@/types/boomi'

export const EnvironmentService = {
  /**
   * List all environments using POST query
   *
   * Expected response structure:
   * {
   *   "@type": "QueryResult",
   *   "result": [
   *     {
   *       "@type": "Environment",
   *       "id": "04490020-7c27-4972-b58f-917dd5e241bd",
   *       "name": "Prod Cloud Environment",
   *       "classification": "PROD"
   *     }
   *   ]
   * }
   *
   * Note: 'id' is used for API calls, 'name' is displayed in UI
   */
  list: async (): Promise<Environment[]> => {
    try {
      const response = await boomiClient.post<ApiResponse<Environment>>(
        '/Environment/query',
        {
          QueryFilter: {
            expression: {
              operator: 'IS_NOT_NULL',
              property: 'name',
            },
          },
        }
      )

      // Handle both array response and ApiResponse wrapper
      if (Array.isArray(response.data)) {
        return response.data
      }

      return response.data.result || []
    } catch (error) {
      console.error('Failed to fetch environments:', error)
      throw error
    }
  },

  /**
   * Get a specific environment by ID
   */
  getById: async (id: string): Promise<Environment> => {
    try {
      const response = await boomiClient.get<Environment>(`/Environment/${id}`)
      return response.data
    } catch (error) {
      console.error(`Failed to fetch environment ${id}:`, error)
      throw error
    }
  },
}
