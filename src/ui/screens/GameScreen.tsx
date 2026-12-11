import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { GameEngine } from '../../core/engine';
import { LEVELS, SCORE } from '../../core/levels';
import { idleRun, starsFor } from '../../core/rules';
import type { GameSnapshot, LevelId } from '../../core/types';
import { KURALS } from '../../data/kurals';
import { haptic, onAppPause } from '../../platform/native';
import { useBackHandler } from '../../platform/back';
import { progress } from '../../store/progress';
import { Hud } from '../components/Hud';
import { KuralPanel } from '../components/KuralPanel';
import { Modal, Stars } from '../components/Modal';

interface Props {
  engine: GameEngine;
  kuralIndex: number;
  level: LevelId;
  onExit: () => void;
  onGo: (kuralIndex: number, level: LevelId) => void;
}

type Overlay = null | 'pause' | 'done' | 'over';

function pickHidden(count: number, total: number) {
  const order = Array.from({ length: total }, (_, i) => i).sort(() => Math.random() - 0.5);
  return new Set(order.slice(0, count));
}

export function GameScreen({ engine, kuralIndex, level, onExit, onGo }: Props) {
  const kural = KURALS[kuralIndex];
  const L = LEVELS[level];
  const total = kural.lines[0].length + kural.lines[1].length;

  const [run, setRun] = useState(0);
  const [snap, setSnap] = useState<GameSnapshot>(idleRun);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [result, setResult] = useState<GameSnapshot | null>(null);
  const [hint, setHint] = useState(true);
  const hiddenCount = Math.round(L.hide * total);
  const [hidden, setHidden] = useState(() => pickHidden(hiddenCount, total));
  const panel = useRef<HTMLDivElement>(null);

  // Wire engine → React
  useEffect(() => {
    engine.setCallbacks({
      onState: setSnap,
      onCorrect: () => haptic.light(),
      onWrong: () => haptic.error(),
      onFirstMove: () => setHint(false),
      onComplete: (s) => {
        progress.record(kural.id, level, starsFor(s.mistakes), s.score);
        haptic.success();
        setResult(s);
        setOverlay('done');
      },
      onGameOver: () => setOverlay('over'),
    });
    return () => {
      engine.setCallbacks({});
      engine.toIdle();
    };
  }, [engine, kural.id, level]);

  // Start a run (and a fresh one every time `run` changes)
  useEffect(() => {
    engine.start(kural, level);
  }, [engine, kural, level, run]);

  const restart = () => {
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
  const nextKural = kuralIndex + 1 < KURALS.length ? kuralIndex + 1 : null;

  return (
    <div className="game">
      <Hud lives={snap.lives} score={snap.score} level={L} onPause={pause} />
      <KuralPanel ref={panel} kural={kural} idx={snap.idx} hidden={hidden} playing={snap.status === 'play'} />
      <div className="hint" style={{ opacity: hint && snap.status === 'play' ? 1 : 0 }}>
        ← Drag to move Valluvar →
      </div>

      {overlay === 'pause' && (
        <Modal>
          <h2>Paused</h2>
          <p className="tag">
            குறள் {kural.id} · Level {level}
          </p>
          <button onClick={resume}>Resume ▶</button>
          <div>
            <button className="ghost" onClick={restart}>
              Restart
            </button>
            <button className="ghost" onClick={onExit}>
              Map
            </button>
          </div>
        </Modal>
      )}

      {overlay === 'over' && (
        <Modal>
          <div className="emoji">😵‍💫</div>
          <h2>Out of palm leaves!</h2>
          <p className="body">Look at the Kural on top and try again. Order matters!</p>
          <button onClick={restart}>Try again</button>
          <button className="ghost" onClick={onExit}>
            Map
          </button>
        </Modal>
      )}

      {overlay === 'done' && result && (
        <Modal>
          <Stars n={stars} />
          <h2>குறள் நிறைவு!</h2>
          <div className="tag">
            Kural complete · Level {level} · {result.score} pts{perfect ? ` (perfect +${SCORE.perfect})` : ''}
          </div>
          <div className="kfull">
            {kural.lines[0].join(' ')}
            <br />
            {kural.lines[1].join(' ')}
          </div>
          <div className="mean">
            <div className="t">பொருள் · Tamil meaning</div>
            {kural.ta}
          </div>
          <div className="mean">
            <div className="t">English meaning</div>
            {kural.en}
          </div>
          <div className="mean">
            <div className="t">In real life</div>
            {kural.life}
          </div>
          {level < 3 ? (
            <button onClick={() => onGo(kuralIndex, (level + 1) as LevelId)}>
              Level {level + 1} · {LEVELS[(level + 1) as LevelId].name} ▶
            </button>
          ) : nextKural !== null ? (
            <button onClick={() => onGo(nextKural, 1)}>Next Kural ▶</button>
          ) : (
            <p className="body">
              <b>You mastered every Kural here! 🎉</b>
            </p>
          )}
          <div>
            <button className="ghost" onClick={restart}>
              Replay
            </button>
            <button className="ghost" onClick={onExit}>
              Map
            </button>
          </div>
          {!kural.verified && <div className="small">Draft content · to be verified</div>}
        </Modal>
      )}
    </div>
  );
}
