import { sfx } from '../../core/audio';
import { LEVEL_IDS, LEVELS } from '../../core/levels';
import type { LevelId } from '../../core/types';
import { KURALS } from '../../data/kurals';
import { useBackHandler } from '../../platform/back';
import { isKuralUnlocked, isLevelUnlocked, starsOf, totalStars, useProgress } from '../../store/progress';

export function MapScreen({
  onBack,
  onPlay,
}: {
  onBack: () => void;
  onPlay: (kuralIndex: number, level: LevelId) => void;
}) {
  const p = useProgress();
  useBackHandler(() => {
    onBack();
    return true;
  });

  return (
    <div className="map">
      <header>
        <button className="ghost icon" onClick={onBack} aria-label="Back">
          ←
        </button>
        <h2>குறள் பயணம்</h2>
        <div className="pill">⭐ {totalStars(p)}</div>
      </header>
      <div className="map-list">
        {KURALS.map((k, i) => {
          const open = isKuralUnlocked(p, i);
          return (
            <div key={k.id} className={`kcard ${open ? '' : 'locked'}`}>
              <div className="khead">
                <span className="knum">{k.id}</span>
                <div>
                  <div className="kchap">{k.chapter}</div>
                  <div className="kchap-en">{k.chapterEn}</div>
                </div>
                {!open && <span className="lock">🔒</span>}
              </div>
              <div className="kline">{open ? k.lines[0].join(' ') : '• • • •'}</div>
              <div className="klevels">
                {LEVEL_IDS.map((l) => {
                  const lvOpen = open && isLevelUnlocked(p, k.id, l);
                  const s = starsOf(p, k.id, l);
                  return (
                    <button
                      key={l}
                      className="lv"
                      disabled={!lvOpen}
                      onClick={() => {
                        sfx.unlock();
                        sfx.tap();
                        onPlay(i, l);
                      }}
                    >
                      <b>{LEVELS[l].ta}</b>
                      <span>
                        {l} · {LEVELS[l].name}
                      </span>
                      <span className="lvstars">{lvOpen ? '★'.repeat(s) + '☆'.repeat(3 - s) : '🔒'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        <div className="small center">Clear Level 1 of a Kural to unlock the next one.</div>
      </div>
    </div>
  );
}
