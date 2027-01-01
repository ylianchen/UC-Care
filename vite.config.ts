import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

import { cloudflare } from '@cloudflare/vite-plugin';

/**
 * Removes static `theme_color` from emitted `manifest.webmanifest` so Android
 * Chrome WebAPKs follow the page's dynamic `<meta name="theme-color">` and
 * OS/in-app light/dark surfaces instead of painting a fixed bottom nav bar strip.
 */
function omitManifestThemeColor(): Plugin {
  return {
    name: 'omit-manifest-theme-color',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const asset = bundle['manifest.webmanifest'];
      if (asset && asset.type === 'asset' && typeof asset.source === 'string') {
        const parsed = JSON.parse(asset.source) as Record<string, unknown>;
        delete parsed.theme_color;
        asset.source = JSON.stringify(parsed);
      }
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const isAndroid = mode === 'android';

  if (isAndroid) {
    return {
      plugins: [react()],
      build: {
        outDir: 'dist',
        emptyOutDir: true,
      },
    };
  }

  return {
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
        manifest: {
          name: 'UC-Care · Ulcerative Colitis Tracker',
          short_name: 'UC-Care',
          description: 'Minimalist local-first PWA for Ulcerative Colitis tracking & clinic visits',
          theme_color: '#FBFDFC',
          background_color: '#FBFDFC',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '/',
          scope: '/',
          lang: 'en',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: 'favicon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
        },
      }),
      omitManifestThemeColor(),
      cloudflare(),
    ],
  };
});