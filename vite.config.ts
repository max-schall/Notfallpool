import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * Chrome/Edge führen unter file:// keine ES-Module aus. Deshalb wird ein einziges
 * klassisches Script (IIFE) gebaut und das Script-Tag hier angepasst.
 */
function klassischesScript(): Plugin {
  return {
    name: 'notfallpool:klassisches-script',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        return html
          .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/g, '<script defer src="$1"></script>')
          .replace(/<script type="module" src="([^"]+)"><\/script>/g, '<script defer src="$1"></script>')
          .replace(/ crossorigin(?=[\s>])/g, '');
      },
    },
  };
}

export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    outDir: 'dist',
    emptyOutDir: true,
    cssCodeSplit: false,
    modulePreload: false,
    // Schriften (~200 KB) als data:-URL ins CSS, damit sie auch unter file:// laden
    assetsInlineLimit: (datei) => (/\.(woff2?)$/.test(datei) ? true : undefined),
    chunkSizeWarningLimit: 4000,
    rolldownOptions: {
      output: {
        format: 'iife',
        codeSplitting: false,
        entryFileNames: 'assets/notfallpool-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  plugins: [
    klassischesScript(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: false,
      includeAssets: ['icons/*', 'fonts/*', 'manifest.webmanifest'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,txt}'],
        cleanupOutdatedCaches: true,
        navigateFallback: null,
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
    }),
  ],
});
