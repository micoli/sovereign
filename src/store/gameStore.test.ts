import { expect, it, vi } from 'vitest'
import { play, useGame } from './gameStore.ts'

vi.mock('../net/connect.ts', () => ({}))

it('sends one assault for a double tap, and the next one once the host has answered', () => {
  const act = vi.fn()
  const seen = (eventId: number) => useGame.setState({ live: { view: { eventId } } as never })
  useGame.setState({ connection: { session: { act } } as never })
  const assault = { type: 'assault', from: 0, to: 1, total: false } as const
  seen(4)
  play(assault)
  play(assault)
  expect(act).toHaveBeenCalledTimes(1)
  play({ type: 'end' })
  expect(act).toHaveBeenCalledTimes(2)
  seen(5)
  play(assault)
  expect(act).toHaveBeenCalledTimes(3)
})
