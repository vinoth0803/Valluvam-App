import { version } from '../../../package.json';
import { useBackHandler } from '../../platform/back';
import { useStrings } from '../i18n';

export function AboutScreen({ onBack }: { onBack: () => void }) {
  const t = useStrings();
  useBackHandler(() => {
    onBack();
    return true;
  });

  return (
    <div className="map">
      <header>
        <button className="ghost icon" onClick={onBack} aria-label={t.back}>
          ←
        </button>
        <h2>{t.about}</h2>
        <span className="pill">v{version}</span>
      </header>
      <div className="map-list">
        <div className="mean">
          <p>{t.aboutIntro}</p>
        </div>
        <div className="mean">
          <div className="t">{t.privacy}</div>
          <ul>
            {t.privacyPoints.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
