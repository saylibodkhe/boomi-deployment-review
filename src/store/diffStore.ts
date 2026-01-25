import { create } from 'zustand'
import { PackagedComponent } from '@/types/boomi'
import { DiffResult, ComponentDiff, PropertyChange } from '@/types/diff'
import { ManifestService } from '@/services/boomi/manifest'
import { PackagedComponentService } from '@/services/boomi/packaged-component'
import { ComponentDiffService } from '@/services/boomi/component-diff'
import { ComponentMetadataService } from '@/services/boomi/component-metadata'
import { ComponentDiffResponse } from '@/types/boomi'
import { useComponentMetadataStore } from './componentMetadataStore'

interface DiffState {
  // Data
  diffResult: DiffResult | null

  // Loading states
  isLoadingManifest: boolean
  isLoadingDiff: boolean

  // Error state
  error: string | null

  // Actions
  fetchManifestAndDiff: (sourcePackageId: string, targetPackageId: string) => Promise<void>
  fetchPackageToPackageDiff: (sourcePackageId: string, targetPackageId: string) => Promise<void>
  clearDiff: () => void
  reset: () => void
}

export const useDiffStore = create<DiffState>((set) => ({
  // Initial state
  diffResult: null,
  isLoadingManifest: false,
  isLoadingDiff: false,
  error: null,

  // Fetch manifest and diff (used for environment comparison via packageId)
  fetchManifestAndDiff: async (sourcePackageId: string, targetPackageId: string) => {
    console.log('=== Starting Manifest Comparison (Environment/Package) ===')
    console.log('Source Package ID (version dropdown):', sourcePackageId, '(type:', typeof sourcePackageId, ')')
    console.log('Target Package ID (compareTo/deployed):', targetPackageId, '(type:', typeof targetPackageId, ')')

    set({
      isLoadingManifest: true,
      isLoadingDiff: false,
      error: null,
      diffResult: null,
    })

    try {
      // Step 1: Fetch manifests for both packages
      console.log('Step 1: Fetching source package manifest from:', sourcePackageId)
      const sourceManifest = await ManifestService.get(sourcePackageId)
      console.log('Source manifest fetched:', {
        hasManifest: !!sourceManifest,
        hasComponentInfo: !!sourceManifest?.componentInfo,
        componentInfoLength: sourceManifest?.componentInfo?.length
      })

      console.log('Step 1: Fetching target package manifest from:', targetPackageId)
      const targetManifest = await ManifestService.get(targetPackageId)
      console.log('Target manifest fetched:', {
        hasManifest: !!targetManifest,
        hasComponentInfo: !!targetManifest?.componentInfo,
        componentInfoLength: targetManifest?.componentInfo?.length
      })

      console.log('Validating manifest structures...')
      if (!sourceManifest || !sourceManifest.componentInfo || !Array.isArray(sourceManifest.componentInfo)) {
        console.error('Invalid source manifest structure detected:', {
          hasManifest: !!sourceManifest,
          hasComponentInfo: !!sourceManifest?.componentInfo,
          isArray: Array.isArray(sourceManifest?.componentInfo)
        })
        throw new Error('Invalid source manifest structure')
      }
      if (!targetManifest || !targetManifest.componentInfo || !Array.isArray(targetManifest.componentInfo)) {
        console.error('Invalid target manifest structure detected:', {
          hasManifest: !!targetManifest,
          hasComponentInfo: !!targetManifest?.componentInfo,
          isArray: Array.isArray(targetManifest?.componentInfo)
        })
        throw new Error('Invalid target manifest structure')
      }
      console.log('Manifest structures are valid')

      // Fetch component metadata for all components in both manifests
      console.log('Step 1: Fetching component metadata for all components')
      const allComponentIds = [
        ...sourceManifest.componentInfo.map(c => c.id),
        ...targetManifest.componentInfo.map(c => c.id)
      ]
      const uniqueComponentIds = [...new Set(allComponentIds)]
      const componentMetadataMap = await ComponentMetadataService.getBatch(uniqueComponentIds)
      console.log('Component metadata fetched:', {
        requested: uniqueComponentIds.length,
        received: componentMetadataMap.size
      })

      console.log('Step 1: Complete - switching to diff loading state')
      set({
        isLoadingManifest: false,
        isLoadingDiff: true,
      })

      // Step 2: Create maps for easy lookup
      console.log('Step 2: Creating component maps from manifests')
      const sourceMap = new Map<string, { id: string; version: number }>()
      const targetMap = new Map<string, { id: string; version: number }>()

      sourceManifest.componentInfo.forEach((comp) => {
        if (comp.id) {
          sourceMap.set(comp.id, { id: comp.id, version: comp.version })
          console.log(`  [SourceMap] Added: ${comp.id} -> version ${comp.version}`)
        }
      })
      console.log('Source map created with', sourceMap.size, 'components')

      targetManifest.componentInfo.forEach((comp) => {
        if (comp.id) {
          targetMap.set(comp.id, { id: comp.id, version: comp.version })
          console.log(`  [TargetMap] Added: ${comp.id} -> version ${comp.version}`)
        }
      })
      console.log('Target map created with', targetMap.size, 'components')

      // Step 3: Identify added, removed, and potentially modified components
      console.log('Step 3: Identifying component differences')
      // Only use source component IDs since we're comparing what's new in the source package
      const allComponentIds2 = new Set([...sourceMap.keys()])
      console.log('Total component IDs to compare:', allComponentIds2.size)

      const componentsToCompare: Array<{
        componentId: string
        sourceVersion?: number
        targetVersion?: number
        status: 'added' | 'modified' | 'unchanged'
        name: string
        type: string
      }> = []

      for (const componentId of allComponentIds2) {
        const sourceComp = sourceMap.get(componentId)
        const targetComp = targetMap.get(componentId)

        console.log(`\n[Comparing] ComponentId: ${componentId}`)
        console.log(`  Source version: ${sourceComp?.version}`)
        console.log(`  Target version: ${targetComp?.version}`)
        console.log(`  Found in source: ${!!sourceComp}`)
        console.log(`  Found in target: ${!!targetComp}`)

        if (!sourceComp) {
          // Should never happen since we're iterating over source component IDs only
          console.warn(`  ⚠️ Component ${componentId} not found in source map`)
          continue
        }

        // Get name and type from component metadata
        const metadata = componentMetadataMap.get(componentId)
        const getName = () => metadata?.name || componentId || 'Unknown'
        const getType = () => metadata?.type || 'Unknown'

        if (!targetComp) {
          // Component in source but not in target (new/added)
          console.log(`  ➕ Status: ADDED (not in target manifest)`)
          componentsToCompare.push({
            componentId,
            sourceVersion: sourceComp.version,
            status: 'added',
            name: getName(),
            type: getType(),
          })
        } else {
          // Component in both - check if versions differ
          const sourceVersion = sourceComp.version
          const targetVersion = targetComp.version

          console.log(`  Comparing versions: source=${sourceVersion} vs target=${targetVersion}`)

          if (sourceVersion !== targetVersion) {
            console.log(`  ✏️  Status: MODIFIED (versions differ)`)
            componentsToCompare.push({
              componentId,
              sourceVersion,
              targetVersion,
              status: 'modified',
              name: getName(),
              type: getType(),
            })
          } else {
            console.log(`  ✓ Status: UNCHANGED (versions match)`)
            componentsToCompare.push({
              componentId,
              sourceVersion,
              targetVersion,
              status: 'unchanged',
              name: getName(),
              type: getType(),
            })
          }
        }
      }

      console.log('Step 3: Complete - Component comparison breakdown:', {
        total: componentsToCompare.length,
        added: componentsToCompare.filter(c => c.status === 'added').length,
        modified: componentsToCompare.filter(c => c.status === 'modified').length,
        unchanged: componentsToCompare.filter(c => c.status === 'unchanged').length
      })

      // Step 4: For modified components, fetch detailed diffs
      console.log('Step 4: Fetching detailed diffs for modified components')
      const componentDiffs: ComponentDiff[] = []

      for (const comp of componentsToCompare) {
        if (comp.status === 'added') {
          console.log(`Processing ADDED component (not in target): ${comp.name} (${comp.componentId})`)
          componentDiffs.push({
            id: comp.componentId,
            name: comp.name,
            type: comp.type,
            status: 'added',
            changes: [
              {
                property: 'Component',
                oldValue: 'Not in target package',
                newValue: `Source version ${comp.sourceVersion}`,
                changeType: 'added',
              },
            ],
            metadata: {
              sourceVersion: comp.sourceVersion,
            },
          })
        } else if (comp.status === 'modified' && comp.sourceVersion && comp.targetVersion) {
          // Fetch detailed diff for modified components
          try {
            console.log(
              `Processing MODIFIED component: ${comp.name} (${comp.componentId}): v${comp.targetVersion} (target) -> v${comp.sourceVersion} (source)`
            )
            // Note: sourceVersion should be the old/baseline (target), targetVersion should be the new (source)
            const diffResponse = await ComponentDiffService.request({
              componentId: comp.componentId,
              sourceVersion: comp.targetVersion, // target version (old/deployed)
              targetVersion: comp.sourceVersion, // source version (new/package)
            })
            console.log(`  - Diff response received for ${comp.name}:`, {
              hasGenericDiff: !!diffResponse.GenericDiff,
              additions: diffResponse.GenericDiff?.addition?.total || 0,
              modifications: diffResponse.GenericDiff?.modification?.total || 0,
              deletions: diffResponse.GenericDiff?.deletion?.total || 0,
              message: diffResponse.message
            })

            const changes = transformComponentDiffResponse(diffResponse)
            console.log(`  - Transformed to ${changes.length} property changes`)

            componentDiffs.push({
              id: comp.componentId,
              name: comp.name,
              type: comp.type,
              status: 'modified',
              changes,
              metadata: {
                sourceVersion: comp.sourceVersion,
                targetVersion: comp.targetVersion,
                message: diffResponse.message,
              },
            })
          } catch (error) {
            console.error(
              `Failed to fetch diff for component ${comp.componentId}:`,
              error
            )
            // Add component with error message
            componentDiffs.push({
              id: comp.componentId,
              name: comp.name,
              type: comp.type,
              status: 'modified',
              changes: [
                {
                  property: 'Error',
                  oldValue: `Version ${comp.targetVersion}`,
                  newValue: `Version ${comp.sourceVersion}`,
                  changeType: 'modified',
                },
              ],
              metadata: {
                sourceVersion: comp.sourceVersion,
                targetVersion: comp.targetVersion,
                error: error instanceof Error ? error.message : 'Failed to fetch diff',
              },
            })
          }
        } else {
          // Unchanged
          console.log(`Processing UNCHANGED component: ${comp.name} (${comp.componentId})`)
          componentDiffs.push({
            id: comp.componentId,
            name: comp.name,
            type: comp.type,
            status: 'unchanged',
            changes: [],
            metadata: {
              sourceVersion: comp.sourceVersion,
              targetVersion: comp.targetVersion,
            },
          })
        }
      }

      console.log('Step 4: Complete - All component diffs processed:', componentDiffs.length)

      // Step 5: Calculate summary
      console.log('Step 5: Calculating summary statistics')
      const summary = {
        total: componentDiffs.length,
        added: componentDiffs.filter((c) => c.status === 'added').length,
        modified: componentDiffs.filter((c) => c.status === 'modified').length,
        removed: 0, // No removed components when comparing source to target
        unchanged: componentDiffs.filter((c) => c.status === 'unchanged').length,
      }
      console.log('Summary:', summary)

      // Step 6: Create diff result
      console.log('Step 6: Creating diff result')
      const sourcePackageName = `Source Package ${sourcePackageId.substring(0, 8)}...`
      const targetPackageName = `Target Package ${targetPackageId.substring(0, 8)}...`

      console.log('Labels:', {
        source: sourcePackageName,
        target: targetPackageName
      })

      const diffResult: DiffResult = {
        packageId: sourcePackageId,
        environmentId: targetPackageId, // Using this field for target packageId
        packageName: sourcePackageName,
        environmentName: targetPackageName,
        components: componentDiffs,
        summary,
        timestamp: new Date().toISOString(),
      }

      console.log('Diff result created successfully:', {
        componentCount: diffResult.components.length,
        summary: diffResult.summary
      })

      console.log('Step 6: Setting diff result to store')
      set({
        diffResult,
        isLoadingDiff: false,
        error: null,
      })
      console.log('=== Manifest Comparison Complete ===')
    } catch (error) {
      console.error('!!! ERROR in fetchManifestAndDiff !!!')
      console.error('Error type:', typeof error)
      console.error('Error:', error)
      console.error('Error message:', error instanceof Error ? error.message : String(error))
      console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace')

      set({
        error:
          error instanceof Error
            ? error.message
            : 'Failed to fetch component diff',
        isLoadingManifest: false,
        isLoadingDiff: false,
      })
      console.error('Error state has been set')
    }
  },

  // Fetch package-to-package diff
  fetchPackageToPackageDiff: async (sourcePackageId: string, targetPackageId: string) => {
    console.log('=== Starting Package-to-Package Diff ===')
    console.log('Source Package ID:', sourcePackageId)
    console.log('Target Package ID:', targetPackageId)

    set({
      isLoadingManifest: true,
      isLoadingDiff: false,
      error: null,
      diffResult: null,
    })

    try {
      // Step 1: Fetch components from both packages
      console.log('Step 1: Fetching components from source package:', sourcePackageId)
      const sourceComponents = await PackagedComponentService.queryByPackageId(sourcePackageId)
      console.log('Source components fetched:', {
        count: sourceComponents?.length || 0,
        isArray: Array.isArray(sourceComponents),
        sample: sourceComponents?.[0]
      })

      console.log('Step 1: Fetching components from target package:', targetPackageId)
      const targetComponents = await PackagedComponentService.queryByPackageId(targetPackageId)
      console.log('Target components fetched:', {
        count: targetComponents?.length || 0,
        isArray: Array.isArray(targetComponents),
        sample: targetComponents?.[0]
      })

      // Get metadata store for component names
      console.log('Step 1: Getting component metadata store')
      const metadataStore = useComponentMetadataStore.getState()
      const componentsMap = metadataStore.componentsMap
      console.log('Metadata store loaded:', {
        componentCount: Object.keys(componentsMap).length
      })

      console.log('Step 1: Complete - switching to diff loading state')
      set({
        isLoadingManifest: false,
        isLoadingDiff: true,
      })

      // Step 2: Create maps for easy lookup
      console.log('Step 2: Creating component maps')
      const sourceMap = new Map<string, PackagedComponent>()
      const targetMap = new Map<string, PackagedComponent>()

      if (!Array.isArray(sourceComponents)) {
        throw new Error(`sourceComponents is not an array: ${typeof sourceComponents}`)
      }
      if (!Array.isArray(targetComponents)) {
        throw new Error(`targetComponents is not an array: ${typeof targetComponents}`)
      }

      sourceComponents.forEach((comp, index) => {
        if (comp.componentId) {
          sourceMap.set(comp.componentId, comp)
          console.log(`  [SourceMap] Added: ${comp.componentId} -> version ${comp.componentVersion}`)
        } else {
          console.log(`  [SourceMap ${index}] Skipped: No componentId`)
        }
      })
      console.log('Source map created with', sourceMap.size, 'components')

      targetComponents.forEach((comp, index) => {
        if (comp.componentId) {
          targetMap.set(comp.componentId, comp)
          console.log(`  [TargetMap] Added: ${comp.componentId} -> version ${comp.componentVersion}`)
        } else {
          console.log(`  [TargetMap ${index}] Skipped: No componentId`)
        }
      })
      console.log('Target map created with', targetMap.size, 'components')

      // Step 3: Identify added, removed, and potentially modified components
      console.log('Step 3: Identifying component differences')
      const allComponentIds = new Set([...sourceMap.keys(), ...targetMap.keys()])
      console.log('Total unique component IDs:', allComponentIds.size)

      const componentsToCompare: Array<{
        componentId: string
        sourceVersion?: number
        targetVersion?: number
        status: 'added' | 'removed' | 'modified' | 'unchanged'
        name: string
        type: string
      }> = []

      for (const componentId of allComponentIds) {
        const sourceComp = sourceMap.get(componentId)
        const targetComp = targetMap.get(componentId)

        console.log(`\n[Comparing P2P] ComponentId: ${componentId}`)
        console.log(`  Source version: ${sourceComp?.componentVersion}`)
        console.log(`  Target version: ${targetComp?.componentVersion}`)
        console.log(`  Found in source: ${!!sourceComp}`)
        console.log(`  Found in target: ${!!targetComp}`)

        // Try to get name and type from metadata store first, then fall back to component data
        const metadata = componentsMap[componentId]
        const getName = (comp: PackagedComponent | undefined) =>
          metadata?.name || comp?.name || comp?.processName || componentId || 'Unknown'
        const getType = (comp: PackagedComponent | undefined) =>
          metadata?.type || comp?.componentType || comp?.type || 'Unknown'

        if (sourceComp && !targetComp) {
          // Component only in source (added)
          console.log(`  ➕ Status: ADDED (only in source)`)
          componentsToCompare.push({
            componentId,
            sourceVersion: sourceComp.componentVersion,
            status: 'added',
            name: getName(sourceComp),
            type: getType(sourceComp),
          })
        } else if (!sourceComp && targetComp) {
          // Component only in target (removed)
          console.log(`  ➖ Status: REMOVED (only in target)`)
          componentsToCompare.push({
            componentId,
            targetVersion: targetComp.componentVersion,
            status: 'removed',
            name: getName(targetComp),
            type: getType(targetComp),
          })
        } else if (sourceComp && targetComp) {
          // Component in both - check if versions differ
          const sourceVersion = sourceComp.componentVersion || 0
          const targetVersion = targetComp.componentVersion || 0

          console.log(`  Comparing versions: source=${sourceVersion} vs target=${targetVersion}`)

          if (sourceVersion !== targetVersion) {
            console.log(`  ✏️  Status: MODIFIED (versions differ)`)
            componentsToCompare.push({
              componentId,
              sourceVersion,
              targetVersion,
              status: 'modified',
              name: getName(sourceComp),
              type: getType(sourceComp),
            })
          } else {
            console.log(`  ✓ Status: UNCHANGED (versions match)`)
            componentsToCompare.push({
              componentId,
              sourceVersion,
              targetVersion,
              status: 'unchanged',
              name: getName(sourceComp),
              type: getType(sourceComp),
            })
          }
        }
      }

      console.log('Step 3: Complete - Component comparison breakdown:', {
        total: componentsToCompare.length,
        added: componentsToCompare.filter(c => c.status === 'added').length,
        removed: componentsToCompare.filter(c => c.status === 'removed').length,
        modified: componentsToCompare.filter(c => c.status === 'modified').length,
        unchanged: componentsToCompare.filter(c => c.status === 'unchanged').length
      })

      // Step 4: For modified components, fetch detailed diffs
      console.log('Step 4: Fetching detailed diffs for modified components')
      const componentDiffs: ComponentDiff[] = []

      for (const comp of componentsToCompare) {
        if (comp.status === 'added') {
          console.log(`Processing ADDED component: ${comp.name} (${comp.componentId})`)
          componentDiffs.push({
            id: comp.componentId,
            name: comp.name,
            type: comp.type,
            status: 'added',
            changes: [
              {
                property: 'Component',
                oldValue: null,
                newValue: `Added in version ${comp.sourceVersion}`,
                changeType: 'added',
              },
            ],
            metadata: {
              sourceVersion: comp.sourceVersion,
            },
          })
        } else if (comp.status === 'removed') {
          console.log(`Processing REMOVED component: ${comp.name} (${comp.componentId})`)
          componentDiffs.push({
            id: comp.componentId,
            name: comp.name,
            type: comp.type,
            status: 'removed',
            changes: [
              {
                property: 'Component',
                oldValue: `Removed from version ${comp.targetVersion}`,
                newValue: null,
                changeType: 'removed',
              },
            ],
            metadata: {
              targetVersion: comp.targetVersion,
            },
          })
        } else if (comp.status === 'modified' && comp.sourceVersion && comp.targetVersion) {
          // Fetch detailed diff for modified components
          try {
            console.log(
              `Processing MODIFIED component: ${comp.name} (${comp.componentId}): v${comp.targetVersion} -> v${comp.sourceVersion}`
            )
            // Note: sourceVersion should be the old/baseline (target package), targetVersion should be the new (source package)
            const diffResponse = await ComponentDiffService.request({
              componentId: comp.componentId,
              sourceVersion: comp.targetVersion, // target package version (old)
              targetVersion: comp.sourceVersion, // source package version (new)
            })
            console.log(`  - Diff response received for ${comp.name}:`, {
              hasGenericDiff: !!diffResponse.GenericDiff,
              additions: diffResponse.GenericDiff?.addition?.total || 0,
              modifications: diffResponse.GenericDiff?.modification?.total || 0,
              deletions: diffResponse.GenericDiff?.deletion?.total || 0,
              message: diffResponse.message
            })

            const changes = transformComponentDiffResponse(diffResponse)
            console.log(`  - Transformed to ${changes.length} property changes`)

            componentDiffs.push({
              id: comp.componentId,
              name: comp.name,
              type: comp.type,
              status: 'modified',
              changes,
              metadata: {
                sourceVersion: comp.sourceVersion,
                targetVersion: comp.targetVersion,
                message: diffResponse.message,
              },
            })
          } catch (error) {
            console.error(
              `Failed to fetch diff for component ${comp.componentId}:`,
              error
            )
            // Add component with error message
            componentDiffs.push({
              id: comp.componentId,
              name: comp.name,
              type: comp.type,
              status: 'modified',
              changes: [
                {
                  property: 'Error',
                  oldValue: `Version ${comp.targetVersion}`,
                  newValue: `Version ${comp.sourceVersion}`,
                  changeType: 'modified',
                },
              ],
              metadata: {
                sourceVersion: comp.sourceVersion,
                targetVersion: comp.targetVersion,
                error: error instanceof Error ? error.message : 'Failed to fetch diff',
              },
            })
          }
        } else {
          // Unchanged
          console.log(`Processing UNCHANGED component: ${comp.name} (${comp.componentId})`)
          componentDiffs.push({
            id: comp.componentId,
            name: comp.name,
            type: comp.type,
            status: 'unchanged',
            changes: [],
            metadata: {
              sourceVersion: comp.sourceVersion,
              targetVersion: comp.targetVersion,
            },
          })
        }
      }

      console.log('Step 4: Complete - All component diffs processed:', componentDiffs.length)

      // Step 5: Calculate summary
      console.log('Step 5: Calculating summary statistics')
      const summary = {
        total: componentDiffs.length,
        added: componentDiffs.filter((c) => c.status === 'added').length,
        modified: componentDiffs.filter((c) => c.status === 'modified').length,
        removed: componentDiffs.filter((c) => c.status === 'removed').length,
        unchanged: componentDiffs.filter((c) => c.status === 'unchanged').length,
      }
      console.log('Summary:', summary)

      // Step 6: Create diff result
      console.log('Step 6: Creating diff result')
      // Try to get more descriptive names from the first component in each package
      const sourcePackageName =
        sourceComponents[0]?.packageVersion
          ? `Version ${sourceComponents[0].packageVersion}`
          : `Package ${sourcePackageId.substring(0, 8)}...`
      const targetPackageName =
        targetComponents[0]?.packageVersion
          ? `Version ${targetComponents[0].packageVersion}`
          : `Package ${targetPackageId.substring(0, 8)}...`

      console.log('Package names:', {
        source: sourcePackageName,
        target: targetPackageName
      })

      const diffResult: DiffResult = {
        packageId: sourcePackageId,
        environmentId: targetPackageId,
        packageName: sourcePackageName,
        environmentName: targetPackageName,
        components: componentDiffs,
        summary,
        timestamp: new Date().toISOString(),
      }

      console.log('Diff result created successfully:', {
        componentCount: diffResult.components.length,
        summary: diffResult.summary
      })

      console.log('Step 6: Setting diff result to store')
      set({
        diffResult,
        isLoadingDiff: false,
        error: null,
      })
      console.log('=== Package-to-Package Diff Complete ===')
    } catch (error) {
      console.error('!!! ERROR in fetchPackageToPackageDiff !!!')
      console.error('Error type:', typeof error)
      console.error('Error:', error)
      console.error('Error message:', error instanceof Error ? error.message : String(error))
      console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace')

      const errorMessage = error instanceof Error ? error.message : String(error)
      console.error('Setting error state to:', errorMessage)

      set({
        error: errorMessage || 'Failed to fetch package-to-package diff',
        isLoadingManifest: false,
        isLoadingDiff: false,
      })
      console.error('Error state has been set')
    }
  },

  // Clear diff
  clearDiff: () => {
    set({
      diffResult: null,
      error: null,
    })
  },

  // Reset entire store
  reset: () => {
    set({
      diffResult: null,
      isLoadingManifest: false,
      isLoadingDiff: false,
      error: null,
    })
  },
}))

/**
 * Transform ComponentDiffResponse from Boomi API into PropertyChange array
 */
function transformComponentDiffResponse(
  diffResponse: ComponentDiffResponse
): PropertyChange[] {
  console.log('  [transformComponentDiffResponse] Starting transformation')
  const changes: PropertyChange[] = []

  if (!diffResponse) {
    console.warn('  [transformComponentDiffResponse] diffResponse is null/undefined')
    return changes
  }

  if (!diffResponse.GenericDiff) {
    console.log('  [transformComponentDiffResponse] No GenericDiff in response')
    return changes
  }

  const genericDiff = diffResponse.GenericDiff
  console.log('  [transformComponentDiffResponse] Processing GenericDiff:', {
    hasAdditions: !!genericDiff.addition,
    hasModifications: !!genericDiff.modification,
    hasDeletions: !!genericDiff.deletion
  })

  // Process additions
  if (genericDiff.addition?.change) {
    console.log(`  [transformComponentDiffResponse] Processing ${genericDiff.addition.change.length} additions`)
    for (const change of genericDiff.addition.change) {
      changes.push({
        property: formatPropertyName(change),
        oldValue: null,
        newValue: formatChangeValue(change.newValue),
        changeType: 'added',
      })
    }
  }

  // Process modifications
  if (genericDiff.modification?.change) {
    console.log(`  [transformComponentDiffResponse] Processing ${genericDiff.modification.change.length} modifications`)
    for (const change of genericDiff.modification.change) {
      changes.push({
        property: formatPropertyName(change),
        oldValue: formatChangeValue(change.oldValue),
        newValue: formatChangeValue(change.newValue),
        changeType: 'modified',
      })
    }
  }

  // Process deletions
  if (genericDiff.deletion?.change) {
    console.log(`  [transformComponentDiffResponse] Processing ${genericDiff.deletion.change.length} deletions`)
    for (const change of genericDiff.deletion.change) {
      changes.push({
        property: formatPropertyName(change),
        oldValue: formatChangeValue(change.oldValue),
        newValue: null,
        changeType: 'removed',
      })
    }
  }

  console.log(`  [transformComponentDiffResponse] Transformation complete: ${changes.length} total changes`)
  return changes
}

/**
 * Format the property name from a Change object
 */
function formatPropertyName(change: any): string {
  const parts: string[] = []

  // Add element name if available
  if (change.elementKey?.elementName) {
    parts.push(change.elementKey.elementName)
  }

  // Add key parts for better identification
  if (change.elementKey?.['key-part']?.length > 0) {
    const keyParts = change.elementKey['key-part']
      .map((kp: any) => `${kp.attribute}="${kp.value}"`)
      .join(', ')
    parts.push(`(${keyParts})`)
  }

  // Add the changed particle name
  if (change.changedParticleName) {
    parts.push(change.changedParticleName)
  }

  // Add xpath for additional context (truncated)
  if (change.newValue?.xpath || change.oldValue?.xpath) {
    const xpath = change.newValue?.xpath || change.oldValue?.xpath
    const truncatedXpath =
      xpath.length > 60 ? '...' + xpath.substring(xpath.length - 57) : xpath
    parts.push(`[${truncatedXpath}]`)
  }

  return parts.length > 0 ? parts.join(' / ') : 'Unknown Property'
}

/**
 * Format the change value from a ChangeValue object
 */
function formatChangeValue(changeValue: any): string | null {
  if (!changeValue) return null
  if (typeof changeValue === 'string') return changeValue

  // If it's a ChangeValue object, extract the value
  if (changeValue.value !== undefined) {
    const value = changeValue.value

    // Try to pretty-print XML
    if (typeof value === 'string' && value.trim().startsWith('<')) {
      try {
        // Simple XML formatting
        return value
          .replace(/></g, '>\n<')
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line.length > 0)
          .join('\n')
      } catch {
        return value
      }
    }

    return String(value)
  }

  return String(changeValue)
}
