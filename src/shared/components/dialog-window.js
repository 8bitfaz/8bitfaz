import { playSound } from "../../system/sound-manager.js";

/**
 * @typedef {object} DialogButton
 * @property {string} label - The text to display on the button.
 * @property {() => void} action - The function to call when the button is clicked.
 * @property {boolean} [isDefault] - Whether this button is the default action.
 */

/**
 * @typedef {object} DialogOptions
 * @property {string} title - The title of the dialog window.
 * @property {string} [titleIconUrl] - Optional URL for an icon in the title bar.
 * @property {string} [contentIconUrl] - Optional URL for an icon in the content area.
 * @property {string} text - The main text content of the dialog.
 * @property {DialogButton[]} [buttons] - The buttons to display in the dialog.
 * @property {string} [soundEvent] - The name of the sound event to play.
 * @property {boolean} [modal=false] - Whether the dialog should be modal.
 * @property {boolean} [showOverlay=false] - Whether to show the visual overlay for modal dialogs.
 * @property {"bottom" | "right"} [buttonAlignment="bottom"] - The alignment of the buttons.
 */

/**
 * Creates and shows a dialog window.
 * @param {DialogOptions} options
 */
function ShowDialogWindow(options) {
  const {
    title,
    titleIconUrl,
    contentIconUrl,
    text,
    content, // Added content property
    buttons = [{ label: "OK", action: () => {}, isDefault: true }],
    soundEvent,
    modal = false,
    showOverlay = false,
    buttonAlignment = "bottom",
    parentWindow,
  } = options;

  const winOptions = {
    title: title || "Dialog",
    tagName: "dialog",
    modal: modal,
    toolWindow: false,
    resizable: false,
    minimizeButton: false,
    maximizeButton: false,
    width: 400,
    height: "auto",
    parentWindow: parentWindow || null,
  };

  if (titleIconUrl) {
    const icon = document.createElement("img");
    icon.src = titleIconUrl;
    icon.width = 16;
    icon.height = 16;
    winOptions.icons = { any: icon };
  }

  const win = new $Window(winOptions);

  // General OS rule: cancel full screen if there's a dialog window
  if (document.fullscreenElement) {
    document.exitFullscreen().catch((err) => {
      console.warn(`Error attempting to exit full-screen mode for dialog: ${err.message}`);
    });
  }

  // Create dialog content
  const contentContainer = document.createElement("section");
  contentContainer.className = "dialog-content";

  if (content) {
    contentContainer.appendChild(content);
  } else {
    if (contentIconUrl) {
      const icon = document.createElement("img");
      icon.src = contentIconUrl;
      icon.className = "dialog-content-icon";
      icon.width = 32;
      icon.height = 32;
      contentContainer.appendChild(icon);
    }

    const textEl = document.createElement("div");
    textEl.className = "dialog-content-text";
    textEl.innerHTML = text;
    contentContainer.appendChild(textEl);
  }

  // Create buttons
  const buttonContainer = document.createElement("footer");
  buttonContainer.className = "dialog-buttons";

  if (buttonAlignment === "right") {
    win.$content.css({
      display: "flex",
      flexDirection: "row",
    });
    contentContainer.style.flex = "1";
    buttonContainer.style.flexDirection = "column";
    buttonContainer.style.justifyContent = "flex-start";
    buttonContainer.style.borderTop = "none";
    buttonContainer.style.borderLeft = "1px solid var(--border-highlight)";
    buttonContainer.style.padding = "15px 10px";
  }

  buttons.forEach((btnDef) => {
    const button = document.createElement("button");
    button.textContent = btnDef.label;
    button.onclick = async () => {
      if (btnDef.action) {
        const result = await btnDef.action(win);
        if (result === false) {
          return; // Don't close the dialog if action returns false
        }
      }
      win.close();
    };
    if (btnDef.isDefault) {
      button.classList.add("default");
    }
    if (btnDef.disabled) {
      button.disabled = true;
    }

    if (buttonAlignment === "right") {
      button.style.margin = "0 0 10px 0";
      button.style.width = "100%";
    }

    buttonContainer.appendChild(button);
  });
  win.$content.append(contentContainer);
  if (buttons && buttons.length > 0) {
    win.$content.append(buttonContainer);
  }
  win.center();

  // Handle modality
  let modalOverlay = null;
  // Puts the dialog back on top if any window ends up above it. Compared
  // against the other windows' real z-indexes (not the counters, which
  // are already advanced past the dialog), so it only moves the dialog
  // when something is actually covering it.
  let raiseDialogAboveAll = null;
  if (modal) {
    const screen = document.getElementById("screen");
    modalOverlay = document.createElement("div");
    modalOverlay.className = "modal-overlay";
    if (showOverlay) {
      modalOverlay.classList.add("visible");
    }

    modalOverlay.onclick = () => {
      playSound("Default");
    };

    // The desktop has TWO z-index counters: os-gui's $Window.Z_INDEX
    // (used for normal windows) and the WindowManager counter starting
    // at 1000 (used by the taskbar to raise windows). A modal dialog
    // must sit above BOTH — otherwise a window raised via its taskbar
    // button (z 1000+) ends up on top of the dialog, hiding it and
    // making the site look stuck (seen on phone with Paint's
    // "Save changes?" dialog). The overlay goes just below the dialog
    // and above the taskbar (z 1000), so the taskbar can't raise a
    // window over the dialog while it is open either.
    const windowManagerTop =
      typeof window.System?.getHighestZIndex === "function"
        ? window.System.getHighestZIndex()
        : 0;
    const topZ = Math.max($Window.Z_INDEX, windowManagerTop, 1000);
    let dialogZ = topZ + 2;
    win.css("z-index", dialogZ);
    modalOverlay.style.zIndex = dialogZ - 1;
    // Advance both counters past the dialog so later windows and
    // dialogs stack above it only if they are created after it closes.
    $Window.Z_INDEX = dialogZ + 1;
    if (typeof window.System?.incrementZIndex === "function") {
      while (window.System.getHighestZIndex() < dialogZ) {
        window.System.incrementZIndex();
      }
    }

    screen.appendChild(modalOverlay);

    raiseDialogAboveAll = () => {
      if (win.closed) return;
      const topOtherWindow = Math.max(
        0,
        ...[...document.querySelectorAll(".window")]
          .filter((el) => el !== win.element)
          .map((el) => parseInt(el.style.zIndex || "0", 10) || 0),
      );
      if (topOtherWindow >= dialogZ) {
        const newZ = topOtherWindow + 2;
        win.css("z-index", newZ);
        modalOverlay.style.zIndex = newZ - 1;
        $Window.Z_INDEX = newZ + 1;
        dialogZ = newZ;
      }
    };

    // The dialog must be on top the moment it opens — not only after
    // the visitor taps something. A focus/activation event can raise
    // the parent window over the dialog in the frames right after it
    // is created (seen on the phone with Paint's "Save changes?"
    // dialog: it sat behind Paint until the Paint window was tapped),
    // so re-assert the dialog on the next frame, before anyone
    // has to tap anything.
    requestAnimationFrame(() => raiseDialogAboveAll?.());

    // Safety net: if anything still manages to raise a window above
    // the dialog while it is open, put the dialog back on top. Taps
    // cover taskbar/window clicks; focusin covers raises that come
    // with a focus change (a window being focused is what raises it
    // in most of the shell's paths).
    const keepDialogOnTop = () => {
      setTimeout(() => raiseDialogAboveAll?.(), 0);
    };
    document.addEventListener("pointerdown", keepDialogOnTop, true);
    document.addEventListener("focusin", keepDialogOnTop, true);

    win.onClosed(() => {
      if (screen.contains(modalOverlay)) {
        screen.removeChild(modalOverlay);
      }
      document.removeEventListener("pointerdown", keepDialogOnTop, true);
      document.removeEventListener("focusin", keepDialogOnTop, true);
    });
  }

  // Play sound
  if (soundEvent) {
    playSound(soundEvent);
  }

  // Auto-height adjustment
  // The content needs to be rendered to get the correct height.
  setTimeout(() => {
    let contentHeight;
    if (buttonAlignment === "right") {
      contentHeight = Math.max(
        contentContainer.offsetHeight,
        buttonContainer.offsetHeight
      );
    } else {
      contentHeight =
        contentContainer.offsetHeight + buttonContainer.offsetHeight;
    }
    const frameHeight = win.outerHeight() - win.$content.innerHeight();
    win.outerHeight(contentHeight + frameHeight); // Add some padding
    win.center(); // Recenter after resizing
    // Re-assert on top after the resize/recenter too.
    raiseDialogAboveAll?.();
  }, 0);

  win.focus();

  return win;
}

function ShowComingSoonDialog(title) {
  ShowDialogWindow({
    title: title,
    text: "Coming soon.",
    modal: true,
  });
}

export { ShowDialogWindow, ShowComingSoonDialog };
