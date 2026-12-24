import '../monitoring/instrument.ts'
import '@fontsource/bowlby-one'
import '@fontsource/barlow-semi-condensed/600.css'
import '@fontsource/barlow-semi-condensed/700.css'
import './styles.css'
import { createRoot } from 'react-dom/client'
import { initAudio } from '../audio/player.ts'
import { LanguageProvider } from '../i18n/LanguageProvider.tsx'
import { type JoinTarget, parseJoin } from '../net/codes.ts'
import { findResumable, joinGame } from '../net/connect.ts'
import { adoptLastSeat } from '../net/seat.ts'
import { loadActive, loadName } from '../net/storage.ts'
import { watchVersions } from '../pwa/update.ts'
import { connect, resume } from '../store/gameStore.ts'
import { App } from './App.tsx'

// The link may carry the token of a seat: it does not stay in the address bar.
const takeInvitation = (): JoinTarget | null => {
  const target = parseJoin(location.href)
  if (location.search) history.replaceState(null, '', location.pathname)
  return target
}

// A reload goes straight back to the game this tab was playing.
const comeBack = async () => {
  const active = loadActive()
  if (!active) return
  const resumable = active.hosting ? await findResumable(active.code) : null
  if (resumable) return resume(resumable)
  if (!active.hosting) connect(joinGame(active.code, loadName()))
}

const invitation = takeInvitation()
initAudio()
watchVersions()
// The numerals of the board are drawn on canvases, which do not wait for the font.
const fonts = Promise.all([
  document.fonts.load('40px "Bowlby One"', '0123456789'),
  document.fonts.load('700 40px "Barlow Semi Condensed"', 'abc'),
]).catch(() => {})
void Promise.all([fonts, adoptLastSeat().then(() => (invitation ? undefined : comeBack()))]).then(() => {
  createRoot(document.getElementById('root')!).render(
    <LanguageProvider>
      <App invitation={invitation} />
    </LanguageProvider>,
  )
})
