import { useEffect, useRef } from 'react'
import { playSound } from '../audio/player.ts'
import { Board } from '../render/board.ts'
import type { GameView } from '../rules/types.ts'
import { act, useGame } from '../store/gameStore.ts'
import { highlightsOf, hold, isMyTurn, tap, useTable } from './table.ts'
import { useFreshSignals } from './useFreshSignals.ts'
import { usePlayers } from './usePlayers.ts'

export const BoardView = ({ view }: { view: GameView }) => {
  const host = useRef<HTMLDivElement>(null)
  const board = useRef<Board | null>(null)
  const table = useTable()
  const players = usePlayers()
  const colors = players.map((player) => player.color).join()

  useEffect(() => {
    const created = new Board(host.current!)
    board.current = created
    created.stage.onTap = (id) => {
      const { view: shown, rolling } = useGame.getState()
      if (!shown || rolling) return
      const before = useTable.getState()
      const after = tap(shown, before, id)
      if (after.draft.length > before.draft.length || after.selected !== before.selected) playSound('place')
      useTable.setState(after)
      act({ kind: 'active' })
    }
    created.stage.onHold = (id) => {
      const { view: shown } = useGame.getState()
      if (!shown) return
      if (!isMyTurn(shown) || shown.phase !== 'reinforce') return act({ kind: 'ping', territory: id })
      playSound('place')
      useTable.setState(hold(shown, useTable.getState(), id))
    }
    return () => {
      board.current = null
      created.dispose()
    }
  }, [])

  useEffect(() => {
    const colorOf = colors.split(',').map(Number)
    board.current?.update({
      colors: view.owner.map((player) => colorOf[player]),
      armies: view.armies,
      capitals: view.capitals,
      ...highlightsOf(view, table),
    })
  }, [view, table, colors])

  useFreshSignals((signal) => {
    if (signal.kind !== 'ping') return
    playSound('message')
    board.current?.ping(signal.territory, players.find((player) => player.id === signal.from)?.color ?? 2)
  })

  return <div className="board" ref={host} />
}
