import { useState } from 'react';
import { sfx } from '../../core/audio';
import { LEVEL_IDS } from '../../core/levels';
import type { LevelId } from '../../core/types';
import {
  CHAPTERS,
  KURALS,
  KURALS_PER_CHAPTER,
  kuralIds,
  LOVE_PAAL,
  PAALS,
  paalChapters,
  paalOfChapter,
  type Paal,
} from '../../data/kurals';
import { useBackHandler } from '../../platform/back';
import {
  chapterProgress,
  currentChapter,
  currentKural,
  isKuralUnlocked,
  isLevelUnlocked,
  progress,
  starsOf,
  totalStars,
  useProgress,
} from '../../store/progress';
import { Toggle } from '../components/Modal';
import { useStrings } from '../i18n';
import { Trail } from '../map/Trail';

/** where on the journey the player is looking */
export interface MapPlace {
  paal?: number;
  chapter?: number;
  /** the Kural to show selected in a chapter */
  kural?: number;
}

interface Props {
  place: MapPlace;
  onMove: (place: MapPlace) => void;
  onBack: () => void;
  onPlay: (kuralIndex: number, level: LevelId) => void;
}

const STARS_PER_KURAL = LEVEL_IDS.length * 3;

/** The Kural journey: three lands (Paals) → a road of Adhikarams → a road of ten Kurals. */
export function MapScreen({ place, onMove, onBack, onPlay }: Props) {
  const p = useProgress();
  const t = useStrings();
  const { lang } = p.settings;
  const paal = place.chapter
    ? paalOfChapter(place.chapter)
    : place.paal
      ? PAALS.find((x) => x.number === place.paal)
      : undefined;
  const chapter = place.chapter ? CHAPTERS[place.chapter - 1] : undefined;

  // one step back up the journey; from the top it leaves the map
  const up = () => {
    if (chapter) onMove({ paal: paal?.number });
    else if (paal) onMove({});
    else onBack();
  };
  useBackHandler(() => {
    up();
    return true;
  });

  const title = chapter ? chapter.name : paal ? paal.name : t.journey;
  const subtitle = chapter
    ? `${t.chapter} ${chapter.number} · ${chapter.nameEn}`
    : paal
      ? paal.nameEn
      : lang === 'ta'
        ? ''
        : 'திருக்குறள்';

  return (
    <div className="map">
      <header>
        <button className="ghost icon" onClick={up} aria-label={t.back}>
          ←
        </button>
        <div className="map-title">
          <h2>{title}</h2>
          {subtitle && <small>{subtitle}</small>}
        </div>
        <div className="pill">⭐ {totalStars(p)}</div>
      </header>

      {/* keyed so that each level of the map starts at its own scroll position */}
      {chapter ? (
        <ChapterRoad key={`c${chapter.number}`} chapter={chapter.number} start={place.kural} onPlay={onPlay} />
      ) : paal ? (
        <Land key={`p${paal.number}`} paal={paal} onOpen={(n) => onMove({ paal: paal.number, chapter: n })} />
      ) : (
        <World key="world" onOpen={(n) => onMove({ paal: n })} />
      )}
    </div>
  );
}

function World({ onOpen }: { onOpen: (paal: number) => void }) {
  const p = useProgress();
  const t = useStrings();
  const paals = PAALS.filter((x) => x.number !== LOVE_PAAL || p.settings.showLove);

  return (
    <div className="map-list world">
      {paals.map((paal) => {
        const chapters = paalChapters(paal);
        const cleared = chapters.reduce((n, c) => n + chapterProgress(p, c.number).cleared, 0);
        const total = chapters.length * KURALS_PER_CHAPTER;
        return (
          <button key={paal.number} className={`land land-${paal.number}`} onClick={() => onOpen(paal.number)}>
            <b>{paal.name}</b>
            <span>{paal.nameEn}</span>
            <small>
              {t.chapters(chapters.length)} · {t.kuralsCleared(cleared, total)}
            </small>
            <i className="bar">
              <i style={{ width: `${(100 * cleared) / total}%` }} />
            </i>
          </button>
        );
      })}
      <div className="love-setting">
        <Toggle label={t.showLove} on={p.settings.showLove} onChange={(v) => progress.setSetting('showLove', v)} />
      </div>
    </div>
  );
}

function Land({ paal, onOpen }: { paal: Paal; onOpen: (chapter: number) => void }) {
  const p = useProgress();
  const t = useStrings();
  const current = currentChapter(p, paal);

  return (
    <div className="map-list">
      {paal.iyals.map((iyal) => (
        <section key={iyal.name} className="iyal">
          <h3>
            <b>{iyal.name}</b>
            <small>{iyal.nameEn}</small>
          </h3>
          <Trail
            items={iyal.chapters}
            keyOf={(c) => c.number}
            current={current}
            render={(c) => {
              const { cleared, stars } = chapterProgress(p, c.number);
              const done = cleared === KURALS_PER_CHAPTER;
              return (
                <button
                  className={`stop ${done ? 'done' : cleared ? 'started' : ''} ${c.number === current ? 'now' : ''}`}
                  aria-label={`${t.chapter} ${c.number}: ${c.name}`}
                  onClick={() => {
                    sfx.unlock();
                    sfx.tap();
                    onOpen(c.number);
                  }}
                >
                  <span className="dot">{done ? '✓' : c.number}</span>
                  <span className="name">{c.name}</span>
                  <span className="meta">
                    ⭐ {stars} / {KURALS_PER_CHAPTER * STARS_PER_KURAL}
                  </span>
                </button>
              );
            }}
          />
        </section>
      ))}
    </div>
  );
}

function ChapterRoad({ chapter, start, onPlay }: { chapter: number; start?: number } & Pick<Props, 'onPlay'>) {
  const p = useProgress();
  const t = useStrings();
  const current = currentKural(p, chapter);
  const [selected, setSelected] = useState(start ?? current);
  const kural = KURALS[selected - 1];
  const open = isKuralUnlocked(p, selected - 1);

  return (
    <>
      <div className="map-list">
        <Trail
          items={kuralIds(chapter)}
          keyOf={(id) => id}
          current={current}
          render={(id) => {
            const unlocked = isKuralUnlocked(p, id - 1);
            const best = Math.max(...LEVEL_IDS.map((l) => starsOf(p, id, l)));
            return (
              <button
                className={`stop ${starsOf(p, id, 1) ? 'done' : ''} ${unlocked ? '' : 'locked'} ${id === current ? 'now' : ''}`}
                aria-label={`${t.kural} ${id}${unlocked ? '' : ` · ${t.locked}`}`}
                aria-pressed={id === selected}
                onClick={() => {
                  sfx.unlock();
                  sfx.tap();
                  setSelected(id);
                }}
              >
                <span className="dot">{unlocked ? id : '🔒'}</span>
                <span className="meta">
                  {'★'.repeat(best)}
                  {p.diamonds[id] ? ' 💎' : ''}
                </span>
              </button>
            );
          }}
        />
      </div>

      <div className="kcard">
        <div className="khead">
          <span className="knum">{kural.id}</span>
          <div className="kline" lang="ta">
            {open ? (
              <>
                {kural.lines[0].join(' ')}
                <br />
                {kural.lines[1].join(' ')}
              </>
            ) : (
              '• • • •'
            )}
          </div>
        </div>
        <div className="klevels">
          {LEVEL_IDS.map((l) => {
            const lvOpen = open && isLevelUnlocked(p, kural.id, l);
            const s = starsOf(p, kural.id, l);
            return (
              <button
                key={l}
                className="lv"
                disabled={!lvOpen}
                onClick={() => {
                  sfx.unlock();
                  sfx.tap();
                  onPlay(kural.id - 1, l);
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
        {open ? (
          !kural.verified && <div className="small center">{t.draft}</div>
        ) : (
          <div className="small center">{t.unlockHint}</div>
        )}
      </div>
    </>
  );
}
