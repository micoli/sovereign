import { lazy, Suspense } from 'react'
import { fill } from '../i18n/fill.ts'
import { useI18n } from '../i18n/language.ts'
import type { JoinTarget } from '../net/codes.ts'
import { useGame } from '../store/gameStore.ts'
import { Drawers } from './Drawers.tsx'
import { Home } from './Home.tsx'
import { Lobby } from './Lobby.tsx'
import { Notice } from './Notice.tsx'

// The board brings a whole 3D engine, which the first screens do without.
const Game = lazy(() => import('./Game.tsx').then((module) => ({ default: module.Game })))

export const App = ({ invitation }: { invitation: JoinTarget | null }) => {
  const { t } = useI18n()
  const { connection, live, view, error } = useGame()
  if (!connection) return <Home invitation={invitation} />
  if (error === 'full') return <Notice title={t.net.full} />
  if (error === 'replaced') return <Notice title={t.net.replaced} />
  if (error === 'hostLeft') return <Notice title={t.net.hostLeft} hint={t.net.hostLeftHint} />
  if (!live && connection.session.hosting) return null
  if (!live) return <Notice title={fill(t.net.connecting, { code: connection.code ?? '' })} hint={t.net.connectingHint} />
  return (
    <>
      {view ? (
        <Suspense>
          <Game view={view} />
        </Suspense>
      ) : (
        <Lobby live={live} />
      )}
      <Drawers view={view} />
      {error === 'hostAway' && <Notice title={t.net.hostAway} hint={t.net.hostAwayHint} />}
    </>
  )
}
