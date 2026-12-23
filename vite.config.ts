import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => ({
  // Phones on the LAN need HTTPS: crypto.randomUUID and crypto.subtle only exist in a secure context.
  plugins: [mode === 'lan' && basicSsl(), react()],
  build: { sourcemap: 'hidden' },
  test: { exclude: ['e2e/**', 'node_modules/**'], server: { deps: { inline: ['@micoli/p2p-game'] } } },
}))
