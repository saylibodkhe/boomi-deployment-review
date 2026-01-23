import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios'
import { useAuthStore } from '@/store/authStore'

// Rate limiting: track request timestamps (max 10 requests per second)
const requestTimestamps: number[] = []
const MAX_REQUESTS_PER_SECOND = 10
const RATE_LIMIT_WINDOW = 1000 // 1 second in milliseconds

// Helper function to implement rate limiting
const waitForRateLimit = async (): Promise<void> => {
  const now = Date.now()

  // Remove timestamps older than 1 second
  while (
    requestTimestamps.length > 0 &&
    requestTimestamps[0] !== undefined &&
    now - requestTimestamps[0] >= RATE_LIMIT_WINDOW
  ) {
    requestTimestamps.shift()
  }

  // If we've hit the rate limit, wait until we can make another request
  if (requestTimestamps.length >= MAX_REQUESTS_PER_SECOND) {
    const oldestTimestamp = requestTimestamps[0]
    if (oldestTimestamp !== undefined) {
      const waitTime = RATE_LIMIT_WINDOW - (now - oldestTimestamp) + 10 // Add 10ms buffer
      console.log(
        `Rate limit reached (${MAX_REQUESTS_PER_SECOND}/sec). Waiting ${waitTime}ms...`
      )
      await new Promise((resolve) => setTimeout(resolve, waitTime))
      // Recursively check again after waiting
      return waitForRateLimit()
    }
  }

  // Track this request
  requestTimestamps.push(Date.now())
}

// Create axios instance
export const boomiClient = axios.create({
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 30000, // 30 second timeout
})

// Request interceptor to add auth headers, baseURL, and rate limiting
boomiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    // Apply rate limiting
    await waitForRateLimit()

    const state = useAuthStore.getState()
    const { username, apiToken, accountId, baseUrl } = state

    if (!username || !apiToken || !accountId || !baseUrl) {
      throw new Error('Authentication credentials not configured')
    }

    // In development, use the Vite proxy to avoid CORS issues
    if (import.meta.env.DEV) {
      config.baseURL = `/api/boomi/${accountId}`
    } else {
      // In production, use the full base URL
      config.baseURL = baseUrl
    }

    // Add Basic Auth header
    const credentials = btoa(`${username}:${apiToken}`)
    config.headers.Authorization = `Basic ${credentials}`

    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle errors and retries
boomiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as InternalAxiosRequestConfig & {
      _retryCount?: number
    }

    // Handle 503 Service Unavailable with backoff and retry
    if (error.response?.status === 503) {
      const retryCount = config._retryCount || 0
      const maxRetries = 3

      if (retryCount < maxRetries) {
        config._retryCount = retryCount + 1
        const backoffTime = 2000 // 2 seconds
        console.log(
          `503 Service Unavailable. Retrying in ${backoffTime}ms... (attempt ${config._retryCount}/${maxRetries})`
        )

        // Wait for backoff period
        await new Promise((resolve) => setTimeout(resolve, backoffTime))

        // Retry the request
        return boomiClient.request(config)
      } else {
        console.error(`Max retries (${maxRetries}) reached for 503 error`)
      }
    }

    // Handle 401 Unauthorized - clear credentials and redirect
    if (error.response?.status === 401) {
      useAuthStore.getState().clearCredentials()
      window.location.href = '/'
      return Promise.reject(new Error('Session expired. Please log in again.'))
    }

    // Handle network errors
    if (!error.response) {
      return Promise.reject(
        new Error('Network error. Please check your connection.')
      )
    }

    // Handle other HTTP errors
    const status = error.response.status
    const message =
      (error.response.data as { message?: string })?.message ||
      error.message ||
      'An error occurred'

    return Promise.reject(new Error(`API Error (${status}): ${message}`))
  }
)

// Helper function to test connection
export const testConnection = async (): Promise<boolean> => {
  try {
    // Try to fetch account info or a lightweight endpoint
    const state = useAuthStore.getState()
    const { accountId } = state

    if (!accountId) {
      throw new Error('Account ID not configured')
    }

    await boomiClient.get(`/Account/${accountId}`)
    return true
  } catch (error) {
    console.error('Connection test failed:', error)
    return false
  }
}
