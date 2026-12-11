import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { GameEngine } from '../../core/engine';
import { COMBO_MIN, LEVELS, PEEK_MS, SCORE } from '../../core/levels';
import { earnsDiamond, idleRun, starsFor } from '../../core/rules';
import type { GameSnapshot, LevelId } from '../../core/types';
import { chapterOf, KURALS, kuralWords, LOVE_PAAL, paalOfChapter } from '../../data/kurals';
import { haptic, onAppPause } from '../../platform/native';
import { useBackHandler } from '../../platform/back';
import { progress, useProgress } from '../../store/progress';
import { Hud } from '../components/Hud';
import { KuralPanel } from '../components/KuralPanel';
import { Modal, Stars } from '../components/Modal';
import { ReadAloud } from '../components/ReadAloud';
import { useStrings } from '../i18n';

interface Props {
  engine: GameEngine;
  kuralIndex: number;
  level: LevelId;
  onExit: () => void;
  onGo: (kuralIndex: number, level: LevelId) => void;
}

type Overlay = null | 'pause' | 'done' | 'over';

const MISSED_MS = 1500;

function pickHidden(count: number, total: number) {
  const order = Array.from({ length: total }, (_, i) => i).sort(() => Math.random() - 0.5);
  return new Set(order.slice(0, count));
}

export function GameScreen({ engine, kuralIndex, level, onExit, onGo }: Props) {
  const t = useStrings();
  const { showLove, sound } = useProgress().settings;
  const kural = KURALS[kuralIndex];
  const L = LEVELS[level];
  const total = kuralWords(kural).length;

  const [run, setRun] = useState(0);
  const [snap, setSnap] = useState<GameSnapshot>(idleRun);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [result, setResult] = useState<GameSnapshot | null>(null);
  const [hint, setHint] = useState(true);
  const [peeking, setPeeking] = useState(false);
  const [missed, setMissed] = useState<{ index: number } | null>(null);
  const hiddenCount = Math.round(L.hide * total);
  const [hidden, setHidden] = useState(() => pickHidden(hiddenCount, total));
  const [announcement, setAnnouncement] = useState('');
  const panel = useRef<HTMLDivElement>(null);

  // Wire engine → React
  useEffect(() => {
    engine.setCallbacks({
      onState: setSnap,
      onCorrect: (index) => {
        setAnnouncement(`${t.correct}: ${kuralWords(kural)[index]}`);
        haptic.light();
        setMissed(null);
      },
      onMissed: (index) => setMissed({ index }),
      onWrong: (lives) => {
        haptic.error();
        setAnnouncement(`${t.wrong}. ${t.lives(lives)}`);
      },
      onFirstMove: () => setHint(false),
      onComplete: (s) => {
        setAnnouncement(t.completeTitle);
        progress.record(kural.id, level, starsFor(s.mistakes), s.score, earnsDiamond(LEVELS[level], s));
        haptic.success();
        setResult(s);
        setOverlay('done');
      },
      onGameOver: () => {
        setAnnouncement(t.outTitle);
        setOverlay('over');
      },
    });
    return () => {
      engine.setCallbacks({});
      engine.toIdle();
    };
  }, [engine, kural, level, t]);

  // Start a run (and a fresh one every time `run` changes)
  useEffect(() => {
    engine.start(kural, level);
  }, [engine, kural, level, run]);

  // The peek is hidden while paused, and its time starts again on resume
  useEffect(() => {
    if (!peeking || overlay) return;
    const id = setTimeout(() => setPeeking(false), PEEK_MS);
    return () => clearTimeout(id);
  }, [peeking, overlay]);

  useEffect(() => {
    if (!missed) return;
    const id = setTimeout(() => setMissed(null), MISSED_MS);
    return () => clearTimeout(id);
  }, [missed]);

  const restart = () => {
    setPeeking(false);
    setMissed(null);
    setAnnouncement('');
    setOverlay(null);
    setResult(null);
    setHint(true);
    setHidden(pickHidden(hiddenCount, total));
    setRun((r) => r + 1);
  };

  // Tell the engine where words should start falling (just under the Kural panel)
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    const update = () => engine.setSpawnTop(el.offsetTop + el.offsetHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [engine]);

  const pause = useCallback(() => {
    if (engine.state.status === 'play') {
      engine.pause();
      setOverlay('pause');
    }
  }, [engine]);
  const resume = () => {
    engine.resume();
    setOverlay(null);
  };

  // Auto-pause when the app goes to background / tab hidden
  useEffect(() => onAppPause(pause), [pause]);

  // Android back: close pause → pause game → leave
  useBackHandler(() => {
    if (overlay === 'pause') resume();
    else if (snap.status === 'play') pause();
    else onExit();
    return true;
  });

  const stars = result ? starsFor(result.mistakes) : 0;
  const perfect = result?.mistakes === 0;
  // do not walk a child into the love poetry unless it has been turned on
  const next = KURALS[kuralIndex + 1];
  const isLove = (id: number) => paalOfChapter(chapterOf(id)).number === LOVE_PAAL;
  const nextKural = next && (showLove || !isLove(next.id) || isLove(kural.id)) ? kuralIndex + 1 : null;

  const playing = snap.status === 'play';

  return (
    <div className="game">
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>
      {/* nothing behind a dialog can be focused */}
      <div inert={overlay !== null}>
        <Hud lives={snap.lives} score={snap.score} level={L} onPause={pause} />
        <KuralPanel
          ref={panel}
          kural={kural}
          idx={snap.idx}
          hidden={hidden}
          playing={playing}
          peeking={peeking && !overlay}
          missed={missed?.index ?? null}
        >
          {L.peeks > 0 && (
            <button
              className="ghost peek-btn"
              disabled={!playing || snap.peeksUsed >= L.peeks}
              onClick={() => {
                if (engine.peek()) setPeeking(true);
              }}
            >
              {t.peek}
            </button>
          )}
        </KuralPanel>
      </div>
      {playing && snap.combo >= COMBO_MIN && (
        <div className="combo" key={snap.combo}>
          {t.combo} ×{snap.combo}
        </div>
      )}
      <div className="hint" style={{ opacity: hint && playing ? 1 : 0 }}>
        {t.dragHint}
      </div>

      {overlay === 'pause' && (
        <Modal>
          <h2>{t.paused}</h2>
          <p className="tag">
            {t.kural} {kural.id} · {t.level} {level}
          </p>
          <button onClick={resume}>{t.resume}</button>
          <div>
            <button className="ghost" onClick={restart}>
              {t.restart}
            </button>
            <button className="ghost" onClick={onExit}>
              {t.map}
            </button>
          </div>
        </Modal>
      )}

      {overlay === 'over' && (
        <Modal>
          <div className="emoji">😵‍💫</div>
          <h2>{t.outTitle}</h2>
          <p className="body">{t.outBody}</p>
          <button onClick={restart}>{t.tryAgain}</button>
          <button className="ghost" onClick={onExit}>
            {t.map}
          </button>
        </Modal>
      )}

      {overlay === 'done' && result && (
        <Modal>
          <Stars n={stars} />
          <h2>{t.completeTitle}</h2>
          <div className="tag">
            {t.level} {level} · {result.score} {t.points}
            {perfect ? ` (${t.perfect} +${SCORE.perfect})` : ''}
          </div>
          {earnsDiamond(L, result) && <div className="diamond">{t.diamond}</div>}
          <div className="kfull" lang="ta">
            {kural.lines[0].join(' ')}
            <br />
            {kural.lines[1].join(' ')}
          </div>
          <ReadAloud kuralId={kural.id} text={kuralWords(kural).join(' ')} label={t.readAloud} autoPlay={sound} />
          {kural.ta && (
            <div className="mean">
              <div className="t">{t.tamilMeaning}</div>
              <div lang="ta">{kural.ta}</div>
            </div>
          )}
          {kural.en && (
            <div className="mean">
              <div className="t">{t.englishMeaning}</div>
              <div lang="en">{kural.en}</div>
            </div>
          )}
          {kural.life && (
            <div className="mean">
              <div className="t">{t.realLife}</div>
              <div lang="en">{kural.life}</div>
            </div>
          )}
          {level < 3 ? (
            <button onClick={() => onGo(kuralIndex, (level + 1) as LevelId)}>
              {t.level} {level + 1} · {t.levels[(level + 1) as LevelId]} ▶
            </button>
          ) : nextKural !== null ? (
            <button onClick={() => onGo(nextKural, 1)}>{t.nextKural}</button>
          ) : (
            <p className="body">
              <b>{t.mastered}</b>
            </p>
          )}
          <div>
            <button className="ghost" onClick={restart}>
              {t.replay}
            </button>
            <button className="ghost" onClick={onExit}>
              {t.map}
            </button>
          </div>
          {!kural.verified && <div className="small">{t.draft}</div>}
        </Modal>
      )}
    </div>
  );
}
