import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // When a new version is deployed, the app quietly picks it up on next load.
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Resale Inventory',
        short_name: 'Inventory',
        description: 'Track clothing bought for resale.',
        theme_color: '#15171c',
        background_color: '#f4f5f7',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            // Android masks icons into whatever shape the launcher uses and can
            // crop anything outside the middle 80%, so this variant has the
            // artwork scaled down and the background bleeding to the edges.
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Deliberately do NOT precache index.html, and install no navigation
        // fallback.
        //
        // The HTML shell changes on every deploy and points at freshly hashed
        // JS and CSS files. If it gets precached, the service worker keeps
        // serving the OLD shell after a deploy, pinning the app to an old build
        // until the worker happens to refresh itself. That is exactly the "my
        // phone is still showing yesterday's version" trap.
        //
        // This app is online-only, so fetching the shell from the network every
        // time is the right trade: deploys appear immediately.
        globPatterns: ['**/*.{js,css,svg}'],
        navigateFallback: null,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
