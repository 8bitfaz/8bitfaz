import { getItem, setItem, LOCAL_STORAGE_KEYS } from './local-storage.js';

const RESOLUTIONS = {
  "640 by 480": { width: 640, height: 480 },
  "800 by 600": { width: 800, height: 600 },
  "1024 by 768": { width: 1024, height: 768 },
  fit: { width: "100vw", height: "100vh" },
};

const DEFAULT_RESOLUTION = "fit";

let currentResolutionId = DEFAULT_RESOLUTION;

function getScreenElement() {
  return document.getElementById("screen");
}

function getAvailableResolutions() {
  return Object.keys(RESOLUTIONS);
}

function getCurrentResolutionId() {
  return currentResolutionId;
}

function setResolution(resolutionId) {
  if (!RESOLUTIONS[resolutionId]) {
    console.error(`Invalid resolution: ${resolutionId}`);
    return;
  }

  const screen = getScreenElement();
  if (!screen) {
    console.error("#screen element not found.");
    return;
  }

  if (resolutionId === "fit") {
    document.body.classList.add("fit-mode");
    // v15: in fit mode #screen is position:fixed (see main.css), so the
    // body no longer needs an explicit pixel height. The old code set
    // body height = innerHeight px and re-set it on EVERY window
    // resize — on iOS Safari the URL bar showing/hiding fires resize
    // mid-gesture, so the whole shell (and every window's clamp math)
    // lurched while the visitor was dragging a window.
    document.body.style.height = "";
    document.body.style.minHeight = "";
    screen.style.width = "100%";
    screen.style.height = "100%";
  } else {
    document.body.classList.remove("fit-mode");
    document.body.style.height = ""; // Revert to CSS default
    document.body.style.minHeight = ""; // Revert to CSS default
    const newResolution = RESOLUTIONS[resolutionId];
    screen.style.width =
      typeof newResolution.width === "number"
        ? `${newResolution.width}px`
        : newResolution.width;
    screen.style.height =
      typeof newResolution.height === "number"
        ? `${newResolution.height}px`
        : newResolution.height;
  }

  currentResolutionId = resolutionId;
  saveResolution(resolutionId);
  window.dispatchEvent(new Event("resize"));
}

function saveResolution(resolutionId) {
  setItem(LOCAL_STORAGE_KEYS.SCREEN_RESOLUTION, resolutionId);
}

function loadResolution() {
  return getItem(LOCAL_STORAGE_KEYS.SCREEN_RESOLUTION) || DEFAULT_RESOLUTION;
}

function initScreenManager() {
  const savedResolution = loadResolution();
  setResolution(savedResolution);

  // v15: no resize listener at all in fit mode — #screen is fixed to
  // the viewport by CSS, so there is nothing to keep in sync when iOS
  // Safari's URL bar shows/hides. (This listener used to rewrite the
  // body height on every resize, cascading into every open window.)
}

export {
  initScreenManager,
  getAvailableResolutions,
  setResolution,
  getCurrentResolutionId,
};
