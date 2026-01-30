import { describe, it, expect } from 'vitest'
import { compareExtensions } from './component-extensions'
import type { ComponentExtensions, ExtensionObjectDefinition } from '@/types/extensions'

describe('compareExtensions', () => {
  describe('handling single profile vs array of profiles', () => {
    it('should handle a single profile object (not an array)', () => {
      // This simulates the XML parser returning a single object instead of array
      // when there's only one profile in the XML
      const sourceObjDef: ExtensionObjectDefinition = {
        '@id': 'obj-123',
        '@name': 'TestObject',
        '@connectorType': 'Database',
        profiles: {
          '@id': 'profile-1',
          '@name': 'Profile 1',
          '@type': 'request',
        } as any, // Single object, not an array
      }

      const source: ComponentExtensions = {
        objectDefinitions: [sourceObjDef],
        unusedMaps: [],
      }

      const target: ComponentExtensions = {
        objectDefinitions: [],
        unusedMaps: [],
      }

      // This should not throw "forEach is not a function"
      expect(() => compareExtensions(source, target)).not.toThrow()

      const result = compareExtensions(source, target)

      // Verify results
      expect(result).toHaveLength(1)
      expect(result[0].status).toBe('added')
      expect(result[0].objectDefinitionId).toBe('obj-123')
    })

    it('should handle an array of profiles', () => {
      // This is the normal case where profiles is an array
      const sourceObjDef: ExtensionObjectDefinition = {
        '@id': 'obj-123',
        '@name': 'TestObject',
        '@connectorType': 'Database',
        profiles: [
          {
            '@id': 'profile-1',
            '@name': 'Profile 1',
            '@type': 'request',
          },
          {
            '@id': 'profile-2',
            '@name': 'Profile 2',
            '@type': 'response',
          },
        ],
      }

      const source: ComponentExtensions = {
        objectDefinitions: [sourceObjDef],
        unusedMaps: [],
      }

      const target: ComponentExtensions = {
        objectDefinitions: [],
        unusedMaps: [],
      }

      // Should work fine with array
      expect(() => compareExtensions(source, target)).not.toThrow()

      const result = compareExtensions(source, target)

      // Verify results
      expect(result).toHaveLength(1)
      expect(result[0].status).toBe('added')
      expect(result[0].objectDefinitionId).toBe('obj-123')
    })

    it('should handle undefined profiles', () => {
      const sourceObjDef: ExtensionObjectDefinition = {
        '@id': 'obj-123',
        '@name': 'TestObject',
        '@connectorType': 'Database',
        // No profiles property
      }

      const source: ComponentExtensions = {
        objectDefinitions: [sourceObjDef],
        unusedMaps: [],
      }

      const target: ComponentExtensions = {
        objectDefinitions: [],
        unusedMaps: [],
      }

      // Should handle undefined profiles
      expect(() => compareExtensions(source, target)).not.toThrow()

      const result = compareExtensions(source, target)

      // Verify results
      expect(result).toHaveLength(1)
      expect(result[0].status).toBe('added')
    })

    it('should detect profile changes when comparing single profile object vs array', () => {
      // Source has a single profile object
      const sourceObjDef: ExtensionObjectDefinition = {
        '@id': 'obj-123',
        '@name': 'TestObject',
        '@connectorType': 'Database',
        profiles: {
          '@id': 'profile-1',
          '@name': 'Profile 1 Modified',
          '@type': 'request',
        } as any,
      }

      // Target has the same profile as an array
      const targetObjDef: ExtensionObjectDefinition = {
        '@id': 'obj-123',
        '@name': 'TestObject',
        '@connectorType': 'Database',
        profiles: [
          {
            '@id': 'profile-1',
            '@name': 'Profile 1',
            '@type': 'request',
          },
        ],
      }

      const source: ComponentExtensions = {
        objectDefinitions: [sourceObjDef],
        unusedMaps: [],
      }

      const target: ComponentExtensions = {
        objectDefinitions: [targetObjDef],
        unusedMaps: [],
      }

      // Should not throw
      expect(() => compareExtensions(source, target)).not.toThrow()

      const result = compareExtensions(source, target)

      // Verify results - should detect the name change
      expect(result).toHaveLength(1)
      expect(result[0].status).toBe('modified')
      expect(result[0].changes.length).toBeGreaterThan(0)

      // Check that the profile name change was detected
      const profileNameChange = result[0].changes.find(
        change => change.field.includes('Profile') && change.field.includes('name')
      )
      expect(profileNameChange).toBeDefined()
      expect(profileNameChange?.oldValue).toBe('Profile 1')
      expect(profileNameChange?.newValue).toBe('Profile 1 Modified')
    })

    it('should handle both source and target having single profile objects', () => {
      // Both have single profile objects (not arrays)
      const sourceObjDef: ExtensionObjectDefinition = {
        '@id': 'obj-123',
        '@name': 'TestObject',
        '@connectorType': 'Database',
        profiles: {
          '@id': 'profile-1',
          '@name': 'Profile 1',
          '@type': 'request',
        } as any,
      }

      const targetObjDef: ExtensionObjectDefinition = {
        '@id': 'obj-123',
        '@name': 'TestObject',
        '@connectorType': 'Database',
        profiles: {
          '@id': 'profile-1',
          '@name': 'Profile 1',
          '@type': 'request',
        } as any,
      }

      const source: ComponentExtensions = {
        objectDefinitions: [sourceObjDef],
        unusedMaps: [],
      }

      const target: ComponentExtensions = {
        objectDefinitions: [targetObjDef],
        unusedMaps: [],
      }

      // Should not throw
      expect(() => compareExtensions(source, target)).not.toThrow()

      const result = compareExtensions(source, target)

      // Verify results - should be unchanged since they're the same
      expect(result).toHaveLength(1)
      expect(result[0].status).toBe('unchanged')
      expect(result[0].changes).toHaveLength(0)
    })
  })
})
