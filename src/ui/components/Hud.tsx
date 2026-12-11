import { MAX_LIVES } from '../../core/levels';
import type { LevelConfig } from '../../core/types';
import { useStrings } from '../i18n';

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
  const t = useStrings();
  return (
    <div className="hud">
      <div className="pill lives" role="img" aria-label={t.lives(lives)}>
        {Array.from({ length: MAX_LIVES }, (_, i) => (
          <span key={i} className={i >= lives ? 'lost' : ''}>
            🍃
          </span>
        ))}
      </div>
      <div className="pill">
        {t.level} {level.id} · {t.levels[level.id]}
      </div>
      <div className="pill score">{score}</div>
      <button className="pause" onClick={onPause} aria-label={t.pause}>
        <i />
        <i />
      </button>
    </div>
  );
}
