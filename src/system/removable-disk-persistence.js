/**
 * Removable-disk handles — session-only (round 4, 28 Nov 2026).
 *
 * A visitor can mount one of their own folders as a drive for the
 * session (that still works — the mount itself lives in memory), but
 * the handle is never written to IndexedDB any more, so no mounted
 * drive is restored on refresh. The old "removable-disks-db" database
 * is deleted at boot (see session-only.js).
 *
 * The three exports keep their old signatures so the callers
 * (drive-manager.js, drive-service.js, zenfs-init.js) work unchanged.
 */

/**
 * Saves a directory handle for a specific drive letter.
 * Session-only: deliberately a no-op — handles are never persisted.
 * @param {string} letter - Drive letter (e.g., 'F')
 * @param {FileSystemDirectoryHandle} handle
 * @returns {Promise<void>}
 */
export async function saveDiskHandle(letter, handle) {
    return;
}

/**
 * Removes a directory handle for a specific drive letter.
 * Session-only: nothing is persisted, so nothing to remove.
 * @param {string} letter - Drive letter (e.g., 'F')
 * @returns {Promise<void>}
 */
export async function removeDiskHandle(letter) {
    return;
}

/**
 * Retrieves all persisted directory handles.
 * Session-only: always empty — no handles are ever persisted.
 * @returns {Promise<Object>} Mapping of drive letter to handle
 */
export async function getAllDiskHandles() {
    return {};
}
