import { appManager } from '../../system/app-manager.js';

// Faz (2 Dec 2026): the desktop pet is Pikachu now, not the sheep.
// The animation set is the desktopPet database's Pikachu (by michelle!),
// vendored locally under public/pets/ because the web-esheep library
// requires the animation XML on the same origin. The spritesheet is
// embedded in the XML as base64, so the one file is the whole pet.
const PET_XML = `${import.meta.env.BASE_URL}pets/pikachu/animations.xml`;

let sheepInstances = [];
let eSheepAppInstance = null;

function makeDraggable(sheep) {
    // The current web-esheep library exposes the pet element as
    // sheep.DOMdiv (there is no DOMsheep and no .esheep class any more,
    // so the old MutationObserver approach never attached). Mouse
    // dragging is built into the library: it sets sheep.dragging and
    // follows sheep.imageX / imageY. Touch gets the same behaviour by
    // driving those same fields from pointer events (2 Dec 2026).
    const div = sheep.DOMdiv;
    if (!div) return;
    // Pointer events only stream reliably on touch when the browser is
    // told not to take the gesture over for scrolling/zooming.
    div.style.touchAction = "none";

    let activePointerId = null;

    function pointerMove(e) {
        if (e.pointerId !== activePointerId) return;
        sheep.imageX = parseInt(e.clientX) - sheep.imageW / 2;
        sheep.imageY = parseInt(e.clientY) - sheep.imageH / 2;
        div.style.left = sheep.imageX + "px";
        div.style.top = sheep.imageY + "px";
    }

    function pointerEnd(e) {
        if (e.pointerId !== activePointerId) return;
        activePointerId = null;
        sheep.dragging = false;
        window.removeEventListener("pointermove", pointerMove);
        window.removeEventListener("pointerup", pointerEnd);
        window.removeEventListener("pointercancel", pointerEnd);
    }

    div.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse") return; // library handles mouse
        activePointerId = e.pointerId;
        sheep.dragging = true;
        // Play the "drag" pose, like the library's own mouse drag does.
        try {
            const anims = sheep.xmlDoc?.getElementsByTagName("animation");
            if (anims) {
                for (let k = 0; k < anims.length; k++) {
                    if (anims[k].getElementsByTagName("name")[0]?.textContent === "drag") {
                        sheep.animationId = anims[k].getAttribute("id");
                        sheep.animationStep = 0;
                        sheep.animationNode = anims[k];
                        break;
                    }
                }
            }
        } catch (err) {
            /* the drag itself still works without the pose */
        }
        window.addEventListener("pointermove", pointerMove);
        window.addEventListener("pointerup", pointerEnd);
        window.addEventListener("pointercancel", pointerEnd);
    });
}

export function closeAllESheep() {
  sheepInstances.forEach((sheep) => sheep.remove());
  sheepInstances = [];
}

export function getESheepMenuItems(app) {
  return [
    {
      label: "Add another Pikachu",
      action: () => {
        const newSheep = new window.eSheep();
        newSheep.Start(PET_XML);
        sheepInstances.push(newSheep);
        makeDraggable(newSheep);
      },
    },
    "MENU_DIVIDER",
    {
      label: "Close",
      action: () => {
        if (eSheepAppInstance) {
          appManager.closeApp(eSheepAppInstance.id);
        }
      },
    },
  ];
}

export function showESheepContextMenu(event, app) {
  const menuItems = getESheepMenuItems(app);
  new window.ContextMenu(menuItems, event);
}

export function launchESheepApp(app) {
  if (app) {
    eSheepAppInstance = app;
  }

  const newSheep = new window.eSheep();
  newSheep.Start(PET_XML);
  sheepInstances.push(newSheep);
  makeDraggable(newSheep);
}
