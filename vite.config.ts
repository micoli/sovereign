import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => ({
  // Phones on the LAN need HTTPS: crypto.randomUUID and crypto.subtle only exist in a secure context.
  plugins: [
    mode === 'lan' && basicSsl(),
    react(),
    VitePWA({
      // A new version waits for the player to accept it, on the home page: reloading would interrupt a game.
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: 'Sovereign',
        short_name: 'Sovereign',
        description: 'Jeu de conquête au tour par tour, en ligne ou contre des bots',
        lang: 'fr',
        display: 'standalone',
        background_color: '#d4261b',
        theme_color: '#d4261b',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{html,js,css,svg,png,glb,woff2}'] },
    }),
  ],
  build: { sourcemap: 'hidden' },
  test: { exclude: ['e2e/**', 'node_modules/**'], server: { deps: { inline: ['@micoli/p2p-game'] } } },
}))
