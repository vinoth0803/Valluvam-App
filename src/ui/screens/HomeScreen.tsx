import { useEffect, useState } from 'react';
import { sfx } from '../../core/audio';
import { KURALS } from '../../data/kurals';
import { onInstallAvailable, promptInstall } from '../../platform/pwa';
import { useBackHandler } from '../../platform/back';
import { progress, totalStars, useProgress } from '../../store/progress';
import { Choice, Toggle } from '../components/Modal';
import { useStrings } from '../i18n';

export function HomeScreen({ onPlay, onAbout }: { onPlay: () => void; onAbout: () => void }) {
  const p = useProgress();
  const t = useStrings();
  const [canInstall, setCanInstall] = useState(false);
  useEffect(() => onInstallAvailable(setCanInstall), []);
  useBackHandler(() => false); // back on home = exit app

  const stars = totalStars(p);
  return (
    <div className="home">
      <div className="home-card">
        <div className="tag" lang="ta">
          குறள் எவ்வழியோ, வாழ்வு அவ்வழி
        </div>
        <h1>VALLUVAM</h1>
        <p className="lead">{t.lead}</p>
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
          {t.play}
        </button>
        <div className="toggles">
          <Toggle label={t.sound} on={p.settings.sound} onChange={(v) => progress.setSetting('sound', v)} />
          <Toggle label={t.vibrate} on={p.settings.haptics} onChange={(v) => progress.setSetting('haptics', v)} />
        </div>
        <Choice
          label={t.language}
          value={p.settings.lang}
          options={[
            ['ta', 'தமிழ்'],
            ['en', 'English'],
          ]}
          onChange={(v) => progress.setSetting('lang', v)}
        />
        <Choice
          label={t.graphics}
          value={p.settings.quality}
          options={[
            ['auto', t.auto],
            ['low', t.low],
            ['high', t.high],
          ]}
          onChange={(v) => progress.setSetting('quality', v)}
        />
        {canInstall && (
          <button className="ghost" onClick={() => promptInstall()}>
            {t.install}
          </button>
        )}
        <button className="ghost" onClick={onAbout}>
          {t.about}
        </button>
        <div className="small">{t.homeHint}</div>
      </div>
    </div>
  );
}
