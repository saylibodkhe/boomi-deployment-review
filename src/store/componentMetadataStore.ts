import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { PackagedComponentService } from '@/services/boomi/packaged-component'
import { ComponentMetadataService } from '@/services/boomi/component-metadata'
import {
  ComponentMetadata,
  PackagedComponentWithName,
  ComponentMetadataState,
} from '@/types/component-metadata'
import { PackagedComponent } from '@/types/boomi'
import { useAuthStore } from './authStore'

export const useComponentMetadataStore = create<ComponentMetadataState>()(
  persist(
    (set, get) => ({
      // Initial state
      componentsMap: {},
      packagedComponents: [],
      lastFetchedAt: null,
      lastCreatedDate: null,
      isLoadingQuery: false,
      isLoadingMetadata: false,
      fetchProgress: null,
      queryError: null,
      metadataError: null,

      // Check if this is the initial load
      isInitialLoad: () => {
        const { packagedComponents } = get()
        return packagedComponents.length === 0
      },

      // Main fetch function with delta sync support
      fetchComponentsWithMetadata: async (forceFull?: boolean) => {
        const { isInitialLoad, lastCreatedDate, componentsMap } = get()
        const shouldDoFullFetch = isInitialLoad() || forceFull

        // Clear previous errors
        set({
          queryError: null,
          metadataError: null,
          fetchProgress: null,
        })

        try {
          // Step 1: Query packaged components (full or delta)
          set({ isLoadingQuery: true })

          let fetchedComponents: PackagedComponent[]

          if (shouldDoFullFetch) {
            console.log('Performing FULL fetch of all packaged components')
            console.log('Attempting queryAll() method...')
            try {
              fetchedComponents = await PackagedComponentService.queryAll()
            } catch (queryError) {
              console.error('queryAll() failed:', queryError)
              console.log('Falling back to list() method...')
              // Fallback to list() method if query fails
              fetchedComponents = await PackagedComponentService.list()
            }
          } else {
            console.log(
              `Performing DELTA fetch of components created after ${lastCreatedDate}`
            )
            fetchedComponents = await PackagedComponentService.queryDelta(
              lastCreatedDate!
            )
          }

          // If no new components in delta fetch, we're done
          if (!shouldDoFullFetch && fetchedComponents.length === 0) {
            console.log('No new components found in delta sync')
            set({
              isLoadingQuery: false,
              lastFetchedAt: Date.now(),
            })
            return
          }

          // Step 2: Extract unique componentIds (only NEW ones not in cache)
          const existingComponentIds = new Set(Object.keys(componentsMap))
          const uniqueComponentIds = Array.from(
            new Set(
              fetchedComponents
                .map((pc) => pc.componentId)
                .filter((id) => id != null)
            )
          ).filter(
            (id) => shouldDoFullFetch || !existingComponentIds.has(id)
          )

          console.log(
            `Found ${uniqueComponentIds.length} ${shouldDoFullFetch ? '' : 'new '}unique component IDs`
          )

          set({
            isLoadingQuery: false,
            isLoadingMetadata: true,
            fetchProgress: { total: uniqueComponentIds.length, completed: 0 },
          })

          // Step 3: Fetch metadata for unique componentIds (with progress)
          const onProgress = (completed: number, total: number) => {
            set({ fetchProgress: { total, completed } })
          }

          const metadataMap = await ComponentMetadataService.getBatch(
            uniqueComponentIds,
            onProgress,
            5 // concurrency limit
          )

          // Step 4: Create enriched components array
          const enrichedNewComponents: PackagedComponentWithName[] =
            fetchedComponents.map((pc) => {
              // Look up metadata from newly fetched OR existing cache
              const metadata =
                metadataMap.get(pc.componentId!) || componentsMap[pc.componentId!]

              // Use packageId from API, fallback to composite ID if not available
              const uniqueId =
                pc.packageId ||
                pc.id ||
                `${pc.componentId}-${pc.packageVersion || pc.version || 'unknown'}`

              return {
                id: uniqueId,
                componentId: pc.componentId!,
                componentType: metadata?.type || pc.type || 'unknown',
                componentName:
                  metadata?.name || pc.componentId || 'Unknown Component',
                version: pc.version,
                packageVersion: pc.packageVersion,
                createdDate: pc.createdDate,
              }
            })

          // Step 5: Merge or replace data
          const componentsMapObject: Record<string, ComponentMetadata> =
            shouldDoFullFetch ? {} : { ...componentsMap }

          metadataMap.forEach((metadata, id) => {
            componentsMapObject[id] = metadata
          })

          // Merge components, removing duplicates by pkg.id
          const mergedPackagedComponents = shouldDoFullFetch
            ? enrichedNewComponents
            : (() => {
                // Create a map to deduplicate by pkg.id
                const allComponents = [
                  ...get().packagedComponents,
                  ...enrichedNewComponents,
                ]
                const deduplicatedMap = new Map<
                  string,
                  (typeof allComponents)[0]
                >()
                allComponents.forEach((pkg) => {
                  // Keep the most recent version if there's a duplicate
                  const existing = deduplicatedMap.get(pkg.id)
                  if (
                    !existing ||
                    (pkg.createdDate &&
                      existing.createdDate &&
                      pkg.createdDate > existing.createdDate)
                  ) {
                    deduplicatedMap.set(pkg.id, pkg)
                  }
                })
                return Array.from(deduplicatedMap.values())
              })()

          // Step 6: Calculate new lastCreatedDate (most recent)
          const allCreatedDates = mergedPackagedComponents
            .map((pc) => pc.createdDate)
            .filter((date): date is string => date != null)

          const newLastCreatedDate =
            allCreatedDates.length > 0
              ? allCreatedDates.reduce((latest, current) =>
                  current > latest ? current : latest
                )
              : lastCreatedDate

          // Update store
          set({
            componentsMap: componentsMapObject,
            packagedComponents: mergedPackagedComponents,
            lastCreatedDate: newLastCreatedDate,
            lastFetchedAt: Date.now(),
            isLoadingMetadata: false,
            fetchProgress: null,
          })

          console.log(
            `Successfully ${shouldDoFullFetch ? 'fetched' : 'synced'} ${enrichedNewComponents.length} packaged components with metadata`
          )
          console.log(
            `Total components in cache: ${mergedPackagedComponents.length}`
          )
          if (newLastCreatedDate) {
            console.log(`Latest createdDate: ${newLastCreatedDate}`)
          }
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : 'Unknown error occurred'

          set({
            queryError: get().isLoadingQuery ? errorMessage : null,
            metadataError: get().isLoadingMetadata ? errorMessage : null,
            isLoadingQuery: false,
            isLoadingMetadata: false,
            fetchProgress: null,
          })

          throw error
        }
      },

      // Manual refresh (force full refetch)
      refreshCache: async () => {
        return get().fetchComponentsWithMetadata(true)
      },

      // Clear cache
      clearCache: () => {
        set({
          componentsMap: {},
          packagedComponents: [],
          lastFetchedAt: null,
          lastCreatedDate: null,
          queryError: null,
          metadataError: null,
          fetchProgress: null,
        })
        console.log('Component metadata cache cleared')
      },
    }),
    {
      name: 'boomi-component-metadata-storage', // localStorage key

      // Only persist data, not loading/error states
      partialize: (state) => ({
        componentsMap: state.componentsMap,
        packagedComponents: state.packagedComponents,
        lastFetchedAt: state.lastFetchedAt,
        lastCreatedDate: state.lastCreatedDate, // CRITICAL: Store for delta queries
      }),
    }
  )
)

// Auto-clear cache when authentication changes (on logout)
if (typeof window !== 'undefined') {
  let previousAuthState = useAuthStore.getState().isAuthenticated

  useAuthStore.subscribe((state) => {
    const currentAuthState = state.isAuthenticated

    // Clear cache when logging out
    if (previousAuthState && !currentAuthState) {
      useComponentMetadataStore.getState().clearCache()
      console.log(
        'Cleared component metadata cache due to authentication change'
      )
    }

    previousAuthState = currentAuthState
  })
}
