import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/language.ts'
import type { GameView } from '../rules/types.ts'
import { useGame } from '../store/gameStore.ts'
import { Icon } from './Icon.tsx'
import { type Drawer, openDrawer, useDrawer } from './table.ts'

// Round buttons over the board, opening the drawers.
export const Dock = ({ view }: { view: GameView }) => {
  const { t } = useI18n()
  const { drawer } = useDrawer()
  const online = useGame((state) => state.connection?.code != null)
  const last = useGame((state) => state.live?.chat.at(-1)?.id ?? 0)
  const [read, setRead] = useState(last)
  useEffect(() => {
    if (drawer === 'chat') setRead(last)
  }, [drawer, last])
  const buttons: { drawer: Extract<Drawer, 'menu' | 'chat' | 'scores' | 'decrees'>; label: string; badge?: string | number }[] = [
    { drawer: 'menu', label: t.menu.title },
    ...(online ? [{ drawer: 'chat' as const, label: t.chat.title, badge: last > read ? '•' : undefined }] : []),
    { drawer: 'scores', label: t.scores.title },
    ...(view.self === null ? [] : [{ drawer: 'decrees' as const, label: t.decrees.title, badge: view.hand.length || undefined }]),
  ]
  return (
    <nav className="dock">
      {buttons.map(({ drawer: name, label, badge }) => (
        <button
          key={name}
          type="button"
          className={`round-key dock-${name}`}
          aria-label={label}
          title={label}
          onClick={() => openDrawer(drawer === name ? null : name)}
        >
          <Icon name={name} />
          {badge && <b>{badge}</b>}
        </button>
      ))}
    </nav>
  )
}
