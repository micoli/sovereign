import { useI18n } from '../i18n/language.ts'
import type { GameView } from '../rules/types.ts'
import { useGame } from '../store/gameStore.ts'
import { Chat } from './Chat.tsx'
import { Hand } from './Hand.tsx'
import { Help } from './Help.tsx'
import { Invite } from './Invite.tsx'
import { Menu } from './Menu.tsx'
import { Scores } from './Scores.tsx'
import { Sheet } from './Sheet.tsx'
import { openDrawer, useDrawer } from './table.ts'

export const Drawers = ({ view }: { view: GameView | null }) => {
  const { t } = useI18n()
  const { drawer } = useDrawer()
  const connection = useGame((state) => state.connection)
  const hosting = useGame((state) => state.connection?.session.controls !== undefined)
  const close = () => openDrawer(null)
  if (drawer === null) return null
  if (drawer === 'menu') {
    return (
      <Sheet title={t.menu.title} onClose={close}>
        <Menu />
      </Sheet>
    )
  }
  if (drawer === 'chat') {
    return (
      <Sheet title={t.chat.title} onClose={close}>
        <Chat />
      </Sheet>
    )
  }
  if (drawer === 'help') {
    return (
      <Sheet title={t.help.title} onClose={close}>
        <Help onDone={close} />
      </Sheet>
    )
  }
  if (drawer === 'invite') {
    if (!connection?.code) return null
    return (
      <Sheet title={t.invite.title} onClose={close}>
        <Invite code={connection.code} token={hosting ? null : connection.token} />
      </Sheet>
    )
  }
  if (!view) return null
  return (
    <Sheet title={drawer === 'scores' ? t.scores.title : t.decrees.title} onClose={close}>
      {drawer === 'scores' ? <Scores view={view} /> : <Hand view={view} />}
    </Sheet>
  )
}
