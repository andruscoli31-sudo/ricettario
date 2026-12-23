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
        // All'avvio: l'app e l'indice. Schede e foto si salvano quando si aprono, o tutte insieme da "Uso senza rete".
        globPatterns: ['**/*.{js,css,html,svg}', 'dati/indice.json', '**/*-latin-*.woff2', 'icona-192.png'],
        globIgnores: ['**/*latin-ext*'],
        cleanupOutdatedCaches: true,
        // I nomi dei depositi sono gli stessi di src/dati/offline.ts.
        runtimeCaching: [
          { urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/dati\/.*\.json$/.test(url.pathname) && url.searchParams.has('v'), handler: 'CacheFirst', options: { cacheName: 'schede' } },
          { urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.includes('/foto/'), handler: 'CacheFirst', options: { cacheName: 'foto' } },
          { urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.endsWith('.woff2'), handler: 'CacheFirst', options: { cacheName: 'caratteri' } },
        ],
      },
    }),
  ],
})
