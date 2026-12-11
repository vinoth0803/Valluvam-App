import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';

/**
 * Layer 4 — native bridge.
 * Everything the UI needs from the device goes through here.
 * On Android it uses Capacitor plugins; in the browser/PWA it falls back to web APIs.
 */
export const isNative = Capacitor.isNativePlatform();
export const platform = Capacitor.getPlatform(); // 'android' | 'ios' | 'web'

let hapticsOn = true;
export function setHapticsEnabled(on: boolean) {
  hapticsOn = on;
}

const vibrate = (p: number | number[]) => {
  try {
    navigator.vibrate?.(p);
  } catch {
    /* ignore */
  }
};

export const haptic = {
  light() {
    if (!hapticsOn) return;
    if (isNative) Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    else vibrate(15);
  },
  error() {
    if (!hapticsOn) return;
    if (isNative) Haptics.notification({ type: NotificationType.Error }).catch(() => {});
    else vibrate(80);
  },
  success() {
    if (!hapticsOn) return;
    if (isNative) Haptics.notification({ type: NotificationType.Success }).catch(() => {});
    else vibrate([20, 40, 20]);
  },
};

export async function initNative() {
  if (!isNative) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#2a1a0c' });
  } catch {
    /* ignore */
  }
}

export async function hideSplash() {
  if (isNative) await SplashScreen.hide().catch(() => {});
}

/**
 * Android hardware back button.
 * handler returns true if it handled the press; otherwise the app exits.
 */
export function onBackButton(handler: () => boolean): () => void {
  if (!isNative) return () => {};
  const p = CapApp.addListener('backButton', () => {
    if (!handler()) CapApp.exitApp();
  });
  return () => {
    p.then((h) => h.remove());
  };
}

/** App goes to background / comes back (also covers browser tab switching) */
export function onAppPause(cb: () => void): () => void {
  const vis = () => {
    if (document.hidden) cb();
  };
  document.addEventListener('visibilitychange', vis);
  const p = isNative ? CapApp.addListener('pause', cb) : null;
  return () => {
    document.removeEventListener('visibilitychange', vis);
    p?.then((h) => h.remove());
  };
}

/** Follows the system "reduce motion" / "remove animations" setting (also honoured by the Android WebView) */
export function onReducedMotion(cb: (reduced: boolean) => void): () => void {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  const change = () => cb(query.matches);
  change();
  query.addEventListener('change', change);
  return () => query.removeEventListener('change', change);
}
