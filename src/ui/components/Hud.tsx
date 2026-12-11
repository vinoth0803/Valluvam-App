import { MAX_LIVES } from '../../core/levels';
import type { LevelConfig } from '../../core/types';

export function Hud({
  lives,
  score,
  level,
  onPause,
}: {
  lives: number;
  score: number;
  level: LevelConfig;
  onPause: () => void;
}) {
  return (
    <div className="hud">
      <div className="pill lives" aria-label={`${lives} lives`}>
        {Array.from({ length: MAX_LIVES }, (_, i) => (
          <span key={i} className={i >= lives ? 'lost' : ''}>
            🍃
          </span>
        ))}
      </div>
      <div className="pill">
        Lv {level.id} · {level.name}
      </div>
      <div className="pill score">{score}</div>
      <button className="pause" onClick={onPause} aria-label="Pause">
        <i />
        <i />
      </button>
    </div>
  );
}
