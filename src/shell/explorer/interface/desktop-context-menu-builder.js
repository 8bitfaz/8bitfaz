import { ContextMenuBuilder } from "./context-menu-builder.js";

// Round 4 (28 Nov 2026): Faz removed the desktop right-click menu —
// the one with Arrange Icons, Wallpaper, Color Mode, Monitor Type,
// Screen Resolution, Screen Saver and Properties. Right-clicking the
// desktop background now shows just this one item, which does nothing:
// it's a hello, not a setting.
//
// The per-icon menu (buildItemMenu, inherited from ContextMenuBuilder)
// is untouched: right-clicking a desktop icon or a file still offers
// its usual file actions.
export class DesktopContextMenuBuilder extends ContextMenuBuilder {
  buildBackgroundMenu(e) {
    return [
      {
        label: "thanks for being here",
        action: () => {},
      },
    ];
  }
}
