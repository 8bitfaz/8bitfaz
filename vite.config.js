import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { readFileSync } from "fs";
import { resolve } from "path";

const packageJson = JSON.parse(
  readFileSync(resolve(process.cwd(), "package.json"), "utf-8"),
);
const appVersion = packageJson.version;

export default defineConfig({
  define: {
    "import.meta.env.APP_VERSION": JSON.stringify(appVersion),
  },
  assetsInclude: ["**/*.ani"],
  // Relative base so the built site works at any path:
  // 8bitfaz.com, or a GitHub Pages preview like 8bitfaz.github.io/8bitfaz-98/
  base: "./",
  server: {
    hmr: {
      protocol: "ws",
      host: "localhost",
    },
  },
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        404: resolve(__dirname, "404.html"),
        about: resolve(__dirname, "about.html"),
      },
      output: {
        manualChunks: {
          xterm: ["@xterm/xterm", "@xterm/addon-fit", "@xterm/addon-image"],
          zenfs: ["@zenfs/core", "@zenfs/dom", "@zenfs/archives", "@zenfs/emscripten"],
        },
      },
    },
  },
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: [
        "favicon.ico",
        "apple-touch-icon.png",
        "masked-icon.svg",
        "sitemap.xml",
        "robots.txt",
      ],
      manifest: {
        name: "8bitfaz",
        short_name: "8bitfaz",
        description: "Faz's own corner of the internet, running on Windows 98.",
        theme_color: "#008080",
        icons: [
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 15 * 1024 * 1024, // 15MB
        // Don't precache heavy stuff that only loads when its app opens —
        // it would slow the first visit for nothing. These files are still
        // fetched on demand when the app is opened.
        globIgnores: [
          // Space Cadet Pinball (4.4MB wasm + data + js)
          "games/pinball/**",
          "assets/pinball-app-*.js",
          // Paint's libraries (firebase, palettes, etc.)
          "apps/paint/lib/**",
          // Pipes screensaver 3D library
          "pipes/lib/**",
          // Winamp player chunk (loaded when Winamp opens)
          "assets/webamp-app-*.js",
          // Ruffle's WebAssembly cores (2 x ~14MB, loaded on demand when
          // a Flash game opens). ruffle.js itself is small and precached.
          "ruffle/*.wasm",
        ],
      },
    }),
  ],
});
