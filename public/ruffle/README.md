# Ruffle, self-hosted (28 Nov 2026)

The Flash games (Games folder) run on Ruffle, the open-source Flash
Player emulator. Ruffle used to load from the unpkg CDN at runtime
(`https://unpkg.com/@ruffle-rs/ruffle`), which failed on Faz's phone:
the phone showed a "you need to install Flash 5 plugin" message instead
of the game, while the same game worked on desktop Edge. A CDN script
that never loads leaves the Flash Player window blank with no error,
because the app waits for `window.RufflePlayer` forever.

These files are copied from the `@ruffle-rs/ruffle` npm package
(version pinned in package.json, currently 0.8.0 — the same version
unpkg was serving). They are served from the same origin as the site,
so the games no longer depend on any third-party host.

- `ruffle.js` — the loader + polyfill (defines `window.RufflePlayer`).
- `ruffle_web_bg.*.wasm` — the main WebAssembly core.
- `ruffle_web-wasm_mvp_bg.*.wasm` — fallback core for browsers
  without the newer WebAssembly features.

The two `.wasm` files are ~14MB each and are excluded from the PWA
precache in vite.config.js (same convention as pinball/paint libs) —
they load on demand when a game opens.

On a Ruffle upgrade: `bun add @ruffle-rs/ruffle@<new version>`, then
re-copy the three files from `node_modules/@ruffle-rs/ruffle/` here
(the `.wasm` filenames contain content hashes and will change).
