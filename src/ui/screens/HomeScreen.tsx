import { useEffect, useState } from 'react';
import { sfx } from '../../core/audio';
import { KURALS } from '../../data/kurals';
import { onInstallAvailable, promptInstall } from '../../platform/pwa';
import { useBackHandler } from '../../platform/back';
import { progress, totalStars, useProgress } from '../../store/progress';
import { Toggle } from '../components/Modal';

export function HomeScreen({ onPlay }: { onPlay: () => void }) {
  const p = useProgress();
  const [canInstall, setCanInstall] = useState(false);
  useEffect(() => onInstallAvailable(setCanInstall), []);
  useBackHandler(() => false); // back on home = exit app

  const stars = totalStars(p);
  return (
    <div className="home">
      <div className="home-card">
        <div className="tag">குறள் எவ்வழியோ, வாழ்வு அவ்வழி</div>
        <h1>VALLUVAM</h1>
        <p className="lead">
          Catch the words <b>in the right order</b> to complete the Kural.
        </p>
        <div className="progress-chip">
          ⭐ {stars} / {KURALS.length * 9}
        </div>
        <button
          className="big"
          onClick={() => {
            sfx.unlock();
            sfx.tap();
            onPlay();
          }}
        >
          Play ▶
        </button>
        <div className="toggles">
          <Toggle label="🔊 Sound" on={p.settings.sound} onChange={(v) => progress.setSetting('sound', v)} />
          <Toggle label="📳 Vibrate" on={p.settings.haptics} onChange={(v) => progress.setSetting('haptics', v)} />
        </div>
        {canInstall && (
          <button className="ghost" onClick={() => promptInstall()}>
            ⬇ Install app
          </button>
        )}
        <div className="small">Drag anywhere to move Valluvar · A wrong word costs a 🍃</div>
      </div>
    </div>
  );
}
