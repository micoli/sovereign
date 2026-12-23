import { setAudioPreferences, useAudioStore } from '../audio/player.ts'
import { useI18n } from '../i18n/language.ts'

export const Preferences = () => {
  const { t, language, setLanguage } = useI18n()
  const muted = useAudioStore((state) => state.muted)
  return (
    <div className="preferences">
      <button type="button" onClick={() => setLanguage(language === 'fr' ? 'en' : 'fr')}>
        {t.menu.language} <b>{language === 'fr' ? 'Français' : 'English'}</b>
      </button>
      <button type="button" aria-pressed={!muted} onClick={() => setAudioPreferences({ muted: !muted })}>
        {t.menu.sound} <b>{muted ? t.menu.off : t.menu.on}</b>
      </button>
    </div>
  )
}
