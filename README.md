# 8bitfaz — Windows 98 Edition

Faz's own corner of the internet, running on Windows 98. Home of
**Food I Can't Read** and **Retro Pause**.

Built on [win98-web](https://github.com/azayrahmad/win98-web) by Aziz Rahmad
(MIT licensed — see `LICENSE`). The template was trimmed down and re-skinned
for 8bitfaz: no Clippy, no DOS games, no Snake. The authentic built-in
Windows 98 apps (Notepad, Paint, Calculator, Solitaire, Minesweeper,
FreeCell, Space Cadet Pinball, Media Player) and the fun extras (Winamp,
the desktop sheep) are all still in.

## What's on the desktop

- **About 8bitfaz** — Faz in his own words, with his photo.
- **Videos** — his latest reels, 3 from @8bitfaz and 3 from @food.i.cant.read.
- **8bitfaz** folder — links to his Instagram and TikTok.
- **Food I Can't Read** folder — links to the show's Instagram and TikTok.
  The folder icon is the show's real logo.
- **Games** folder — the classic card games, Minesweeper and Pinball.
- **Winamp**, the **sheep**, Notepad, Desktop Themes.

No login screen — it boots straight to the desktop.

## Run it locally

```bash
bun install
bun run dev      # dev server
bun run build    # production build into dist/
bun run preview  # preview the production build
```

Node/npm also works (`npm install && npm run build`), but Bun is the
project's primary runtime.

## Deploy to GitHub Pages

Push to `main` — the included workflow (`.github/workflows/static.yml`)
builds with Bun and deploys `dist/` to Pages. The build uses a relative
base (`./` in `vite.config.js`), so it works at any path: a custom domain
like 8bitfaz.com, or a project page like `8bitfaz.github.io/8bitfaz-98/`.

## Credits

- Template: [win98-web](https://github.com/azayrahmad/win98-web) (MIT)
- Windowing: [OS-GUI](https://github.com/1j01/os-gui) (MIT)
- Icons: classic Windows 98 icon sets, as bundled with the template
- Food I Can't Read logo and Faz's photo: his own files
