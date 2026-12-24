import { HOST_GRACE_MS, LocalHub, type SavedGame, type SessionState } from '@micoli/p2p-game'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GameProtocol } from '../match/protocol.ts'
import type { Snapshot } from '../match/types.ts'
import { behindSuccessor } from './epoch.ts'
import { GameSession } from './gameSession.ts'

const TICK_MS = 100

const ticks = vi.hoisted(() => new Set<() => void>())

vi.mock('@micoli/p2p-game/ticker', () => ({
  startTicker: (_: number, onTick: () => void) => {
    ticks.add(onTick)
    return () => ticks.delete(onTick)
  },
}))

// The real packing streams through gzip outside the fake timers.
vi.mock('@micoli/p2p-game/replicaPacking', () => ({
  packReplica: async (replica: unknown) => JSON.stringify(replica),
  unpackReplica: async (packed: string) => JSON.parse(packed),
}))

const settle = async (rounds = 10) => {
  for (let i = 0; i < rounds; i++) {
    await vi.advanceTimersByTimeAsync(TICK_MS)
    for (const tick of ticks) tick()
  }
  await vi.advanceTimersByTimeAsync(1)
}

type Hub = LocalHub<GameProtocol>

const sit = (hub: Hub, peer: string, name: string, role: 'host' | 'guest' | SavedGame<GameProtocol>) => {
  const arrival = { name, token: `${name}-token` }
  const saved: { current: SavedGame<GameProtocol> | null } = { current: null }
  const persist = (replica: SavedGame<GameProtocol>['replica'], selfId: string) => {
    saved.current = { replica: structuredClone(replica), selfId, savedAt: 0 }
  }
  const transport = hub.connect(peer)
  const session =
    role === 'host'
      ? GameSession.host(transport, arrival, persist)
      : role === 'guest'
        ? GameSession.join(transport, arrival, persist)
        : GameSession.resume(transport, arrival, role, persist)
  const state: { current: SessionState<Snapshot> } = { current: { snapshot: null, error: null } }
  session.subscribe((next) => {
    state.current = next
  })
  return { session, state, saved }
}

const table = async () => {
  const hub: Hub = new LocalHub()
  const host = sit(hub, 'h', 'Host', 'host')
  const ann = sit(hub, 'a', 'Ann', 'guest')
  const bob = sit(hub, 'b', 'Bob', 'guest')
  await settle()
  ann.session.act({ kind: 'ready', ready: true })
  bob.session.act({ kind: 'ready', ready: true })
  await settle()
  host.session.controls!.start()
  await settle()
  return { hub, host, ann, bob }
}

describe('game sessions', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => {
    ticks.clear()
    vi.useRealTimers()
  })

  it('share one game, each player with their own secrets', async () => {
    const { host, ann } = await table()
    const own = ann.state.current.snapshot!.view!
    ann.session.act({ kind: 'game', action: { type: 'capital', territory: own.owner.indexOf(own.self!) } })
    await settle()
    expect(ann.state.current.snapshot!.view!.capitals[own.self!]).not.toBeNull()
    expect(host.state.current.snapshot!.view!.capitals[own.self!]).toBeNull()
    expect(host.state.current.snapshot!.view!.chosen[own.self!]).toBe(true)
  })

  it('give their seat back to those who return, even from another device', async () => {
    const { hub, ann } = await table()
    const { selfId } = ann.state.current.snapshot!
    hub.disconnect('a')
    await settle()
    const again = sit(hub, 'a2', 'Ann', 'guest')
    await settle()
    expect(again.state.current.snapshot).toMatchObject({ selfId })
    expect(again.state.current.snapshot!.seats).toHaveLength(3)
  })

  it('go on with a new host when the first disappears, and take it back as a guest', async () => {
    const { hub, host, ann, bob } = await table()
    const board = host.state.current.snapshot!.view!.owner
    hub.disconnect('h')
    await settle()
    expect(ann.state.current.error).toBe('hostAway')
    await vi.advanceTimersByTimeAsync(HOST_GRACE_MS)
    await settle(40)
    expect([ann, bob].filter(({ session }) => session.hosting)).toHaveLength(1)
    const heir = ann.session.hosting ? ann : bob
    expect(heir.session.controls).toBeDefined()
    expect(bob.state.current).toMatchObject({ error: null })
    expect(bob.state.current.snapshot!.view!.owner).toEqual(board)
    expect(bob.state.current.snapshot!.host).toBe(heir.state.current.snapshot!.selfId)

    hub.reconnect('h')
    await settle(40)
    expect(host.session.hosting).toBe(false)
    expect(host.state.current.snapshot).toMatchObject({ selfId: 'host' })
    expect(heir.state.current.snapshot!.seats.every((seat) => seat.connected)).toBe(true)
  })

  it('leave the game to the successor when the first host resumes without having found it', async () => {
    const { hub, host, ann, bob } = await table()
    await settle(20)
    const kept = host.saved.current!
    hub.disconnect('h')
    await settle()
    await vi.advanceTimersByTimeAsync(HOST_GRACE_MS)
    await settle(40)
    const heir = ann.session.hosting ? ann : bob
    const back = sit(hub, 'h2', 'Host', behindSuccessor(kept))
    await settle(40)
    expect(back.session.hosting).toBe(false)
    expect(heir.session.hosting).toBe(true)
    expect(back.state.current.snapshot).toMatchObject({ selfId: 'host' })
  })

  it('go on with a host back late when nobody took over', async () => {
    const { hub, host, bob } = await table()
    await settle(20)
    const kept = host.saved.current!
    hub.disconnect('h')
    hub.disconnect('a')
    await settle()
    const back = sit(hub, 'h2', 'Host', behindSuccessor(kept))
    await settle(40)
    expect(back.session.hosting).toBe(true)
    expect(bob.state.current.error).toBeNull()
  })

  it('resume from the save of the host', async () => {
    const { hub, host, bob } = await table()
    await settle(20)
    const kept = host.saved.current!
    hub.disconnect('h')
    hub.disconnect('a')
    await settle()
    const back = sit(hub, 'h2', 'Host', { ...kept, replica: { ...kept.replica, epoch: kept.replica.epoch + 1 } })
    await settle(40)
    expect(back.session.hosting).toBe(true)
    expect(bob.state.current.error).toBeNull()
    expect(bob.state.current.snapshot!.view!.owner).toEqual(kept.replica.game.game!.owner)
  })
})
