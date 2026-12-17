/**
 * Host half of dsh-peak-indicator: nothing but the browser half's carrier.
 *
 * The clock, the price book and the JSON route live in the separate Host-only
 * package `dsh-peak-host`, which is already installed and verified across a
 * cold boot. This bundle exists only to carry the browser half, so it
 * registers no route, no tool, and no service of its own: if its activation
 * failed, only the status-bar chip would be missing — the profile and the
 * chat UI are unaffected.
 *
 * Until this file existed, the client half read `/plugins/dsh-peak-indicator/snapshot`
 * from THIS package's Host half; the chip now reads `/plugins/dsh-peak-host/status`
 * instead. Update the two constants together:
 * `client.src.js` → `ROUTE`, and `dsh-peak-host/index.js` → its route path.
 *
 * @module dsh-peak-indicator
 */

/** Export shape the Loader requires of a bundle row; the browser half does the work. */
export function apply() {}

export const name = 'dsh-peak-indicator'
