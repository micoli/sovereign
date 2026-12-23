import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n/language.ts'
import { readLocal, writeLocal } from '../net/storage.ts'
import type { GameView } from '../rules/types.ts'
import { useGame } from '../store/gameStore.ts'
import { Banner } from './Banner.tsx'
import { BoardView } from './BoardView.tsx'
import { Dock } from './Dock.tsx'
import { EndScreen } from './EndScreen.tsx'
import { Hand } from './Hand.tsx'
import { Key } from './Key.tsx'
import { Panel } from './Panel.tsx'
import { RoundBadge } from './RoundBadge.tsx'
import { TokenBar } from './TokenBar.tsx'
import { EMPTY_TABLE, openDrawer, settle, useTable } from './table.ts'
import { useGameSounds } from './useGameSounds.ts'
import { useShortcuts } from './useShortcuts.ts'

const HELP_SEEN = 'helpSeen'

export const Game = ({ view }: { view: GameView }) => {
  const { t } = useI18n()
  const paused = useGame((state) => state.live?.paused ?? false)
  const controls = useGame((state) => state.connection?.session.controls)
  const [hidden, setHidden] = useState(false)
  const before = useRef<GameView | null>(null)
  useGameSounds()
  useShortcuts()

  useEffect(() => {
    useTable.setState(settle(before.current, view, useTable.getState()))
    before.current = view
  }, [view])

  useEffect(() => {
    if (!readLocal(HELP_SEEN)) openDrawer('help')
    writeLocal(HELP_SEEN, '1')
    return () => useTable.setState(EMPTY_TABLE)
  }, [])

  const ended = view.phase === 'ended'
  return (
    <main className="game">
      <TokenBar view={view} />
      <div className="table">
        <BoardView view={view} />
        <RoundBadge view={view} />
        <Dock view={view} />
        <Banner view={view} />
        {paused && (
          <div className="paused">
            <h1>{t.game.paused}</h1>
            <Key tone="red" onClick={() => controls?.pause(false)}>
              {t.menu.resume}
            </Key>
          </div>
        )}
      </div>
      {view.self !== null && !ended && (
        <aside className="hand-column">
          <Hand view={view} />
        </aside>
      )}
      {ended ? (
        <section className="panel">
          <div className="keys single">
            <Key tone="red" onClick={() => setHidden(false)}>
              {t.end.results}
            </Key>
          </div>
        </section>
      ) : (
        <Panel view={view} />
      )}
      {ended && !hidden && <EndScreen view={view} onHide={() => setHidden(true)} />}
    </main>
  )
}
