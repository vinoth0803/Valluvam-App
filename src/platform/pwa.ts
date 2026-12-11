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
    registerSW({ immediate: true });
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
