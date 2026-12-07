// Manual update check for the web app (PWA).
//
// The service worker (sw.js, Workbox) uses skipWaiting + clientsClaim, so a newly
// installed version takes control on its own; the page then reloads to show it.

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
  if (!incoming) return 'upToDate';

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
