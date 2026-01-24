import { create } from 'zustand'
import { PackagedComponent, Environment } from '@/types/boomi'
import { PackagedComponentService } from '@/services/boomi/packaged-component'
import { EnvironmentService } from '@/services/boomi/environment'

interface SelectionState {
  // Data
  packagedComponents: PackagedComponent[]
  environments: Environment[]

  // Selection
  selectedPackageId: string | null // Now stores componentId
  selectedVersionId: string | null // Stores the specific package id (version)
  selectedEnvironmentId: string | null
  selectedCompareToVersionId: string | null // Stores version selected in Compare To dropdown

  // Loading states
  isLoadingPackages: boolean
  isLoadingEnvironments: boolean

  // Errors
  packagesError: string | null
  environmentsError: string | null

  // Actions
  fetchPackagedComponents: () => Promise<void>
  fetchEnvironments: () => Promise<void>
  setSelectedPackage: (id: string | null) => void
  setSelectedVersion: (id: string | null) => void
  setSelectedEnvironment: (id: string | null) => void
  setSelectedCompareToVersion: (id: string | null) => void
  clearSelection: () => void
  reset: () => void
}

export const useSelectionStore = create<SelectionState>((set) => ({
  // Initial state
  packagedComponents: [],
  environments: [],
  selectedPackageId: null,
  selectedVersionId: null,
  selectedEnvironmentId: null,
  selectedCompareToVersionId: null,
  isLoadingPackages: false,
  isLoadingEnvironments: false,
  packagesError: null,
  environmentsError: null,

  // Fetch packaged components
  fetchPackagedComponents: async () => {
    set({ isLoadingPackages: true, packagesError: null })

    try {
      const packages = await PackagedComponentService.list()
      set({
        packagedComponents: packages,
        isLoadingPackages: false,
      })
    } catch (error) {
      set({
        packagesError:
          error instanceof Error
            ? error.message
            : 'Failed to fetch packaged components',
        isLoadingPackages: false,
      })
    }
  },

  // Fetch environments
  fetchEnvironments: async () => {
    set({ isLoadingEnvironments: true, environmentsError: null })

    try {
      const environments = await EnvironmentService.list()
      set({
        environments,
        isLoadingEnvironments: false,
      })
    } catch (error) {
      set({
        environmentsError:
          error instanceof Error ? error.message : 'Failed to fetch environments',
        isLoadingEnvironments: false,
      })
    }
  },

  // Set selected package
  setSelectedPackage: (id) => {
    set({ selectedPackageId: id, selectedVersionId: null })
  },

  // Set selected version
  setSelectedVersion: (id) => {
    set({ selectedVersionId: id })
  },

  // Set selected environment
  setSelectedEnvironment: (id) => {
    set({ selectedEnvironmentId: id })
  },

  // Set selected compare-to version
  setSelectedCompareToVersion: (id) => {
    set({ selectedCompareToVersionId: id })
  },

  // Clear selection
  clearSelection: () => {
    set({
      selectedPackageId: null,
      selectedVersionId: null,
      selectedEnvironmentId: null,
      selectedCompareToVersionId: null,
    })
  },

  // Reset entire store
  reset: () => {
    set({
      packagedComponents: [],
      environments: [],
      selectedPackageId: null,
      selectedVersionId: null,
      selectedEnvironmentId: null,
      selectedCompareToVersionId: null,
      isLoadingPackages: false,
      isLoadingEnvironments: false,
      packagesError: null,
      environmentsError: null,
    })
  },
}))
