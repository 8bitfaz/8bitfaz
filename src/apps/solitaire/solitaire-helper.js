/**
 * Finds the best drop target based on the largest overlapping area.
 * @param {DOMRect} draggedRect - The bounding rectangle of the element being dragged.
 * @param {HTMLElement[]} targets - An array of potential drop target elements.
 * @returns {HTMLElement|null} The target element with the largest overlap, or null if no targets are provided.
 */
export function findBestDropTarget(draggedRect, targets) {
  let bestTarget = null;
  let maxOverlap = 0;

  for (const target of targets) {
    const targetRect = target.getBoundingClientRect();

    const overlapX = Math.max(
      0,
      Math.min(draggedRect.right, targetRect.right) -
        Math.max(draggedRect.left, targetRect.left),
    );
    const overlapY = Math.max(
      0,
      Math.min(draggedRect.bottom, targetRect.bottom) -
        Math.max(draggedRect.top, targetRect.top),
    );

    const overlapArea = overlapX * overlapY;

    if (overlapArea > maxOverlap) {
      maxOverlap = overlapArea;
      bestTarget = target;
    }
  }

  return bestTarget;
}

/**
 * Portrait board zoom for the built-in card games (Solitaire, Spider
 * Solitaire, FreeCell).
 *
 * The boards are fixed-width DOM layouts (71px cards, 7/10/8 piles) that
 * overflow a phone-width window. Instead of restructuring them, the board
 * is scaled with CSS `zoom` so it fits the window's content width:
 * - The board keeps `width: 100%`, so its rendered width always matches
 *   the window; zoom only widens its layout box (clientWidth becomes
 *   contentWidth / zoom), giving the fixed layout room to fit.
 * - `getBoundingClientRect()` returns rendered (zoomed) rects, so all
 *   drag/drop/tap math based on rects + clientX/Y keeps working.
 * - `transform: scale` is NOT used: it would need a wrapper reserving the
 *   scaled height, while zoom scales layout px directly.
 *
 * @param {object} win - The os-gui $Window (for the resize event).
 * @param {HTMLElement} board - The `.game-board` element to zoom.
 * @param {number} naturalWidth - The board's natural layout width in px
 *   (cards + gaps + padding): Solitaire 577, Spider 830, FreeCell 568.
 * @returns {{ zoom: number, apply: Function, disconnect: Function }}
 *   A live state object: `.zoom` is the current zoom factor (1 = no zoom).
 *   Call `.disconnect()` when the window closes.
 */
export function setupPortraitBoardZoom(win, board, naturalWidth) {
  const state = {
    zoom: 1,
    apply() {
      if (!board.isConnected) return state.zoom;
      // Measure un-zoomed first: clientWidth is in the element's own
      // (zoomed) coordinate space, so measure before applying zoom.
      board.style.zoom = "";
      const available = board.clientWidth;
      if (available <= 0) return state.zoom;
      let zoom = Math.min(1, Math.max(0.25, available / naturalWidth));
      board.style.zoom = String(zoom);
      // Refine once if content still overflows horizontally: the
      // client/scroll ratio is zoom-invariant, so this corrects any
      // measurement slop from padding/borders.
      if (board.scrollWidth > board.clientWidth + 1) {
        zoom = Math.max(
          0.25,
          zoom * (board.clientWidth / board.scrollWidth),
        );
        board.style.zoom = String(zoom);
      }
      state.zoom = zoom;
      return zoom;
    },
    disconnect() {
      // Resize listener is on the window; nothing to tear down here beyond
      // the hook itself (os-gui drops handlers with the window element).
    },
  };

  state.apply();
  if (win && typeof win.on === "function") {
    win.on("resize", () => state.apply());
  }
  return state;
}
