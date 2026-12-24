import { useEffect, useRef, useState } from 'react'
import { playSound } from '../audio/player.ts'
import type { GameMap } from '../content/maps/types.ts'
import { useI18n } from '../i18n/language.ts'
import { Board } from '../render/board.ts'
import { loadModels, type Models } from '../render/models.ts'
import type { GameView } from '../rules/types.ts'
import { act, useGame } from '../store/gameStore.ts'
import { highlightsOf, hold, isMyTurn, tap, useTable } from './table.ts'
import { useFreshSignals } from './useFreshSignals.ts'
import { useMap } from './useMap.ts'
import { usePlayers } from './usePlayers.ts'

// Null when the device cannot draw in 3D.
const openBoard = (host: HTMLElement, models: Models, map: GameMap) => {
  try {
    return new Board(host, models, map)
  } catch {
    return null
  }
}

export const BoardView = ({ view }: { view: GameView }) => {
  const { t } = useI18n()
  const [models, setModels] = useState<Models | null>(null)
  const [failed, setFailed] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const board = useRef<Board | null>(null)
  const map = useMap()
  const table = useTable()
  const players = usePlayers()
  const colors = players.map((player) => player.color).join()

  useEffect(() => {
    loadModels().then(setModels, () => setFailed(true))
  }, [])

  useEffect(() => {
    if (!models) return
    const created = openBoard(host.current!, models, map)
    if (!created) return setFailed(true)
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
  }, [models, map])

  useEffect(() => {
    if (!models) return
    const colorOf = colors.split(',').map(Number)
    board.current?.update({
      colors: view.owner.map((player) => colorOf[player]),
      armies: view.armies,
      capitals: view.capitals,
      ...highlightsOf(view, table),
    })
  }, [view, table, colors, models, map])

  useFreshSignals((signal) => {
    if (signal.kind !== 'ping') return
    playSound('message')
    board.current?.ping(signal.territory, players.find((player) => player.id === signal.from)?.color ?? 2)
  })

  return (
    <div className="board" ref={host}>
      {failed && <p>{t.game.noBoard}</p>}
    </div>
  )
}
