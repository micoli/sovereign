import { beforeEach, expect, it, vi } from 'vitest'
import { adoptLastSeat, rememberSeat, tokenFor } from './seat.ts'

const memory = () => {
  const values = new Map<string, string>()
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => void values.set(key, value) }
}

const openTab = () => vi.stubGlobal('sessionStorage', memory())

let held: Set<string>

beforeEach(() => {
  held = new Set()
  vi.stubGlobal('localStorage', memory())
  vi.stubGlobal('navigator', {
    locks: {
      request: async (name: string, _: unknown, run: (lock: object | null) => unknown) => {
        const free = !held.has(name)
        held.add(name)
        return run(free ? {} : null)
      },
    },
  })
  openTab()
})

const play = () => {
  const token = tokenFor('ABCDE')
  rememberSeat({ code: 'ABCDE', token })
  return token
}

it('gives its seat back to a player who closed the tab', async () => {
  const token = play()
  held.clear()
  openTab()
  await adoptLastSeat()
  expect(tokenFor('ABCDE')).toBe(token)
  expect(tokenFor('FGHJK')).not.toBe(token)
})

it('makes another player of a second tab', async () => {
  const token = play()
  openTab()
  await adoptLastSeat()
  expect(tokenFor('ABCDE')).not.toBe(token)
})
