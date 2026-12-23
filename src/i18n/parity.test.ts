import { describe, expect, it } from 'vitest'
import { en } from './en.ts'
import { fr } from './fr.ts'

const keysOf = (value: unknown, path = ''): string[] => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return [path]
  return Object.entries(value).flatMap(([key, child]) => keysOf(child, path ? `${path}.${key}` : key))
}

describe('dictionaries', () => {
  it('have the same keys in both languages, including the maps looked up by name', () => {
    expect(keysOf(en).sort()).toEqual(keysOf(fr).sort())
  })
})
