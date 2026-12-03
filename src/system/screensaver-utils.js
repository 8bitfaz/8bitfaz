import { getItem, setItem, LOCAL_STORAGE_KEYS } from './local-storage.js';
import { SCREENSAVERS } from '../config/screensavers.js';

// Faz (3 Dec 2026, v18): the original 3D Flower Box is the default
// screensaver again — Faz asked for "the original" back after v17
// replaced it with a lightweight 2D-canvas overlay. The overlay is
// gone: every screensaver, the Flower Box included, once more runs as
// its own page inside an iframe, exactly as it did up to v16, so the
// Flower Box tumbles and morphs into the flower precisely as before.
//
// What v18 keeps from the v17 round is only the dismissal wiring,
// which changes nothing about how any screensaver looks or moves:
// onload is assigned BEFORE src (the pre-v17 code assigned src first,
// so the wiring could be missed entirely), and touch/pointer input
// dismisses alongside mouse/keyboard (the pre-v17 code only listened
// for mouse/keyboard events inside the iframe). A tap, click or key
// press therefore still returns the visitor to the untouched desktop.
//
// The known trade-off, accepted by Faz when he chose the original:
// the Flower Box's render loop is heavy (see the note in
// public/screensaver/FlowerBox.js, where v18 throttles it to ~30fps
// with the identical simulation steps, halving the load without
// changing the motion). On iPhone Safari the unthrottled loop's
// sustained load could get the page process killed, which reloaded
// the site when the screensaver was dismissed — that was the v17
// "restart". The code path itself never reloads anything.

class Screensaver {
  constructor() {
    this.element = null;
    this.previewElement = null;
    this.active = false;
    this.currentScreensaver = this.getCurrentScreensaver();
  }

  getCurrentScreensaver() {
    return getItem(LOCAL_STORAGE_KEYS.SCREENSAVER) || "flowerbox";
  }

  setCurrentScreensaver(id) {
    this.currentScreensaver = id;
    setItem(LOCAL_STORAGE_KEYS.SCREENSAVER, id);
  }

  show() {
    const screensaver = SCREENSAVERS[this.currentScreensaver];
    if (!screensaver || !screensaver.path) {
      return;
    }

    if (!this.element) {
      this.element = document.createElement("iframe");
      this.element.style.position = "absolute";
      this.element.style.top = "0";
      this.element.style.left = "0";
      this.element.style.width = "100%";
      this.element.style.height = "100%";
      this.element.style.border = "none";
      this.element.style.zIndex = "9999";

      // onload is assigned BEFORE src so the dismissal wiring can
      // never be missed, and touch/pointer input dismisses too.
      this.element.onload = () => {
        const dismiss = () => window.System.resetInactivityTimer();
        const iframeDoc = this.element.contentWindow.document;
        iframeDoc.addEventListener("mousemove", dismiss);
        iframeDoc.addEventListener("mousedown", dismiss);
        iframeDoc.addEventListener("keydown", dismiss);
        iframeDoc.addEventListener("touchstart", dismiss, { passive: true });
        iframeDoc.addEventListener("pointerdown", dismiss);
      };
      this.element.src = `${import.meta.env.BASE_URL}${screensaver.path}`;

      const screen = document.getElementById("screen");
      (screen || document.body).appendChild(this.element);
    }
    this.element.style.display = "block";
    this.active = true;
  }

  hide() {
    if (this.element) {
      this.element.remove();
      this.element = null;
    }
    this.active = false;
  }

  showPreview(id) {
    this.hidePreview();

    const screensaver = SCREENSAVERS[id];
    if (!screensaver || !screensaver.path) {
      return;
    }

    this.previewElement = document.createElement("iframe");
    this.previewElement.style.position = "absolute";
    this.previewElement.style.top = "0";
    this.previewElement.style.left = "0";
    this.previewElement.style.width = "100%";
    this.previewElement.style.height = "100%";
    this.previewElement.style.border = "none";
    this.previewElement.style.zIndex = "9999";

    this.previewElement.onload = () => {
      const iframeDoc = this.previewElement.contentWindow.document;
      const hidePreviewCallback = () => this.hidePreview();
      iframeDoc.addEventListener("mousemove", hidePreviewCallback);
      iframeDoc.addEventListener("mousedown", hidePreviewCallback);
      iframeDoc.addEventListener("keydown", hidePreviewCallback);
      iframeDoc.addEventListener("touchstart", hidePreviewCallback, { passive: true });
      iframeDoc.addEventListener("pointerdown", hidePreviewCallback);
    };
    this.previewElement.src = `${import.meta.env.BASE_URL}${screensaver.path}`;

    const screen = document.getElementById("screen");
    (screen || document.body).appendChild(this.previewElement);
  }

  hidePreview() {
    if (this.previewElement) {
      this.previewElement.remove();
      this.previewElement = null;
    }
  }
}

export default new Screensaver();
