// v15: on phone/touch devices, three content windows — My World,
// Partnerships and Freelance Productions and Consultations — get a
// Close-only title bar, and the Close button gets a generous invisible
// touch target (~44x40px) laid over its corner of the window, so it is
// easy to tap. Desktop (fine primary pointer) is completely unchanged,
// as are all other apps.
//
// Detection mirrors the boot sequence's own touch check in
// src/system/os-init.js (matchMedia pointer queries), tightened to the
// PRIMARY pointer being coarse so a touch-screen laptop keeps the
// normal buttons.

export function isCoarsePointer() {
  try {
    return (
      window.matchMedia("(pointer: coarse)").matches &&
      window.matchMedia("(any-pointer: coarse)").matches
    );
  } catch {
    return false;
  }
}

// Extra $Window options for the three apps: no minimise / maximise
// buttons at all on coarse-pointer devices.
export function phoneTitlebarOptions() {
  return isCoarsePointer()
    ? { minimizeButton: false, maximizeButton: false }
    : {};
}

// Add the invisible enlarged Close hit area to a window created with
// phoneTitlebarOptions(). A tap (press + release within 10px / 600ms)
// on the overlay closes the window; a drag starting there does
// nothing, so it can never fire by accident mid-gesture.
export function addCloseHitArea(win) {
  if (!isCoarsePointer() || !win?.element) return;
  const hit = document.createElement("div");
  hit.className = "window-close-hit-area";
  hit.setAttribute("aria-hidden", "true");
  win.element.appendChild(hit);
  let downX = 0;
  let downY = 0;
  let downT = 0;
  hit.addEventListener("pointerdown", (e) => {
    downX = e.clientX;
    downY = e.clientY;
    downT = Date.now();
  });
  hit.addEventListener("pointerup", (e) => {
    const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (moved < 10 && Date.now() - downT < 600) {
      try {
        win.close();
      } catch {
        /* window already gone */
      }
    }
  });
}
