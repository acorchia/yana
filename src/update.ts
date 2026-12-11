// Manual update check for the web app (PWA).
//
// The service worker (sw.js, Workbox) uses skipWaiting + clientsClaim, so a newly
// installed version takes control on its own; the page then reloads to show it.
// The browser may also have installed it in the background already, while this page
// still runs the old code: version.json then tells that a reload is needed.

import app from '../app.json';

/** Version of the code running in this page. */
const RUNNING_VERSION = app.expo.version;

export type UpdateResult = 'reloading' | 'upToDate' | 'offline' | 'unavailable';

const ACTIVATION_TIMEOUT_MS = 15000;

export async function checkForUpdate(): Promise<UpdateResult> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return 'unavailable';
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return 'unavailable';

  try {
    await registration.update();
  } catch {
    return 'offline';
  }

  const incoming = registration.installing ?? registration.waiting;
  if (!incoming) {
    const published = await fetchPublishedVersion();
    if (!published || !isNewer(published, RUNNING_VERSION)) return 'upToDate';
    // Already installed by the browser: only this page is behind.
    window.location.reload();
    return 'reloading';
  }

  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ACTIVATION_TIMEOUT_MS);
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });
  window.location.reload();
  return 'reloading';
}

// New-version notice.
//
// Every build writes version.json (scripts/write-version.js), which the service worker
// does not cache. The app fetches it at launch and when it comes back to the
// foreground, at most once per CHECK_INTERVAL_MS, and compares it with its own version.

const VERSION_URL = 'version.json';
const NOTIFIED_KEY = 'yana/notifiedVersion';
export const CHECK_INTERVAL_MS = 60 * 60 * 1000;

/** Version published on the server, or null when it cannot be read. */
export async function fetchPublishedVersion(): Promise<string | null> {
  try {
    const response = await fetch(VERSION_URL, { cache: 'no-store' });
    if (!response.ok) return null;
    const data: unknown = await response.json();
    const version = (data as { version?: unknown } | null)?.version;
    return typeof version === 'string' ? version : null;
  } catch {
    return null;
  }
}

/** True when version a ("1.2.0") is above version b, comparing numbers left to right. */
export function isNewer(a: string, b: string): boolean {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? 0;
    const y = pb[i] ?? 0;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    if (x !== y) return x > y;
  }
  return false;
}

/**
 * The published version if it is newer than the running one and the user has not
 * been told about it yet; it is then recorded as told, so each version is announced
 * once.
 */
export async function newVersionToAnnounce(): Promise<string | null> {
  if (typeof localStorage === 'undefined') return null;
  const published = await fetchPublishedVersion();
  if (!published || !isNewer(published, RUNNING_VERSION)) return null;
  try {
    if (localStorage.getItem(NOTIFIED_KEY) === published) return null;
    localStorage.setItem(NOTIFIED_KEY, published);
  } catch {
    return null;
  }
  return published;
}
