import { create } from 'zustand'
import { PackagedComponentManifest } from '@/types/boomi'
import { DiffResult } from '@/types/diff'
import { ManifestService } from '@/services/boomi/manifest'
import { DiffService } from '@/services/boomi/diff'

interface DiffState {
  // Data
  manifest: PackagedComponentManifest | null
  diffResult: DiffResult | null

  // Loading states
  isLoadingManifest: boolean
  isLoadingDiff: boolean

  // Error state
  error: string | null

  // Actions
  fetchManifestAndDiff: (packageId: string, environmentId: string) => Promise<void>
  clearDiff: () => void
  reset: () => void
}

export const useDiffStore = create<DiffState>((set) => ({
  // Initial state
  manifest: null,
  diffResult: null,
  isLoadingManifest: false,
  isLoadingDiff: false,
  error: null,

  // Fetch manifest and diff
  fetchManifestAndDiff: async (packageId: string, environmentId: string) => {
    set({
      isLoadingManifest: true,
      isLoadingDiff: false,
      error: null,
      manifest: null,
      diffResult: null,
    })

    try {
      // Step 1: Fetch the manifest to get all component IDs
      const manifest = await ManifestService.get(packageId)

      set({
        manifest,
        isLoadingManifest: false,
        isLoadingDiff: true,
      })

      // Step 2: Extract component IDs from manifest
      const componentIds = manifest.components.map((c) => c.componentId)

      // Step 3: Request the diff using the component IDs
      const diffResult = await DiffService.request({
        packagedComponentId: packageId,
        environmentId,
        componentIds,
      })

      set({
        diffResult,
        isLoadingDiff: false,
        error: null,
      })
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : 'Failed to fetch component diff',
        isLoadingManifest: false,
        isLoadingDiff: false,
      })
    }
  },

  // Clear diff
  clearDiff: () => {
    set({
      manifest: null,
      diffResult: null,
      error: null,
    })
  },

  // Reset entire store
  reset: () => {
    set({
      manifest: null,
      diffResult: null,
      isLoadingManifest: false,
      isLoadingDiff: false,
      error: null,
    })
  },
}))
