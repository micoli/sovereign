import { create } from 'zustand'
import type { BoardState } from '../render/board.ts'
import { currentPlayer } from '../rules/engine.ts'
import { reachable, targetsOf } from '../rules/standing.ts'
import type { GameView } from '../rules/types.ts'

export type Drawer = 'decrees' | 'scores' | 'chat' | 'menu' | 'invite' | 'help'

// What the player is preparing on the board, before anything is sent to the host.
export interface Table {
  selected: number | null
  target: number | null
  transferring: boolean
  // Territories in the order in which armies were placed, to undo them one by one; after a conquest, one entry per army moving in.
  draft: number[]
}

export const EMPTY_TABLE: Table = { selected: null, target: null, transferring: false, draft: [] }

export const useTable = create<Table>(() => EMPTY_TABLE)
export const useDrawer = create<{ drawer: Drawer | null }>(() => ({ drawer: null }))
export const openDrawer = (drawer: Drawer | null) => useDrawer.setState({ drawer })

export const isMyTurn = (view: GameView) =>
  view.self !== null && view.alive[view.self] && view.phase !== 'ended' && (view.phase === 'capitals' || currentPlayer(view) === view.self)

export const draftOf = (draft: readonly number[]) => {
  const placements: Record<number, number> = {}
  draft.forEach((id) => {
    placements[id] = (placements[id] ?? 0) + 1
  })
  return placements
}

export const canAttackFrom = (view: GameView, id: number) =>
  view.owner[id] === view.self && view.armies[id] > 1 && targetsOf(view.owner, id).length > 0

const canLeave = (view: GameView, id: number) =>
  view.owner[id] === view.self && view.armies[id] > 1 && (targetsOf(view.owner, id).length > 0 || reachable(view.owner, id).length > 0)

export const tap = (view: GameView, table: Table, id: number | null): Table => {
  if (!isMyTurn(view)) return EMPTY_TABLE
  const mine = id !== null && view.owner[id] === view.self
  if (view.phase === 'capitals') return { ...EMPTY_TABLE, selected: mine ? id : table.selected }
  if (view.phase === 'reinforce') {
    if (!mine || view.handSizes[view.self!] >= 5 || table.draft.length >= view.reserve) return table
    return { ...table, draft: [...table.draft, id] }
  }
  if (view.phase !== 'assault') return table
  const { selected, transferring } = table
  if (id === null || id === selected) return EMPTY_TABLE
  if (selected !== null && transferring) return reachable(view.owner, selected).includes(id) ? { ...table, target: id } : table
  if (selected !== null && targetsOf(view.owner, selected).includes(id)) return { ...table, target: id }
  return canLeave(view, id) ? { ...EMPTY_TABLE, selected: id } : EMPTY_TABLE
}

// A long press places every army left.
export const hold = (view: GameView, table: Table, id: number): Table => {
  const left = view.reserve - table.draft.length
  const placed = tap(view, table, id)
  if (placed.draft.length === table.draft.length) return table
  return { ...table, draft: [...table.draft, ...Array.from({ length: left }, () => id)] }
}

type Highlights = Pick<BoardState, 'lifted' | 'ringed' | 'dimmed' | 'focus' | 'draft'>

export const highlightsOf = (view: GameView, { selected, target, transferring, draft }: Table): Highlights => {
  const base = { lifted: null, ringed: [], dimmed: false, focus: null, draft: draftOf(draft) }
  if (view.phase === 'advance' && view.advance && isMyTurn(view)) {
    const { from, to } = view.advance
    return { ...base, draft: { [from]: -draft.length, [to]: draft.length }, lifted: to, dimmed: true, focus: [from, to] }
  }
  if (selected === null) return base
  if (view.phase === 'capitals') return { ...base, lifted: selected }
  const options = transferring ? reachable(view.owner, selected) : targetsOf(view.owner, selected)
  const ringed = target === null ? options : [target]
  return { ...base, lifted: selected, ringed, dimmed: true, focus: transferring && target === null ? null : [selected, ...ringed] }
}

// Keeps what is still possible once the game moved on.
export const settle = (before: GameView | null, view: GameView, table: Table): Table => {
  if (!isMyTurn(view) || !before || before.phase === 'capitals') return view.phase === 'capitals' ? table : EMPTY_TABLE
  if (view.phase === 'reinforce') return before.phase === 'reinforce' && before.reserve === view.reserve ? table : EMPTY_TABLE
  if (view.phase !== 'assault') return EMPTY_TABLE
  if (before.phase === 'reinforce') return EMPTY_TABLE
  const moved = view.events.findLast((event) => event.type === 'advance')
  if (moved && moved.id > before.eventId) return canAttackFrom(view, moved.to) ? { ...EMPTY_TABLE, selected: moved.to } : EMPTY_TABLE
  if (table.selected !== null && !canLeave(view, table.selected)) return EMPTY_TABLE
  if (table.target !== null && !table.transferring && !canAttackFrom(view, table.selected!)) return { ...table, target: null }
  return table
}
