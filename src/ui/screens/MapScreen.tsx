import { useState } from 'react';
import { useStrings } from '../i18n';
import { sfx } from '../../core/audio';
import { LEVEL_IDS } from '../../core/levels';
import type { Kural, LevelId } from '../../core/types';
import { groupByChapter, KURALS } from '../../data/kurals';
import { useBackHandler } from '../../platform/back';
import {
  isKuralUnlocked,
  isLevelUnlocked,
  starsOf,
  totalStars,
  useProgress,
  type Progress,
} from '../../store/progress';

const CHAPTERS = groupByChapter(KURALS);

interface Props {
  onBack: () => void;
  onPlay: (kuralIndex: number, level: LevelId) => void;
}

export function MapScreen({ onBack, onPlay }: Props) {
  const p = useProgress();
  const t = useStrings();
  useBackHandler(() => {
    onBack();
    return true;
  });

  // Open the chapter the player has reached; the rest start collapsed.
  const [open, setOpen] = useState(() => {
    let reached = 0;
    KURALS.forEach((_, i) => {
      if (isKuralUnlocked(p, i)) reached = i;
    });
    return new Set([KURALS[reached].chapter]);
  });
  const toggle = (name: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(name)) next.add(name);
      return next;
    });

  return (
    <div className="map">
      <header>
        <button className="ghost icon" onClick={onBack} aria-label={t.back}>
          ←
        </button>
        <h2>{t.journey}</h2>
        <div className="pill">⭐ {totalStars(p)}</div>
      </header>
      <div className="map-list">
        {CHAPTERS.map((ch, ci) => {
          const expanded = open.has(ch.name);
          const stars = ch.items.reduce(
            (sum, { kural }) => sum + LEVEL_IDS.reduce((a, l) => a + starsOf(p, kural.id, l), 0),
            0,
          );
          return (
            <section key={ch.name} className="chapter">
              <button
                className="chapter-head"
                aria-expanded={expanded}
                aria-controls={`chapter-${ci}`}
                onClick={() => toggle(ch.name)}
              >
                <span className="chev" aria-hidden="true">
                  {expanded ? '▾' : '▸'}
                </span>
                <span className="chapter-name">
                  <b>{ch.name}</b>
                  <small>{ch.nameEn}</small>
                </span>
                <span className="chapter-stars">
                  ⭐ {stars} / {ch.items.length * LEVEL_IDS.length * 3}
                </span>
              </button>
              <div id={`chapter-${ci}`} hidden={!expanded}>
                {ch.items.map(({ kural, index }) => (
                  <KuralCard key={kural.id} kural={kural} index={index} p={p} onPlay={onPlay} />
                ))}
              </div>
            </section>
          );
        })}
        <div className="small center">{t.unlockHint}</div>
      </div>
    </div>
  );
}

function KuralCard({
  kural: k,
  index,
  p,
  onPlay,
}: { kural: Kural; index: number; p: Progress } & Pick<Props, 'onPlay'>) {
  const t = useStrings();
  const open = isKuralUnlocked(p, index);
  return (
    <div className={`kcard ${open ? '' : 'locked'}`}>
      <div className="khead">
        <span className="knum">{k.id}</span>
        <div className="kline">{open ? k.lines[0].join(' ') : '• • • •'}</div>
        {!open && (
          <span className="lock" role="img" aria-label={t.locked}>
            🔒
          </span>
        )}
        {p.diamonds[k.id] && <span className="lock">💎</span>}
      </div>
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
                onPlay(index, l);
              }}
            >
              <b>{t.levels[l]}</b>
              <span>
                {t.level} {l}
              </span>
              <span className="lvstars">{lvOpen ? '★'.repeat(s) + '☆'.repeat(3 - s) : '🔒'}</span>
            </button>
          );
        })}
      </div>
      {!k.verified && <div className="small center">{t.draft}</div>}
    </div>
  );
}
