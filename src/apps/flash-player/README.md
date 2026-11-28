# Flash Player

## Purpose

The **Flash Player** application allows you to play classic Adobe Flash (`.swf`) files within azOS Second Edition. It provides a bridge to the past, enabling the enjoyment of legacy web animations and games.

## Key Features

- **SWF Compatibility**: Plays a wide range of Flash files using the Ruffle emulator.
- **File System Integration**: Open `.swf` files directly from your virtual drives.
- **Classic UI**: Wrapped in a period-correct window with basic playback controls.

## How to Use

1.  Launch **Flash Player**.
2.  Use the `File > Open` menu (if implemented) or launch a `.swf` file from **Explorer**.
3.  The Flash content will begin playing automatically.
4.  Right-click the player area for standard Flash context menu options (provided by the emulator).

## Technologies Used

- **Ruffle**: A Flash Player emulator written in Rust that runs natively in the browser via WebAssembly.
- **os-gui**: Used for the application window and menus.

## Implementation Details

Flash Player uses the Ruffle web library to create a player instance within the application window. It handles file loading by reading the `.swf` file as a blob from ZenFS and passing it to the Ruffle player.

Ruffle is self-hosted (28 Nov 2026): the loader and WebAssembly cores
live in `public/ruffle/` (copied from the `@ruffle-rs/ruffle` npm package,
0.8.0) and load from the same origin. Ruffle used to load from the unpkg
CDN, which failed on Faz's phone — the phone showed the game's own
"you need to install Flash 5 plug-in" screen while the same game worked
on desktop Edge.

## Helicopter Game preloader patch (28 Nov 2026)

`public/games/helicopter-game.swf` is a Flash 5 file whose first frame
runs a preloader: `WaitForFrame(4)` — it waits for its setup frame to
be "loaded" before starting the game. Under Ruffle that check never
passes on its own (a known Ruffle AVM1 `WaitForFrame` weakness), so the
game sat forever on its own "YOU NEED TO INSTALL THE FLASH 5 PLUG-IN"
screen — the message is drawn inside the game file itself, not by the
browser or Ruffle. The other five games have no such check and were
unaffected.

One-byte patch, applied 28 Nov 2026: in the frame-0 DoAction block the
`WaitForFrame` action's skip count was changed from 2 to 0 (file offset
13799: `0x02` → `0x00`). The check now never skips the `GotoFrame` +
`Play` that start the game. The file is fully loaded from an
ArrayBuffer before Ruffle runs it, so jumping ahead is safe, and the
file length is unchanged (44,807 bytes). To reverse it, set byte 13799
back to `0x02`.
