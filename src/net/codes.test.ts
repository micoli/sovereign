import { describe, expect, it, vi } from 'vitest'
import { generateCode, inviteLink, isCode, parseJoin, resumeLink } from './codes.ts'

vi.stubGlobal('location', { origin: 'https://example.org' })

describe('game codes', () => {
  it('are readable and recognised', () => {
    expect(isCode(generateCode())).toBe(true)
    expect(isCode('AB0DE')).toBe(false)
  })

  it('are read from a code, an invitation or a resume link', () => {
    expect(parseJoin(' abcde ')).toEqual({ code: 'ABCDE', token: null })
    expect(parseJoin(inviteLink('ABCDE'))).toEqual({ code: 'ABCDE', token: null })
    expect(parseJoin(resumeLink('ABCDE', 'secret'))).toEqual({ code: 'ABCDE', token: 'secret' })
    expect(parseJoin('https://example.org/?join=nope')).toBeNull()
    expect(parseJoin('hello')).toBeNull()
  })
})
