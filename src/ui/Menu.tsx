import { useI18n } from '../i18n/language.ts'
import { leave, useGame } from '../store/gameStore.ts'
import { ConfirmKey } from './ConfirmKey.tsx'
import { Key } from './Key.tsx'
import { Preferences } from './Preferences.tsx'
import { openDrawer } from './table.ts'

export const Menu = () => {
  const { t } = useI18n()
  const connection = useGame((state) => state.connection)
  const paused = useGame((state) => state.live?.paused ?? false)
  const alone = useGame((state) => state.live?.seats.filter((seat) => !seat.bot && seat.connected).length === 1)
  const controls = connection?.session.controls
  return (
    <div className="menu">
      {controls && alone && (
        <Key
          tone="red"
          onClick={() => {
            controls.pause(!paused)
            openDrawer(null)
          }}
        >
          {paused ? t.menu.resume : t.menu.pause}
        </Key>
      )}
      {connection?.code && <Key onClick={() => openDrawer('invite')}>{t.menu.invite}</Key>}
      <Key onClick={() => openDrawer('help')}>{t.menu.help}</Key>
      <Preferences />
      {controls && (
        <ConfirmKey
          label={t.menu.lobby}
          onConfirm={() => {
            openDrawer(null)
            controls.backToLobby()
          }}
        />
      )}
      <ConfirmKey
        label={t.menu.leave}
        onConfirm={() => {
          openDrawer(null)
          leave()
        }}
      />
    </div>
  )
}
