import { describe, expect, it } from 'vitest'
import { currentPlayer } from '../rules/engine.ts'
import { territoriesOf } from '../rules/standing.ts'
import { Match } from './match.ts'

const seeded = (seed: number) => {
  let value = seed
  return () => {
    value = (value * 48271) % 2147483647
    return value / 2147483647
  }
}

const lobby = (seed = 7) => {
  const match = new Match(undefined, seeded(seed))
  match.add('host', 'Host')
  match.claimHost('host')
  return match
}

const run = (match: Match, seconds: number) => {
  for (let i = 0; i < seconds * 10; i++) match.step(0.1)
}

const viewOf = (match: Match, id = 'host') => match.snapshotFor(id).view!

const chooseCapital = (match: Match, id: string) => {
  const view = viewOf(match, id)
  match.act(id, { kind: 'game', action: { type: 'capital', territory: territoriesOf(view, view.self!)[0] } })
}

describe('lobby', () => {
  it('gives each player a colour, and a bot place to a late human', () => {
    const match = lobby()
    for (let i = 0; i < 9; i++) match.controls.addBot('normal')
    expect(match.snapshotFor('host').seats).toHaveLength(6)
    match.add('ann', '  Ann   of the very long name ')
    const { seats } = match.snapshotFor('host')
    expect(seats).toHaveLength(6)
    expect(new Set(seats.map((seat) => seat.color)).size).toBe(6)
    expect(seats.find((seat) => seat.id === 'ann')!.name).toBe('Ann of the very')
  })

  it('starts once every human is ready', () => {
    const match = lobby()
    expect(match.canStart).toBe(false)
    match.add('ann', 'Ann')
    expect(match.canStart).toBe(false)
    match.act('ann', { kind: 'ready', ready: true })
    match.controls.start()
    expect(viewOf(match).phase).toBe('capitals')
  })

  it('plays on the map chosen in the lobby, which no longer changes afterwards', () => {
    const match = lobby()
    match.controls.addBot('normal')
    match.controls.configure({ map: 'world' })
    match.controls.configure({ map: 'atlantis' as 'world' })
    match.controls.start()
    match.controls.configure({ map: 'crown' })
    expect(viewOf(match).map).toBe('world')
    expect(match.snapshotFor('host').settings.map).toBe('world')
  })

  it('goes on with a game saved before there was a choice of maps', () => {
    const match = lobby()
    match.controls.addBot('normal')
    match.controls.start()
    const { settings, game, ...rest } = match.save()
    const { map: _chosen, ...oldSettings } = settings
    const { map: _played, captures: _captures, ...oldGame } = game!
    const restored = new Match({ ...rest, settings: oldSettings, game: oldGame })
    restored.controls.configure({ fastBots: true })
    restored.disconnect('host')
    for (let i = 0; i < 90 && viewOf(restored).phase !== 'ended'; i++) run(restored, 60)
    expect(viewOf(restored).phase).toBe('ended')
  })

  it('refuses a colour already taken', () => {
    const match = lobby()
    match.add('ann', 'Ann')
    match.act('ann', { kind: 'color', color: 0 })
    expect(match.snapshotFor('ann').seats[1].color).toBe(1)
    match.act('ann', { kind: 'color', color: 4 })
    expect(match.snapshotFor('ann').seats[1].color).toBe(4)
  })

  it('frees the seat of a guest gone for too long', () => {
    const match = lobby()
    match.add('ann', 'Ann')
    match.disconnect('ann')
    run(match, 14)
    expect(match.has('ann')).toBe(true)
    run(match, 2)
    expect(match.has('ann')).toBe(false)
  })
})

describe('game', () => {
  const duel = () => {
    const match = lobby()
    match.add('ann', 'Ann')
    match.act('ann', { kind: 'ready', ready: true })
    match.controls.start()
    return match
  }

  const current = (match: Match) => match.snapshotFor('host').players[currentPlayer(viewOf(match))]

  it('draws the capitals when the time is up, then runs the clock of each turn', () => {
    const match = duel()
    expect(match.snapshotFor('host').clock).toBe(20)
    run(match, 21)
    expect(viewOf(match).phase).toBe('reinforce')
    expect(match.snapshotFor('host').clock).toBeGreaterThan(55)
  })

  it('hides the secrets of the others', () => {
    const match = duel()
    chooseCapital(match, 'host')
    expect(viewOf(match, 'ann').capitals).toEqual([null, null])
    expect(viewOf(match, 'ann').chosen).toEqual([true, false])
    expect(JSON.stringify(match.snapshotFor('ann'))).not.toContain('rng')
  })

  it('ignores a player acting out of turn or sending nonsense', () => {
    const match = duel()
    run(match, 21)
    const other = current(match) === 'host' ? 'ann' : 'host'
    const before = JSON.stringify(viewOf(match))
    match.act(other, { kind: 'game', action: { type: 'end' } })
    match.act(current(match), { kind: 'game', action: null } as never)
    match.act(current(match), null as never)
    match.act(current(match), { kind: 'game', action: { type: 'trade', symbols: ['a', 'b', 'c'] } } as never)
    expect(JSON.stringify(viewOf(match))).toBe(before)
  })

  it('lets a bot play for a human idle for two turns, until they are back', () => {
    const match = duel()
    run(match, 21)
    const idle = current(match)
    const absent = () => match.snapshotFor('host').seats.find((seat) => seat.id === idle)!.absent
    run(match, 121)
    expect(absent()).toBe(false)
    run(match, 121)
    expect(absent()).toBe(true)
    match.act(idle, { kind: 'active' })
    expect(absent()).toBe(false)
  })

  it('lets a bot play for a disconnected human after a while', () => {
    const match = duel()
    run(match, 21)
    const gone = current(match)
    match.disconnect(gone)
    run(match, 14)
    expect(current(match)).toBe(gone)
    run(match, 30)
    expect(current(match)).not.toBe(gone)
    match.reconnect(gone)
    expect(match.snapshotFor('host').seats.every((seat) => !seat.absent)).toBe(true)
  })

  it('pauses only for someone playing alone', () => {
    const together = duel()
    together.controls.pause(true)
    expect(together.snapshotFor('host').paused).toBe(false)
    const alone = lobby()
    alone.controls.addBot('normal')
    alone.controls.start()
    alone.controls.pause(true)
    run(alone, 30)
    expect(viewOf(alone).phase).toBe('capitals')
  })

  it('plays to the end when everybody is a bot or absent, then goes back to the lobby', () => {
    const match = lobby(3)
    for (let i = 0; i < 3; i++) match.controls.addBot('hard')
    match.controls.configure({ fastBots: true, turnSeconds: 30 })
    match.controls.start()
    match.disconnect('host')
    for (let i = 0; i < 60 && viewOf(match).phase !== 'ended'; i++) run(match, 60)
    expect(viewOf(match).phase).toBe('ended')
    expect(viewOf(match).winners.length).toBeGreaterThan(0)
    match.reconnect('host')
    match.controls.backToLobby()
    expect(match.snapshotFor('host').view).toBeNull()
    expect(match.canStart).toBe(true)
  })

  it('goes on after being saved and restored', () => {
    const match = duel()
    run(match, 25)
    const restored = new Match(match.save())
    expect(restored.snapshotFor('ann')).toEqual(match.snapshotFor('ann'))
  })

  it('seats a late arrival as a spectator, who plays the next game', () => {
    const match = duel()
    match.add('bob', 'Bob')
    expect(match.snapshotFor('bob').seats[2].color).toBeNull()
    expect(viewOf(match, 'bob').self).toBeNull()
    match.controls.backToLobby()
    expect(match.snapshotFor('bob').seats[2].color).toBe(2)
  })

  it('gives the place of a bot to a spectator for the next game', () => {
    const match = lobby()
    for (let i = 0; i < 5; i++) match.controls.addBot('normal')
    match.controls.start()
    match.add('bob', 'Bob')
    match.controls.backToLobby()
    const { seats } = match.snapshotFor('bob')
    expect(seats).toHaveLength(6)
    expect(seats.find((seat) => seat.id === 'bob')!.color).not.toBeNull()
  })

  it.each(['add', 'reconnect'] as const)('ends the pause when somebody comes: %s', (arrival) => {
    const match = duel()
    match.disconnect('ann')
    match.controls.pause(true)
    expect(match.snapshotFor('host').paused).toBe(true)
    if (arrival === 'add') match.add('bob', 'Bob')
    else match.reconnect('ann')
    expect(match.snapshotFor('host').paused).toBe(false)
  })

  it('stays paused when the only human comes back', () => {
    const match = lobby()
    match.controls.addBot('normal')
    match.controls.start()
    match.controls.pause(true)
    match.reconnect('host')
    expect(match.snapshotFor('host').paused).toBe(true)
  })

  it('forgets the spectators who left, but not the players', () => {
    const match = duel()
    match.add('bob', 'Bob')
    match.disconnect('bob')
    match.disconnect('ann')
    run(match, 16)
    expect(match.has('bob')).toBe(false)
    expect(match.has('ann')).toBe(true)
  })
})

describe('talk', () => {
  it('keeps short messages, known emotes and pings on the map', () => {
    const match = lobby()
    match.act('host', { kind: 'chat', text: '  hello  ' })
    match.act('host', { kind: 'chat', text: '   ' })
    match.act('host', { kind: 'chat', text: { length: 3 } } as never)
    match.act('host', { kind: 'emote', emote: 'bravo' })
    match.act('host', { kind: 'emote', emote: '<b>' } as never)
    match.act('host', { kind: 'ping', territory: 3 })
    const { chat, signals } = match.snapshotFor('host')
    expect(chat.map((line) => line.text)).toEqual(['hello'])
    expect(signals).toHaveLength(1)
  })

  it('refuses a ping outside the map', () => {
    const match = lobby()
    match.controls.addBot('normal')
    match.controls.start()
    for (const territory of ['length', '3', -1, 30, 1.5, null]) match.act('host', { kind: 'ping', territory } as never)
    expect(match.snapshotFor('host').signals).toEqual([])
    match.act('host', { kind: 'ping', territory: 3 })
    expect(match.snapshotFor('host').signals).toHaveLength(1)
  })
})
