import { create } from 'zustand'
import { ExtensionComparisonResult, ExtensionComparison } from '@/types/extensions'
import { ComponentExtensionsService } from '@/services/boomi/component-extensions'

interface ExtensionState {
  // Data
  comparisonResult: ExtensionComparisonResult | null

  // Loading states
  isLoading: boolean

  // Error state
  error: string | null

  // Actions
  fetchExtensionComparison: (
    componentId: string,
    componentName: string,
    sourceVersion: number,
    targetVersion: number
  ) => Promise<void>
  clearComparison: () => void
  reset: () => void
}

export const useExtensionStore = create<ExtensionState>((set) => ({
  // Initial state
  comparisonResult: null,
  isLoading: false,
  error: null,

  // Fetch and compare ALL component overrides (Connections, Extensions, Properties, etc.)
  fetchExtensionComparison: async (
    componentId: string,
    componentName: string,
    sourceVersion: number,
    targetVersion: number
  ) => {
    console.log('╔════════════════════════════════════════════════════════════════')
    console.log('║ === STARTING OVERRIDE COMPARISON ===')
    console.log('╠════════════════════════════════════════════════════════════════')
    console.log('║ Component ID:   ', componentId)
    console.log('║ Component Name: ', componentName)
    console.log('║ Source Version: ', sourceVersion)
    console.log('║ Target Version: ', targetVersion)
    console.log('║')
    console.log('║ API Endpoints to call:')
    console.log('║   → Source: /Component/' + componentId + '~' + sourceVersion)
    console.log('║   → Target: /Component/' + componentId + '~' + targetVersion)
    console.log('║')
    console.log('║ Will compare ALL override sections:')
    console.log('║   → Connections')
    console.log('║   → Extensions')
    console.log('║   → Process Properties')
    console.log('║   → And more...')
    console.log('╚════════════════════════════════════════════════════════════════')

    set({
      isLoading: true,
      error: null,
      comparisonResult: null,
    })

    try {
      // Step 1: Fetch Component XML for both versions in parallel
      console.log('')
      console.log('📥 Step 1: Fetching component XML for both versions in parallel...')
      console.log('   Calling getComponentOverrides(' + componentId + ', ' + sourceVersion + ')')
      console.log('   Calling getComponentOverrides(' + componentId + ', ' + targetVersion + ')')

      const [sourceOverrides, targetOverrides] = await Promise.all([
        ComponentExtensionsService.getComponentOverrides(
          componentId,
          sourceVersion
        ),
        ComponentExtensionsService.getComponentOverrides(
          componentId,
          targetVersion
        ),
      ])

      console.log('')
      console.log('✅ Step 1 Complete: Component XML fetched')
      console.log('   Source Overrides:')
      console.log('      • Has Overrides:', !!sourceOverrides)
      if (sourceOverrides) {
        console.log('      • Connections:', sourceOverrides.Connections?.ConnectionOverride?.length || 0)
        console.log('      • Extensions/ObjectDefs:', sourceOverrides.Extensions?.ObjectDefinitions?.objectDefinition?.length || 0)
        console.log('      • Process Properties:', sourceOverrides.DefinedProcessPropertyOverrides?.OverrideableDefinedProcessPropertyComponent?.length || 0)
        console.log('      • Available Sections:', Object.keys(sourceOverrides).join(', '))
      }
      console.log('   Target Overrides:')
      console.log('      • Has Overrides:', !!targetOverrides)
      if (targetOverrides) {
        console.log('      • Connections:', targetOverrides.Connections?.ConnectionOverride?.length || 0)
        console.log('      • Extensions/ObjectDefs:', targetOverrides.Extensions?.ObjectDefinitions?.objectDefinition?.length || 0)
        console.log('      • Process Properties:', targetOverrides.DefinedProcessPropertyOverrides?.OverrideableDefinedProcessPropertyComponent?.length || 0)
        console.log('      • Available Sections:', Object.keys(targetOverrides).join(', '))
      }

      // Step 2: Compare ALL overrides (not just extensions)
      console.log('')
      console.log('🔍 Step 2: Comparing ALL overrides between source and target...')
      console.log('   This includes: Connections, Extensions, Process Properties, and more')
      const extensions = await ComponentExtensionsService.compareOverrides(
        sourceOverrides,
        targetOverrides
      )

      console.log('✅ Step 2 Complete: All overrides compared')
      console.log('   Total overrides found:', extensions.length)
      console.log('   Breakdown by type:')
      console.log('      • Connections:  ', extensions.filter((e: ExtensionComparison) => e.overrideType === 'Connection').length)
      console.log('      • Extensions:   ', extensions.filter((e: ExtensionComparison) => e.overrideType === 'Extension').length)
      console.log('      • Properties:   ', extensions.filter((e: ExtensionComparison) => e.overrideType === 'Property').length)
      console.log('      • Other:        ', extensions.filter((e: ExtensionComparison) => e.overrideType === 'Other').length)

      // Step 3: Calculate summary
      console.log('')
      console.log('📊 Step 3: Calculating summary statistics...')
      const summary = {
        total: extensions.length,
        added: extensions.filter((e: ExtensionComparison) => e.status === 'added').length,
        modified: extensions.filter((e: ExtensionComparison) => e.status === 'modified').length,
        removed: extensions.filter((e: ExtensionComparison) => e.status === 'removed').length,
        unchanged: extensions.filter((e: ExtensionComparison) => e.status === 'unchanged').length,
        notEnabled: extensions.filter((e: ExtensionComparison) => e.status === 'notEnabled').length,
      }

      console.log('✅ Step 3 Complete: Summary calculated')
      console.log('   📈 Summary Statistics:')
      console.log('      • Total:       ', summary.total)
      console.log('      • Added:       ', summary.added)
      console.log('      • Modified:    ', summary.modified)
      console.log('      • Removed:     ', summary.removed)
      console.log('      • Unchanged:   ', summary.unchanged)
      console.log('      • Not Enabled: ', summary.notEnabled)

      // Step 4: Create comparison result
      console.log('')
      console.log('💾 Step 4: Creating comparison result object...')
      const comparisonResult: ExtensionComparisonResult = {
        componentId,
        componentName,
        sourceVersion,
        targetVersion,
        extensions,
        summary,
        timestamp: new Date().toISOString(),
      }

      console.log('✅ Step 4 Complete: Comparison result created')

      set({
        comparisonResult,
        isLoading: false,
        error: null,
      })

      console.log('')
      console.log('╔════════════════════════════════════════════════════════════════')
      console.log('║ ✅ OVERRIDE COMPARISON COMPLETE ✅')
      console.log('╠════════════════════════════════════════════════════════════════')
      console.log('║ Component:      ', componentName)
      console.log('║ Component ID:   ', componentId)
      console.log('║ Compared:       v' + targetVersion + ' → v' + sourceVersion)
      console.log('║ Total Overrides:', summary.total)
      console.log('║   • Added:       ', summary.added)
      console.log('║   • Modified:    ', summary.modified)
      console.log('║   • Removed:     ', summary.removed)
      console.log('║   • Unchanged:   ', summary.unchanged)
      console.log('║   • Not Enabled: ', summary.notEnabled)
      console.log('║')
      console.log('║ By Type:')
      console.log('║   • Connections: ', extensions.filter((e: ExtensionComparison) => e.overrideType === 'Connection').length)
      console.log('║   • Extensions:  ', extensions.filter((e: ExtensionComparison) => e.overrideType === 'Extension').length)
      console.log('║   • Properties:  ', extensions.filter((e: ExtensionComparison) => e.overrideType === 'Property').length)
      console.log('║   • Other:       ', extensions.filter((e: ExtensionComparison) => e.overrideType === 'Other').length)
      console.log('╚════════════════════════════════════════════════════════════════')
      console.log('')
    } catch (error) {
      console.error('!!! ERROR in fetchExtensionComparison !!!')
      console.error('Error type:', typeof error)
      console.error('Error:', error)
      console.error(
        'Error message:',
        error instanceof Error ? error.message : String(error)
      )

      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Failed to fetch extension comparison'

      set({
        error: errorMessage,
        isLoading: false,
      })

      console.error('Error state has been set')
    }
  },

  // Clear comparison
  clearComparison: () => {
    set({
      comparisonResult: null,
      error: null,
    })
  },

  // Reset entire store
  reset: () => {
    set({
      comparisonResult: null,
      isLoading: false,
      error: null,
    })
  },
}))
