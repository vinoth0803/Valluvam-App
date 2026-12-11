import { useEffect, useSyncExternalStore } from 'react';
import { applyUpdate, pwaStatus } from '../../platform/pwa';
import { useStrings } from '../i18n';

const OFFLINE_MS = 4000;

/** Service worker notices. Stays silent in the Android app, where there is no service worker. */
export function PwaToast() {
  const t = useStrings();
  const { updateReady, offlineReady } = useSyncExternalStore(pwaStatus.subscribe, pwaStatus.get, pwaStatus.get);

  useEffect(() => {
    if (!offlineReady) return;
    const id = setTimeout(pwaStatus.dismissOffline, OFFLINE_MS);
    return () => clearTimeout(id);
  }, [offlineReady]);

  return (
    <div className="toast-area" role="status">
      {updateReady ? (
        <div className="toast">
          <span>{t.updateReady}</span>
          <button onClick={() => applyUpdate()}>{t.reload}</button>
          <button className="ghost" onClick={pwaStatus.dismissUpdate}>
            {t.later}
          </button>
        </div>
      ) : offlineReady ? (
        <div className="toast">{t.offlineReady}</div>
      ) : null}
    </div>
  );
}
