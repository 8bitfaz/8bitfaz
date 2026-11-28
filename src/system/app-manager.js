import { apps } from '../config/apps.js';
import {
  requestWaitState,
  releaseWaitState,
} from './busy-state-manager.js';
import { openApps } from '../system/application.js';
import { playSound } from './sound-manager.js';

const appManager = {
    runningApps: {},

    getRunningApps() {
        return this.runningApps;
    },

    getAppConfig(appId) {
        return apps.find((a) => a.id === appId);
    },

    closeApp(instanceKey) {
        const appInstance = this.runningApps[instanceKey];
        if (appInstance) {
            playSound("Close");
            // Remove the app from the registries first to prevent re-entry.
            delete this.runningApps[instanceKey];
            openApps.delete(instanceKey);
            document.dispatchEvent(new CustomEvent('app-closed', { detail: { appId: appInstance.id, instanceKey } }));

            // Now, perform the app-specific cleanup.
            if (appInstance.win) {
                appInstance.win.close(true); // Force close without firing onClosed.
            } else if (typeof appInstance._cleanup === 'function') {
                appInstance._cleanup(); // For non-windowed apps.
            }
        }
    }
};

export async function launchApp(appId, data = null) {
  const launchId = `launch-${appId}-${Date.now()}`;
  requestWaitState(launchId);

  const appConfig = appManager.getAppConfig(appId);
  playSound("Open");
  if (!appConfig) {
    console.error(`No application config found for ID: ${appId}`);
    releaseWaitState(launchId);
    return;
  }

  // Handle singleton apps that are already running
  const runningApp = appManager.runningApps[appId];
  if (runningApp && appConfig.isSingleton) {
    runningApp.launch(data); // This will handle focus or file loading
    // The app opened fine, so this tab is not stale for it any more:
    // clear its one-shot reload guard (see below).
    sessionStorageRemove(staleChunkReloadKey(appId));
    releaseWaitState(launchId);
    return runningApp;
  }

    try {
        if (appConfig.appClass) {
            let AppClass = appConfig.appClass;

            // Handle lazy loading if appClass is a loader function
            if (typeof AppClass === "function" && !AppClass.prototype) {
                const module = await AppClass();
                AppClass =
                    Object.values(module).find(
                        (exp) => typeof exp === "function" && exp.config,
                    ) || module.default;
            }

            if (!AppClass) {
                throw new Error(`Application class not found for app ID: ${appId}`);
            }

            const appInstance = new AppClass({ ...appConfig, id: appId });
            // The instance will register itself in runningApps during launch into its unique instanceKey
            await appInstance.launch(data);
            document.dispatchEvent(new CustomEvent('app-launched', { detail: { appId } }));
            // Launched fine: clear this app's one-shot reload guard so a
            // later redeploy can trigger a fresh reload for it.
            sessionStorageRemove(staleChunkReloadKey(appId));
            return appInstance;
        } else if (appConfig.action?.type === "function") {
            appConfig.action.handler(data);
        } else {
            console.error(`No application class or legacy action found for ID: ${appId}`);
        }
    } catch (error) {
        console.error(`Failed to launch app: ${appId}`, error);
        // Stale tab after a redeploy (28 Nov 2026): the page was loaded
        // before a new version went live, so the app's hashed chunk file
        // no longer exists on the server and the dynamic import 404s
        // ("Failed to fetch dynamically imported module"). That is what
        // Faz hit on desktop Chrome after the v4 push: Paint and Games
        // would not launch in a tab left open since v3, while a fresh
        // load worked. Reload once so the browser fetches the fresh
        // page and chunks, then re-open the app the visitor was
        // launching. The guard is per app, so one stale app reloading
        // does not stop a second stale app (e.g. Games after Paint)
        // from reloading too; and a successful launch clears it, so a
        // later redeploy can reload the same app again. If the relaunch
        // fails the same way, the guard is already set and the alert
        // below shows instead of looping.
        if (
            isStaleChunkError(error) &&
            !sessionStorageGet(staleChunkReloadKey(appId))
        ) {
            const relaunchData = typeof data === "string" ? data : null;
            sessionStorageSet(
                staleChunkReloadKey(appId),
                "1",
            );
            sessionStorageSet(
                "win98-relaunch-app",
                JSON.stringify({ appId, data: relaunchData }),
            );
            window.location.reload();
            return;
        }
        alert(`Could not launch ${appId}. See console for details.`);
    } finally {
        releaseWaitState(launchId);
    }
}

// A dynamic import failing because the hashed chunk file is gone from
// the server (the page predates a redeploy). The CSS for a chunk can
// share a hash across builds, so only the JS import failing counts.
function isStaleChunkError(error) {
    const message = String(error?.message || error || "");
    return /Failed to fetch dynamically imported module|Importing a module script failed|Failed to load module/i.test(
        message,
    );
}

// One-shot reload guard, per app: an app that already reloaded once
// for a stale chunk must not reload again for the same failure, or the
// page would loop if the chunk is genuinely broken.
function staleChunkReloadKey(appId) {
    return `win98-stale-chunk-reload:${appId}`;
}

function sessionStorageGet(key) {
    try {
        return window.sessionStorage.getItem(key);
    } catch {
        return null;
    }
}

function sessionStorageSet(key, value) {
    try {
        window.sessionStorage.setItem(key, value);
    } catch {
        // Storage unavailable (e.g. private mode) — the alert below
        // still shows, the page just will not auto-reload.
    }
}

function sessionStorageRemove(key) {
    try {
        window.sessionStorage.removeItem(key);
    } catch {
        // Storage unavailable — nothing to clear.
    }
}

export function handleAppAction(app) {
    launchApp(app.id, app.filePath);
}

// Export the manager for use in other modules
export { appManager };
