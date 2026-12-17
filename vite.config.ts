import { execSync } from 'node:child_process';
import { cloudflare } from '@cloudflare/vite-plugin';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { privacyPage } from './build/privacyPage.ts';

// Welke code draait er? Bij elke uitspraak bewaard, zodat fouten later bij
// een versie te zoeken zijn. Workers Builds geeft de commit mee; lokaal
// vragen we het git zelf.
function appVersion(): string {
  const sha = process.env.WORKERS_CI_COMMIT_SHA?.slice(0, 7);
  if (sha) return sha;
  try {
    const local = execSync('git rev-parse --short HEAD').toString().trim();
    const dirty = execSync('git status --porcelain').toString().trim() ? '+' : '';
    return `${local}${dirty}`;
  } catch {
    return 'onbekend';
  }
}

// Stabiel (npm run build:stable, op fluistervink.nl) heet gewoon Fluistervink,
// de rest is beta. Zie docs/omgevingen.md.
const appName = process.env.CLOUDFLARE_ENV === 'stable' ? 'Fluistervink' : 'Fluistervink Beta';

// https://vite.dev/config/
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(appVersion()),
  },
  // Twee pagina's: de voorpagina op / (index.html) en de app op /app/
  // (app/index.html). Zie docs/ontwerp.md, Voorpagina.
  // Alleen voor de client: de Worker heeft zijn eigen ingang (wrangler.jsonc).
  // De insectenlijst (data/soorten-insecten.json, ±530 kB, gzip ±105 kB) is een
  // los bestand dat pas laadt als het nodig is (src/lib/species/insects.ts)
  build: { chunkSizeWarningLimit: 600 },
  environments: {
    client: {
      build: {
        rollupOptions: {
          input: { voorpagina: 'index.html', app: 'app/index.html' },
        },
      },
    },
  },
  plugins: [
    svelte(),
    // Draait de Worker (worker/index.ts) mee in de dev server, zodat
    // `npm run dev` zowel de app als /api lokaal serveert.
    // De testset (scripts/testset.mjs) telt zijn verbruik in de echte
    // D1-database, zodat de kaart Kosten op Developer ook die runs ziet.
    // Gewone `npm run dev` blijft lokaal.
    cloudflare(
      process.env.FLUISTERVINK_USAGE_ONLINE
        ? {
            config: (config) => {
              for (const db of config.d1_databases ?? []) db.remote = true;
            },
          }
        : undefined,
    ),
    // Losse privacypagina op /privacy, voor Google Play (build/privacyPage.ts)
    privacyPage(),
    // Maakt het manifest en een service worker (Workbox) die de app-bestanden
    // cachet, zodat de app installeerbaar is en ook zonder netwerk opent.
    VitePWA({
      // Niet vanzelf herladen bij een nieuwe versie: src/lib/pages/update.ts wacht
      // tot er geen wandeling loopt
      registerType: 'prompt',
      workbox: {
        // Zonder netwerk opent elk adres onder /app/ de app. De voorpagina (/)
        // staat zelf in de cache en stuurt wie de app gebruikt door naar /app/.
        // API-verzoeken en de losse pagina's nooit via deze fallback.
        navigateFallback: 'app/index.html',
        navigateFallbackAllowlist: [/^\/app\//],
        navigateFallbackDenylist: [/^\/api\//, /^\/privacy/, /^\/tuintelling/],
        // Ook afbeeldingen (de meeuwen van de zeemeeuw-grap, de buizerd), zodat ze offline werken
        globPatterns: ['**/*.{js,css,html,png,webp,svg}'],
      },
      includeAssets: ['icon.svg', 'logo.svg', 'apple-touch-icon.png'],
      manifest: {
        name: appName,
        short_name: appName,
        description: 'Spraakgestuurde vogelwaarnemingen',
        // De app staat op /app/. id blijft het oude adres (/), anders ziet de
        // browser een geïnstalleerde app als een andere app.
        id: '/',
        start_url: '/app/',
        scope: '/',
        lang: 'nl',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f4f1ed',
        theme_color: '#6f7587',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          // Oog en snavel staan binnen de veilige zone, dus rond afsnijden mag
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
