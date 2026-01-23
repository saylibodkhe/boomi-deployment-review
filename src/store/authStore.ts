import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface Credentials {
  username: string
  apiToken: string
  accountId: string
  baseUrl: string
}

interface AuthState {
  username: string | null
  apiToken: string | null
  accountId: string | null
  baseUrl: string | null
  isAuthenticated: boolean
  setCredentials: (credentials: Credentials) => void
  clearCredentials: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      username: null,
      apiToken: null,
      accountId: null,
      baseUrl: null,
      isAuthenticated: false,
      setCredentials: (credentials) =>
        set({
          username: credentials.username,
          apiToken: credentials.apiToken,
          accountId: credentials.accountId,
          baseUrl: credentials.baseUrl,
          isAuthenticated: true,
        }),
      clearCredentials: () =>
        set({
          username: null,
          apiToken: null,
          accountId: null,
          baseUrl: null,
          isAuthenticated: false,
        }),
    }),
    {
      name: 'boomi-auth-storage',
    }
  )
)
