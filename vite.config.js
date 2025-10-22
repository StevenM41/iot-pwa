import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: 'autoUpdate',
            devOptions: {
                enabled: true,  // ← indispensable pour tester en dev
                type: 'module', // évite certains warnings avec ESM
            },
            includeAssets: [
                "icons/pwa-192x192.png",
                "offline.html",
            ],
            //
            manifest: {
                name: 'Progressive Web App',
                short_name: 'PWA',
                description: "Brief d'Olivier.",
                start_url: '/',
                scope: '/',
                display: 'standalone',
                theme_color: '#ffffff',
                background_color: '#ffffff',
                icons: [
                    { src: 'icons/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
                ],
            },
            workbox: {
                cleanupOutdatedCaches: false,
                navigateFallback: './offline.html',
                navigateFallbackAllowlist: [/^\/$/, /^\/(?!api).*/],
                runtimeCaching: [
                    // Pages HTML
                    {
                        urlPattern: ({ request }) => request.destination === 'document',
                        handler: 'NetworkFirst',
                        options: { cacheName: 'html-cache', expiration: { maxEntries: 20, maxAgeSeconds: 86400 } },
                    },
                    // API même origine
                    {
                        urlPattern: /\/api\/.*$/,
                        handler: 'StaleWhileRevalidate',
                        method: 'GET',
                        options: { cacheName: 'api-cache', expiration: { maxEntries: 100, maxAgeSeconds: 3600 } },
                    },
                    // API cross-origin iot.olasserre.dev-campus.fr
                    {
                        urlPattern: /^https:\/\/iot\.olasserre\.dev-campus\.fr\/api\/.*$/,
                        handler: 'StaleWhileRevalidate',
                        method: 'GET',
                        options: { cacheName: 'api-iot-cache', expiration: { maxEntries: 100, maxAgeSeconds: 3600 } },
                    },
                    // Images
                    {
                        urlPattern: ({ request }) => request.destination === 'image',
                        handler: 'CacheFirst',
                        options: { cacheName: 'image-cache', expiration: { maxEntries: 60, maxAgeSeconds: 2592000 } },
                    },
                    // Google Fonts
                    {
                        urlPattern: /^https:\/\/fonts\.(?:gstatic|googleapis)\.com\/.*/i,
                        handler: 'CacheFirst',
                        options: { cacheName: 'google-fonts', expiration: { maxEntries: 30, maxAgeSeconds: 31536000 } },
                    },
                ],
            },
        }),
    ],
})
