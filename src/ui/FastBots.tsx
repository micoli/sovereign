import { useI18n } from '../i18n/language.ts'
import { useGame } from '../store/gameStore.ts'

// Only the host can change it; the others see how it is set.
export const FastBots = () => {
  const { t } = useI18n()
  const checked = useGame((state) => state.live?.settings.fastBots ?? false)
  const controls = useGame((state) => state.connection?.session.controls)
  return (
    <label className="choice">
      <span>{t.lobby.botSpeed}</span>
      <input
        type="checkbox"
        checked={checked}
        disabled={!controls}
        onChange={(event) => controls?.configure({ fastBots: event.target.checked })}
      />
    </label>
  )
}
