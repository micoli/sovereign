import { beforeEach, expect, it, vi } from 'vitest'
import { hostGame, keeping, watchDemotion } from './connect.ts'
import { loadActive, rememberActive, savedGames } from './storage.ts'

vi.mock('@micoli/p2p-game', async (original) => ({
  ...(await original<object>()),
  createTrysteroTransport: () => ({}),
}))
vi.mock('./gameSession.ts', () => ({ GameSession: { host: () => ({ hosting: true, subscribe: () => () => {} }) } }))

const memory = () => {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  }
}

const replica = (game: object | null) => ({ game: { game } }) as never

beforeEach(() => {
  vi.restoreAllMocks()
  vi.stubGlobal('localStorage', memory())
  vi.stubGlobal('sessionStorage', memory())
  vi.spyOn(savedGames, 'save').mockResolvedValue()
  vi.spyOn(savedGames, 'clear').mockResolvedValue()
})

it('drops the save of a game given up for the lobby', () => {
  const persist = keeping('ABCDE')
  persist(replica({ phase: 'assault' }), 'host')
  expect(savedGames.clear).not.toHaveBeenCalled()
  persist(replica(null), 'host')
  expect(savedGames.clear).toHaveBeenCalledWith('ABCDE')
})

it('leaves an older save alone while a new lobby is open', () => {
  keeping('solo')(replica(null), 'host')
  expect(savedGames.clear).not.toHaveBeenCalled()
})

it('forgets neither the last hosted game nor comes back to a mere lobby', () => {
  localStorage.setItem('sovereign.hosted', 'ABCDE')
  rememberActive({ code: 'ABCDE', hosting: true })
  hostGame('Ann')
  expect(localStorage.getItem('sovereign.hosted')).toBe('ABCDE')
  expect(loadActive()).toBeNull()
})

it('comes back as a guest once replaced as the host', () => {
  let notify = () => {}
  const session = {
    hosting: true,
    subscribe: (listener: () => void) => {
      notify = listener
      return () => {}
    },
  }
  rememberActive({ code: 'ABCDE', hosting: true })
  watchDemotion('ABCDE', session as never)
  notify()
  expect(savedGames.clear).not.toHaveBeenCalled()
  session.hosting = false
  notify()
  expect(loadActive()).toEqual({ code: 'ABCDE', hosting: false })
  expect(savedGames.clear).toHaveBeenCalledWith('ABCDE')
})
