import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

export default defineConfig({
  // GitHub Pages serve l'app da /ricettario/
  base: '/ricettario/',
  plugins: [
    react(),
    VitePWA({
      // "prompt": l'app si aggiorna solo quando l'utente tocca Aggiorna, mai mentre cucina.
      registerType: 'prompt',
      manifest: {
        name: 'Ricettario',
        short_name: 'Ricettario',
        lang: 'it',
        description: 'Ricette dal mondo, porzioni che si adattano e una guida passo per passo in cucina.',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#ffffff',
        icons: [
          { src: 'icona-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icona-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icona-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Con 5 ricette si precarica tutto il testo; dalla fase 1 le schede si salvano quando si aprono.
        globPatterns: ['**/*.{js,css,html,svg,json}', '**/*-latin-*.woff2', 'icona-192.png'],
        globIgnores: ['**/*latin-ext*'],
        runtimeCaching: [{
          urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/foto\/|\.woff2$/.test(url.pathname),
          handler: 'CacheFirst',
          options: { cacheName: 'foto-e-caratteri', expiration: { maxEntries: 300 } },
        }],
      },
    }),
  ],
})
