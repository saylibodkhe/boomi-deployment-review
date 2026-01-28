import { create } from 'zustand'
import { CodeSmellAnalysisResult } from '@/types/code-smells'
import { CodeSmellAnalysis } from '@/services/boomi/code-smell-analysis'
import { useComponentMetadataStore } from './componentMetadataStore'
import { ManifestService } from '@/services/boomi/manifest'

interface CodeSmellState {
  // Data
  analysisResult: CodeSmellAnalysisResult | null

  // Loading states
  isLoading: boolean
  progress: { current: number; total: number } | null

  // Error state
  error: string | null

  // Actions
  analyzePackage: (
    packageId: string,
    packageVersion: number
  ) => Promise<void>
  clearAnalysis: () => void
  reset: () => void
}

export const useCodeSmellStore = create<CodeSmellState>((set) => ({
  // Initial state
  analysisResult: null,
  isLoading: false,
  progress: null,
  error: null,

  /**
   * Analyze all components in a package by fetching the manifest
   */
  analyzePackage: async (packageId, packageVersion) => {
    console.log('╔════════════════════════════════════════════════════════════════')
    console.log('║ === STARTING CODE SMELL ANALYSIS ===')
    console.log('╠════════════════════════════════════════════════════════════════')
    console.log('║ Package ID:      ', packageId)
    console.log('║ Package Version: ', packageVersion)
    console.log('╚════════════════════════════════════════════════════════════════')

    set({
      isLoading: true,
      error: null,
      progress: null,
      analysisResult: null
    })

    try {
      // Step 1: Fetch the package manifest to get all components
      console.log('[CodeSmellStore] Fetching package manifest...')
      const manifest = await ManifestService.get(packageId)

      if (!manifest || !manifest.componentInfo || manifest.componentInfo.length === 0) {
        throw new Error('No components found in package manifest')
      }

      console.log(`[CodeSmellStore] Found ${manifest.componentInfo.length} components in manifest`)

      // Step 2: Get component metadata for all components
      const metadataStore = useComponentMetadataStore.getState()
      const componentsToAnalyze = manifest.componentInfo.map(compInfo => {
        // Find metadata for this component
        const metadata = metadataStore.componentsMap[compInfo.id]

        return {
          componentId: compInfo.id,
          componentName: metadata?.name || compInfo.id,
          componentType: metadata?.type || 'Unknown',
          version: compInfo.version
        }
      })

      console.log(`[CodeSmellStore] Prepared ${componentsToAnalyze.length} components for analysis`)

      // Step 3: Analyze with progress callback
      const onProgress = (current: number, total: number) => {
        set({ progress: { current, total } })
      }

      const result = await CodeSmellAnalysis.analyzePackage(
        componentsToAnalyze,
        packageId,
        `Package ${packageVersion}`,
        packageVersion,
        onProgress
      )

      console.log('✅ Analysis complete!')
      console.log('   Total components:    ', result.summary.totalComponents)
      console.log('   With violations:     ', result.summary.componentsWithViolations)
      console.log('   Total violations:    ', result.summary.totalViolations)
      console.log('   Bugs:                ', result.summary.violationsByType.bugs)
      console.log('   Code Smells:         ', result.summary.violationsByType.codeSmells)

      set({
        analysisResult: result,
        isLoading: false,
        progress: null,
        error: null
      })

    } catch (error) {
      console.error('❌ Analysis failed:', error)

      const errorMessage = error instanceof Error
        ? error.message
        : 'Failed to analyze package'

      set({
        error: errorMessage,
        isLoading: false,
        progress: null
      })
    }
  },

  /**
   * Clear analysis results
   */
  clearAnalysis: () => {
    set({
      analysisResult: null,
      error: null,
      progress: null
    })
  },

  /**
   * Reset entire store
   */
  reset: () => {
    set({
      analysisResult: null,
      isLoading: false,
      progress: null,
      error: null
    })
  }
}))
