import "./shared/styles/cursors.css";
import "./shared/styles/file-picker.css";
import "./shared/styles/main.css";
import "./shared/styles/splash.css";
import "./shell/shutdown-screen.css";

import { initializeOS } from './system/os-init.js';

// Flag the inline boot fallback (in index.html) that the app bundle
// actually executed. If this never gets set, the bundle failed to load
// (e.g. the page was opened as a single file instead of served as a
// folder over HTTP) and the fallback explains that instead of hanging
// forever on "Initializing Windows 98...".
window.__azOSStarted = true;

initializeOS();
