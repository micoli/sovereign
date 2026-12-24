import type { HostGame } from '@micoli/p2p-game'
import { decide } from '../bots/bot.ts'
import { type BotProfile, DIFFICULTIES, TEMPERS } from '../bots/profile.ts'
import { isMapId } from '../content/maps/index.ts'
import { CAPITAL_SECONDS, MAX_PLAYERS, MIN_PLAYERS } from '../content/ruleset.ts'
import { applyAction, currentPlayer, expireTurn } from '../rules/engine.ts'
import { createGame } from '../rules/setup.ts'
import type { GameAction, GameEvent, GameState } from '../rules/types.ts'
import { viewFor } from '../rules/view.ts'
import {
  ASSAULT_SECONDS,
  AWAY_SECONDS,
  BOT_NAMES,
  BOT_STEP_SECONDS,
  CHAT_KEPT,
  CHAT_LENGTH,
  EMOTES,
  FAST_BOT_STEP_SECONDS,
  FAST_DICE,
  IDLE_TURNS,
  MAX_ROUNDS,
  MAX_SEATS,
  NAME_LENGTH,
  SIGNALS_KEPT,
  TOTAL_ASSAULT_SECONDS,
  TURN_SECONDS,
} from './constants.ts'
import type { GameProtocol } from './protocol.ts'
import type { Controls, MatchAction, MatchState, Seat, SeatView, Settings, Signal, Snapshot } from './types.ts'

const SUBSTITUTE: BotProfile = { difficulty: 'normal', temper: 'careful' }

const cleanName = (name: unknown) =>
  String(name ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NAME_LENGTH)
    .trimEnd()

const isColor = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) < MAX_PLAYERS

export const isAbsent = (seat: Seat) => !seat.bot && ((!seat.connected && seat.awayFor >= AWAY_SECONDS) || seat.idleTurns >= IDLE_TURNS)

export const diceSeconds = (event: Extract<GameEvent, { type: 'assault' }>, fast: boolean) =>
  (event.rolls > 1 ? TOTAL_ASSAULT_SECONDS : ASSAULT_SECONDS) * (fast ? FAST_DICE : 1)

const emptyState = (): MatchState => ({
  host: '',
  settings: { map: 'archipelago', maxRounds: null, turnSeconds: 60, fastBots: false },
  seats: [],
  players: [],
  game: null,
  paused: false,
  remaining: 0,
  hold: 0,
  pause: 0,
  launched: 0,
  acted: false,
  chat: [],
  signals: [],
  counter: 0,
})

// The lobby and the game that follows, as run by the host.
export class Match implements HostGame<GameProtocol> {
  revision = 0
  private state: MatchState
  private readonly random: () => number

  readonly controls: Controls = {
    start: () => this.start(),
    backToLobby: () => this.backToLobby(),
    addBot: (difficulty) => this.addBot(difficulty),
    setBot: (id, bot) => this.setBot(id, bot),
    removeSeat: (id) => this.removeSeat(id),
    configure: (changes) => this.configure(changes),
    pause: (paused) => this.setPaused(paused),
  }

  constructor(state: MatchState = emptyState(), random: () => number = Math.random) {
    this.state = state
    this.random = random
  }

  add(id: string, name: string): boolean {
    if (this.state.seats.length >= MAX_SEATS) return false
    let color = this.state.game ? null : this.freeColor()
    if (color === null && !this.state.game) color = this.takeBotPlace()
    this.state.seats.push({
      id,
      name: cleanName(name) || `#${this.state.seats.length + 1}`,
      color,
      bot: null,
      ready: false,
      connected: true,
      awayFor: 0,
      idleTurns: 0,
    })
    this.resumeTogether()
    this.touch()
    return true
  }

  has(id: string) {
    return this.seat(id) !== undefined
  }

  nameOf(id: string) {
    return this.seat(id)?.name
  }

  disconnect(id: string) {
    const seat = this.seat(id)
    if (!seat) return
    seat.connected = false
    seat.awayFor = 0
    this.state.paused = false
    this.touch()
  }

  reconnect(id: string) {
    const seat = this.seat(id)
    if (!seat) return
    seat.connected = true
    seat.awayFor = 0
    seat.idleTurns = 0
    this.resumeTogether()
    this.touch()
  }

  holdPlacesBut(id: string) {
    this.state.seats.forEach((seat) => {
      if (!seat.bot && seat.id !== id) this.disconnect(seat.id)
    })
  }

  claimHost(id: string) {
    this.state.host = id
    this.touch()
  }

  setInput() {}

  hearing() {
    return new Map<string, Map<string, number>>()
  }

  successor() {
    const candidates = this.state.seats.filter((seat) => !seat.bot && seat.connected && seat.id !== this.state.host)
    return (candidates.find((seat) => seat.color !== null) ?? candidates[0])?.id ?? null
  }

  save(): MatchState {
    return structuredClone(this.state)
  }

  act(id: string, action: MatchAction) {
    const seat = this.seat(id)
    if (!seat || typeof action !== 'object' || action === null) return
    if (seat.idleTurns > 0) {
      seat.idleTurns = 0
      this.touch()
    }
    if (action.kind === 'game') return this.play(this.state.players.indexOf(id), action.action)
    if (action.kind === 'chat') return this.say(seat, action.text)
    if (action.kind === 'emote') {
      if (EMOTES.includes(action.emote)) this.signal({ kind: 'emote', emote: action.emote }, id)
      return
    }
    if (action.kind === 'ping') {
      if (Number.isInteger(action.territory) && this.state.game?.owner[action.territory] !== undefined)
        this.signal({ kind: 'ping', territory: action.territory }, id)
      return
    }
    if (this.state.game) return
    if (action.kind === 'ready') seat.ready = action.ready === true
    if (action.kind === 'rename') seat.name = cleanName(action.name) || seat.name
    if (action.kind === 'color') this.recolor(seat, action.color)
    this.touch()
  }

  step(seconds: number) {
    this.countAbsences(seconds)
    const { game, paused } = this.state
    if (!game || paused || game.phase === 'ended') return
    if (this.state.hold > 0) {
      this.state.hold -= seconds
      return
    }
    if (this.state.settings.turnSeconds !== null) this.state.remaining -= seconds
    this.state.pause -= seconds
    if (this.state.pause <= 0) this.playBot(game)
    if (this.state.remaining <= 0 && this.state.game === game && this.state.settings.turnSeconds !== null)
      this.follow(expireTurn(game), true)
  }

  snapshotFor(id: string): Snapshot {
    const { host, settings, players, game, paused, remaining, chat, signals } = this.state
    const player = players.indexOf(id)
    const running = game !== null && game.phase !== 'ended' && settings.turnSeconds !== null
    return {
      selfId: id,
      host,
      settings,
      seats: this.state.seats.map(
        (seat): SeatView => ({
          id: seat.id,
          name: seat.name,
          color: seat.color,
          bot: seat.bot,
          ready: seat.ready,
          connected: seat.connected,
          absent: isAbsent(seat),
        }),
      ),
      players,
      view: game && viewFor(game, player < 0 ? null : player),
      paused,
      clock: running ? Math.max(0, Math.ceil(remaining)) : null,
      chat,
      signals,
    }
  }

  get canStart() {
    const seated = this.state.seats.filter((seat) => seat.color !== null && seat.connected)
    return !this.state.game && seated.length >= MIN_PLAYERS && seated.every((seat) => seat.bot || seat.ready || seat.id === this.state.host)
  }

  private seat(id: string) {
    return this.state.seats.find((seat) => seat.id === id)
  }

  private touch() {
    this.revision++
  }

  private freeColor() {
    for (let color = 0; color < MAX_PLAYERS; color++) if (!this.state.seats.some((seat) => seat.color === color)) return color
    return null
  }

  private takeBotPlace() {
    const bot = this.state.seats.findLast((seat) => seat.bot)
    if (!bot) return null
    this.state.seats = this.state.seats.filter((seat) => seat !== bot)
    return bot.color
  }

  private recolor(seat: Seat, color: unknown) {
    if (!isColor(color) || seat.color === null || this.state.seats.some((other) => other.color === color)) return
    seat.color = color
  }

  private say(seat: Seat, text: unknown) {
    const line = typeof text === 'string' ? text.trim().slice(0, CHAT_LENGTH) : ''
    if (!line) return
    this.state.chat = [...this.state.chat, { id: ++this.state.counter, from: seat.id, text: line }].slice(-CHAT_KEPT)
    this.touch()
  }

  private signal(content: { kind: 'emote'; emote: (typeof EMOTES)[number] } | { kind: 'ping'; territory: number }, from: string) {
    this.state.signals = [...this.state.signals, { ...content, id: ++this.state.counter, from } as Signal].slice(-SIGNALS_KEPT)
    this.touch()
  }

  private addBot(difficulty: BotProfile['difficulty']) {
    const color = this.freeColor()
    if (this.state.game || color === null) return
    const taken = new Set(this.state.seats.map((seat) => seat.name))
    const names = BOT_NAMES.filter((name) => !taken.has(name))
    const any = <T>(items: readonly T[]) => items[Math.floor(this.random() * items.length)]
    this.state.seats.push({
      id: `bot-${++this.state.counter}`,
      name: any(names),
      color,
      bot: { difficulty, temper: any(TEMPERS) },
      ready: true,
      connected: true,
      awayFor: 0,
      idleTurns: 0,
    })
    this.touch()
  }

  private setBot(id: string, bot: BotProfile) {
    const seat = this.seat(id)
    if (this.state.game || !seat?.bot || !DIFFICULTIES.includes(bot.difficulty) || !TEMPERS.includes(bot.temper)) return
    seat.bot = bot
    this.touch()
  }

  private removeSeat(id: string) {
    if (this.state.game || !this.seat(id)?.bot) return
    this.state.seats = this.state.seats.filter((seat) => seat.id !== id)
    this.seatSpectators()
    this.touch()
  }

  private seatSpectators() {
    const spectators = this.state.seats.filter((seat) => seat.color === null)
    spectators.forEach((seat) => {
      seat.color = this.freeColor() ?? (seat.connected ? this.takeBotPlace() : null)
    })
  }

  private configure(changes: Partial<Settings>) {
    const next = { ...this.state.settings, ...changes }
    if (!(TURN_SECONDS as readonly unknown[]).includes(next.turnSeconds)) return
    if (!(MAX_ROUNDS as readonly unknown[]).includes(next.maxRounds)) return
    if (next.map !== undefined && !isMapId(next.map)) return
    const { map, turnSeconds, maxRounds } = changes
    if (this.state.game && [map, turnSeconds, maxRounds].some((change) => change !== undefined)) return
    this.state.settings = next
    this.touch()
  }

  private get alone() {
    return this.state.seats.filter((seat) => !seat.bot && seat.connected).length <= 1
  }

  private resumeTogether() {
    if (!this.alone) this.state.paused = false
  }

  // Only someone playing alone may stop the clock.
  private setPaused(paused: boolean) {
    if (!this.state.game || (paused && !this.alone)) return
    this.state.paused = paused
    this.touch()
  }

  private start() {
    if (!this.canStart) return
    this.state.seats = this.state.seats.filter((seat) => seat.connected)
    const players = this.state.seats.filter((seat) => seat.color !== null).map((seat) => seat.id)
    const { map, maxRounds, turnSeconds } = this.state.settings
    const seed = Math.floor(this.random() * 2 ** 32)
    this.state.players = players
    this.state.game = createGame(seed, players.length, maxRounds ?? undefined, map)
    this.state.remaining = turnSeconds === null ? 0 : CAPITAL_SECONDS
    this.state.hold = 0
    this.state.pause = BOT_STEP_SECONDS
    this.state.launched = 0
    this.state.acted = false
    this.state.paused = false
    this.state.signals = []
    this.touch()
  }

  private backToLobby() {
    if (!this.state.game) return
    this.state.game = null
    this.state.players = []
    this.state.paused = false
    this.state.signals = []
    this.state.seats.forEach((seat) => {
      seat.ready = seat.bot !== null
      seat.idleTurns = 0
    })
    this.seatSpectators()
    this.touch()
  }

  private countAbsences(seconds: number) {
    const lost = this.state.seats.filter((seat) => !seat.connected && seat.awayFor < AWAY_SECONDS)
    lost.forEach((seat) => {
      seat.awayFor += seconds
      if (seat.awayFor >= AWAY_SECONDS) this.touch()
    })
    // Those who play keep their seat until the end of the game.
    const kept = this.state.seats.filter((seat) => seat.awayFor < AWAY_SECONDS || this.state.players.includes(seat.id))
    if (kept.length === this.state.seats.length) return
    this.state.seats = kept
    if (!this.state.game) this.seatSpectators()
  }

  private profileOf(player: number) {
    const seat = this.seat(this.state.players[player])
    if (!seat) return SUBSTITUTE
    return seat.bot ?? (isAbsent(seat) ? SUBSTITUTE : null)
  }

  private playBot(game: GameState) {
    const choosing = game.phase === 'capitals'
    const player = choosing ? game.capitals.findIndex((capital, i) => capital === null && this.profileOf(i) !== null) : currentPlayer(game)
    const profile = player < 0 ? null : this.profileOf(player)
    if (!profile) return
    this.state.pause = this.state.settings.fastBots || choosing ? FAST_BOT_STEP_SECONDS : BOT_STEP_SECONDS
    const action = decide(viewFor(game, player), profile, this.state.launched, this.random)
    if (action.type === 'assault') this.state.launched++
    const next = applyAction(game, player, action)
    this.follow(next ?? expireTurn(game), false)
  }

  private play(player: number, action: GameAction) {
    const { game, paused } = this.state
    if (player < 0 || !game || paused || typeof action !== 'object' || action === null) return
    const next = applyAction(game, player, action)
    if (!next) return
    if (game.phase !== 'capitals') this.state.acted = true
    this.follow(next, false)
  }

  // Moves on to the next state of the game, resetting what belongs to one turn when it is over.
  private follow(next: GameState, expired: boolean) {
    const game = this.state.game!
    this.state.game = next
    this.touch()
    next.events.forEach((event) => {
      if (event.id > game.eventId && event.type === 'assault') this.state.hold = diceSeconds(event, this.state.settings.fastBots)
    })
    if (next.phase === 'ended') return
    const same = next.phase !== 'capitals' && game.phase !== 'capitals' && next.turn === game.turn && next.round === game.round
    if (same || next.phase === 'capitals') return
    const seat = game.phase === 'capitals' ? undefined : this.seat(this.state.players[currentPlayer(game)])
    if (seat && !seat.bot && expired && !this.state.acted) seat.idleTurns++
    this.state.acted = false
    this.state.launched = 0
    this.state.remaining = this.state.settings.turnSeconds ?? 0
    this.state.pause = this.state.settings.fastBots ? FAST_BOT_STEP_SECONDS : BOT_STEP_SECONDS
  }
}
