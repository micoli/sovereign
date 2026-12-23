import { registerSW } from 'virtual:pwa-register'
import { useVersion } from './version.ts'

// An installed app can stay open for days: it looks for a new version each time it comes back to the front.
const watch = (registration: ServiceWorkerRegistration | undefined) => {
  if (!registration) return
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void registration.update().catch(() => {})
  })
}

export const watchVersions = () => {
  const install = registerSW({
    onNeedRefresh: () => useVersion.setState({ install: () => void install(true) }),
    onRegisteredSW: (_, registration) => watch(registration),
  })
}
