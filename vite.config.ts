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
      includeAssets: ['icon.svg'],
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
            src: '/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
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
