import { appManager } from '../../system/app-manager.js';

// Faz (2 Dec 2026): the desktop pet is Pikachu now, not the sheep.
// The animation set is the desktopPet database's Pikachu (by michelle!),
// vendored locally under public/pets/ because the web-esheep library
// requires the animation XML on the same origin. The spritesheet is
// embedded in the XML as base64, so the one file is the whole pet.
const PET_XML = `${import.meta.env.BASE_URL}pets/pikachu/animations.xml`;

// The library pops up an "About" box when the pet is pressed
// (allowPopup defaults to "yes" in its options). On touch it gets
// stuck on screen and freezes the pet, so it is turned off for
// good (Faz, 2 Dec 2026).
const PET_OPTIONS = { allowPopup: "no" };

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

function disableInfoPopup(sheep) {
    // Belt and braces on top of allowPopup:"no": the library wires up
    // its About box (sheep.DOMinfo) while parsing the XML, which
    // happens after Start() returns, so poll until its Show method
    // exists and replace it with one that can only hide. The box can
    // then never appear, whatever the library does (2 Dec 2026).
    let attempts = 0;
    const timer = setInterval(() => {
        attempts++;
        const info = sheep.DOMinfo;
        if (info && typeof info.Show === "function") {
            info.Show = () => {
                info.style.display = "none";
            };
            info.style.display = "none";
            sheep.infobox = false;
            clearInterval(timer);
        } else if (attempts > 100 || !sheep.DOMdiv) {
            clearInterval(timer);
        }
    }, 200);
}

const BOLT_SVG =
    '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<polygon points="13,0 3,15 10,15 7,24 21,8 13,8" fill="#ffe93d" stroke="#e8a812" stroke-width="1.2" stroke-linejoin="round"/>' +
    "</svg>";

function electricBurst(sheep) {
    // The Pikachu animation set has no electric move in it (only idle,
    // walks, drag, fall, kill, sync), so the electricity is an overlay:
    // a glowing halo and three lightning bolts flickering around the
    // sprite for a moment. It lives on <body>, not inside the pet div
    // (the library clips that div with overflow:hidden), and follows
    // the pet, which keeps walking at its normal speed throughout.
    const div = sheep.DOMdiv;
    if (!div || !div.isConnected || sheep.imageW < 10) return;
    // A second tap while sparking restarts the burst cleanly.
    if (sheep._burstOverlay) sheep._burstOverlay.remove();

    const overlay = document.createElement("div");
    overlay.className = "pikachu-electric-burst";
    overlay.style.cssText =
        "position:fixed;pointer-events:none;z-index:2001;" +
        `width:${sheep.imageW}px;height:${sheep.imageH}px;` +
        `left:${sheep.imageX}px;top:${sheep.imageY}px;`;
    overlay.innerHTML =
        '<div class="pz-glow" style="position:absolute;inset:-35%;border-radius:50%;' +
        'background:radial-gradient(circle, rgba(255,233,61,0.55) 0%, rgba(255,233,61,0) 65%);"></div>' +
        `<div class="pz-bolt" style="position:absolute;width:58%;top:-14%;left:-10%;">${BOLT_SVG}</div>` +
        `<div class="pz-bolt" style="position:absolute;width:50%;top:-8%;right:-12%;">${BOLT_SVG}</div>` +
        `<div class="pz-bolt" style="position:absolute;width:44%;bottom:-12%;left:32%;">${BOLT_SVG}</div>`;
    document.body.appendChild(overlay);
    sheep._burstOverlay = overlay;

    const DURATION = 850;
    const flicker = [
        { opacity: 0 },
        { opacity: 1, offset: 0.12 },
        { opacity: 0.2, offset: 0.28 },
        { opacity: 1, offset: 0.45 },
        { opacity: 0.35, offset: 0.62 },
        { opacity: 1, offset: 0.8 },
        { opacity: 0 },
    ];
    try {
        overlay.querySelector(".pz-glow")?.animate(
            flicker.map((f) => ({ ...f, opacity: f.opacity * 0.9 })),
            { duration: DURATION, easing: "linear" }
        );
        overlay.querySelectorAll(".pz-bolt").forEach((bolt, i) => {
            bolt.animate(
                [
                    { opacity: 0, transform: "scale(0.6)" },
                    { opacity: 1, transform: "scale(1.05)", offset: 0.12 },
                    { opacity: 0.2, transform: "scale(0.85)", offset: 0.28 },
                    { opacity: 1, transform: "scale(1)", offset: 0.45 },
                    { opacity: 0.35, transform: "scale(0.9)", offset: 0.62 },
                    { opacity: 1, transform: "scale(1.05)", offset: 0.8 },
                    { opacity: 0, transform: "scale(0.7)" },
                ],
                { duration: DURATION - i * 90, delay: i * 70, easing: "linear" }
            );
        });
        // A quick brightness flash on Pikachu himself.
        sheep.DOMimg?.animate(
            [
                { filter: "brightness(1)" },
                { filter: "brightness(1.9)", offset: 0.18 },
                { filter: "brightness(1.1)", offset: 0.4 },
                { filter: "brightness(1.7)", offset: 0.6 },
                { filter: "brightness(1)" },
            ],
            { duration: 600, easing: "linear" }
        );
    } catch (err) {
        /* the overlay itself still shows without the flicker */
    }

    const started = performance.now();
    const follow = () => {
        if (!div.isConnected || performance.now() - started > DURATION) {
            overlay.remove();
            if (sheep._burstOverlay === overlay) sheep._burstOverlay = null;
            return;
        }
        overlay.style.left = sheep.imageX + "px";
        overlay.style.top = sheep.imageY + "px";
        requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
}

// --- Tap zap sound (v16, Faz's request) --------------------------------
// A short electric crackle-buzz, synthesised live with WebAudio — no
// audio files. ~0.3s: band-swept white noise chopped into random
// spikes (the crackle) over a low wobbling sawtooth (the buzz), at a
// modest volume. The context is created/resumed inside the tap
// gesture (pointerup) so iOS Safari allows it. Any failure is silent:
// the visual burst must never depend on audio working.
let zapAudioCtx = null;

function playZapSound() {
    try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!zapAudioCtx) zapAudioCtx = new AC();
        const ctx = zapAudioCtx;
        if (ctx.state === "suspended") {
            const p = ctx.resume();
            if (p && p.catch) p.catch(() => {});
        }
        const t0 = ctx.currentTime;
        const DUR = 0.3;

        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, t0);
        master.gain.exponentialRampToValueAtTime(0.16, t0 + 0.015);
        master.gain.exponentialRampToValueAtTime(0.001, t0 + DUR);
        master.connect(ctx.destination);

        // Crackle: white noise through a bandpass sweeping down,
        // amplitude chopped into decaying random spikes.
        const len = Math.max(1, Math.floor(ctx.sampleRate * DUR));
        const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const band = ctx.createBiquadFilter();
        band.type = "bandpass";
        band.Q.value = 1.1;
        band.frequency.setValueAtTime(3400, t0);
        band.frequency.exponentialRampToValueAtTime(700, t0 + DUR);
        const crackleGain = ctx.createGain();
        const curve = new Float32Array(64);
        for (let i = 0; i < curve.length; i++) {
            const decay = 1 - i / curve.length;
            curve[i] =
                (Math.random() < 0.45
                    ? 0.25 + Math.random() * 0.75
                    : Math.random() * 0.15) * decay;
        }
        crackleGain.gain.setValueCurveAtTime(curve, t0, DUR);
        noise.connect(band);
        band.connect(crackleGain);
        crackleGain.connect(master);
        noise.start(t0);
        noise.stop(t0 + DUR);

        // Buzz: a low sawtooth with a wobbling pitch under the crackle.
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(140, t0);
        osc.frequency.linearRampToValueAtTime(90, t0 + DUR);
        const wobble = ctx.createOscillator();
        wobble.frequency.value = 55;
        const wobbleGain = ctx.createGain();
        wobbleGain.gain.value = 35;
        wobble.connect(wobbleGain);
        wobbleGain.connect(osc.frequency);
        const low = ctx.createBiquadFilter();
        low.type = "lowpass";
        low.frequency.value = 900;
        const buzzGain = ctx.createGain();
        buzzGain.gain.setValueAtTime(0.5, t0);
        buzzGain.gain.exponentialRampToValueAtTime(0.01, t0 + DUR);
        osc.connect(low);
        low.connect(buzzGain);
        buzzGain.connect(master);
        osc.start(t0);
        wobble.start(t0);
        osc.stop(t0 + DUR);
        wobble.stop(t0 + DUR);
    } catch (err) {
        /* sound is a bonus — the burst still plays without it */
    }
}

function addTapElectric(sheep) {
    // A tap (press + release in place, mouse or touch) makes Pikachu
    // electrify. A press that moves is a drag, not a tap: the drag
    // behaviour itself (the library's mouse drag and the touch drag
    // in makeDraggable) is not touched, and neither is his speed —
    // he keeps walking exactly as he was (Faz, 2 Dec 2026).
    const div = sheep.DOMdiv;
    if (!div) return;

    let press = null;

    div.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        press = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            t: performance.now(),
            moved: false,
        };
        const move = (ev) => {
            if (!press || ev.pointerId !== press.id) return;
            if (Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > 10) {
                press.moved = true;
            }
        };
        const end = (ev) => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", end);
            window.removeEventListener("pointercancel", end);
            if (!press || ev.pointerId !== press.id) {
                press = null;
                return;
            }
            const wasTap =
                ev.type === "pointerup" &&
                !press.moved &&
                performance.now() - press.t <= 600;
            press = null;
            if (wasTap) {
                electricBurst(sheep);
                playZapSound();
            }
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", end);
        window.addEventListener("pointercancel", end);
    });
}

function enhancePet(sheep) {
    makeDraggable(sheep);
    disableInfoPopup(sheep);
    addTapElectric(sheep);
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
        const newSheep = new window.eSheep(PET_OPTIONS);
        newSheep.Start(PET_XML);
        sheepInstances.push(newSheep);
        enhancePet(newSheep);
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

  const newSheep = new window.eSheep(PET_OPTIONS);
  newSheep.Start(PET_XML);
  sheepInstances.push(newSheep);
  enhancePet(newSheep);
}
