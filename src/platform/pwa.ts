import { isNative } from './native';

/**
 * Layer 3 — PWA.
 * Service worker + "Install app" prompt. Skipped inside the Android app,
 * where Capacitor already serves the files locally.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface PwaStatus {
  /** a new version is downloaded and waiting */
  updateReady: boolean;
  /** first install finished: everything is cached */
  offlineReady: boolean;
}

let status: PwaStatus = { updateReady: false, offlineReady: false };
const statusListeners = new Set<() => void>();
function setStatus(next: Partial<PwaStatus>) {
  status = { ...status, ...next };
  statusListeners.forEach((l) => l());
}
let updateSW: ((reloadPage?: boolean) => Promise<void>) | null = null;

export const pwaStatus = {
  get: () => status,
  subscribe(cb: () => void) {
    statusListeners.add(cb);
    return () => {
      statusListeners.delete(cb);
    };
  },
  dismissUpdate: () => setStatus({ updateReady: false }),
  dismissOffline: () => setStatus({ offlineReady: false }),
};

/** activate the waiting service worker and reload */
export const applyUpdate = () => updateSW?.(true);

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<(can: boolean) => void>();
const notify = () => listeners.forEach((l) => l(!!deferred));

export async function initPWA() {
  if (isNative || !('serviceWorker' in navigator)) return;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
  try {
    const { registerSW } = await import('virtual:pwa-register');
    updateSW = registerSW({
      immediate: true,
      onNeedRefresh: () => setStatus({ updateReady: true }),
      onOfflineReady: () => setStatus({ offlineReady: true }),
    });
  } catch {
    /* SW not allowed here (e.g. sandboxed preview) — game still works */
  }
}

export function onInstallAvailable(cb: (can: boolean) => void) {
  listeners.add(cb);
  cb(!!deferred);
  return () => {
    listeners.delete(cb);
  };
}

export async function promptInstall() {
  if (!deferred) return false;
  await deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null;
  notify();
  return outcome === 'accepted';
}
