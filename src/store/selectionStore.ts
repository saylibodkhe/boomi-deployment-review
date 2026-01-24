import { create } from 'zustand'
import { PackagedComponent, Environment } from '@/types/boomi'
import { PackagedComponentService } from '@/services/boomi/packaged-component'
import { EnvironmentService } from '@/services/boomi/environment'
import { DeployedPackageService } from '@/services/boomi/deployed-package'

interface SelectionState {
  // Data
  packagedComponents: PackagedComponent[]
  environments: Environment[]

  // Selection
  selectedPackageId: string | null // Now stores componentId
  selectedVersionId: string | null // Stores the specific package id (version)
  selectedEnvironmentId: string | null
  selectedCompareToVersionId: string | null // Stores version selected in Compare To dropdown
  selectedCompareToPackageId: string | null // PackageId fetched from DeployedPackage query

  // Loading states
  isLoadingPackages: boolean
  isLoadingEnvironments: boolean
  isLoadingCompareToPackageId: boolean

  // Errors
  packagesError: string | null
  environmentsError: string | null
  compareToPackageIdError: string | null

  // Actions
  fetchPackagedComponents: () => Promise<void>
  fetchEnvironments: () => Promise<void>
  fetchCompareToPackageId: (componentId: string, environmentId: string) => Promise<void>
  setSelectedPackage: (id: string | null) => void
  setSelectedVersion: (id: string | null) => void
  setSelectedEnvironment: (id: string | null) => void
  setSelectedCompareToVersion: (id: string | null) => void
  clearSelection: () => void
  reset: () => void
}

export const useSelectionStore = create<SelectionState>((set, get) => ({
  // Initial state
  packagedComponents: [],
  environments: [],
  selectedPackageId: null,
  selectedVersionId: null,
  selectedEnvironmentId: null,
  selectedCompareToVersionId: null,
  selectedCompareToPackageId: null,
  isLoadingPackages: false,
  isLoadingEnvironments: false,
  isLoadingCompareToPackageId: false,
  packagesError: null,
  environmentsError: null,
  compareToPackageIdError: null,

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

  // Fetch packageId for component in environment
  fetchCompareToPackageId: async (componentId, environmentId) => {
    set({
      isLoadingCompareToPackageId: true,
      compareToPackageIdError: null,
      selectedCompareToPackageId: null,
    })

    try {
      const packageId = await DeployedPackageService.getPackageIdForEnvironment(
        componentId,
        environmentId
      )

      set({
        selectedCompareToPackageId: packageId,
        isLoadingCompareToPackageId: false,
        compareToPackageIdError:
          packageId === null
            ? 'Component not deployed to selected environment'
            : null,
      })
    } catch (error) {
      set({
        compareToPackageIdError:
          error instanceof Error
            ? error.message
            : 'Failed to fetch deployment information',
        isLoadingCompareToPackageId: false,
        selectedCompareToPackageId: null,
      })
    }
  },

  // Set selected package
  setSelectedPackage: (id) => {
    set({ selectedPackageId: id, selectedVersionId: null })

    // If environment already selected, fetch packageId
    const state = get()
    if (id && state.selectedEnvironmentId) {
      get().fetchCompareToPackageId(id, state.selectedEnvironmentId)
    }
  },

  // Set selected version
  setSelectedVersion: (id) => {
    set({ selectedVersionId: id })
  },

  // Set selected environment
  setSelectedEnvironment: (id) => {
    set({
      selectedEnvironmentId: id,
      selectedCompareToVersionId: null, // Clear version when env selected
    })

    // Auto-fetch packageId if both componentId and environmentId exist
    const state = get()
    if (id && state.selectedPackageId) {
      get().fetchCompareToPackageId(state.selectedPackageId, id)
    }
  },

  // Set selected compare-to version
  setSelectedCompareToVersion: (id) => {
    set({
      selectedCompareToVersionId: id,
      selectedCompareToPackageId: null,
      compareToPackageIdError: null,
    })
  },

  // Clear selection
  clearSelection: () => {
    set({
      selectedPackageId: null,
      selectedVersionId: null,
      selectedEnvironmentId: null,
      selectedCompareToVersionId: null,
      selectedCompareToPackageId: null,
      isLoadingCompareToPackageId: false,
      compareToPackageIdError: null,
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
      selectedCompareToPackageId: null,
      isLoadingPackages: false,
      isLoadingEnvironments: false,
      isLoadingCompareToPackageId: false,
      packagesError: null,
      environmentsError: null,
      compareToPackageIdError: null,
    })
  },
}))
