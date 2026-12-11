import { useEffect, useState } from 'react';
import type { GameEngine } from '../core/engine';
import type { LevelId } from '../core/types';
import { setSoundEnabled } from '../core/audio';
import { hideSplash, onReducedMotion, setHapticsEnabled } from '../platform/native';
import { initBackButton } from '../platform/back';
import { useProgress } from '../store/progress';
import { PwaToast } from './components/PwaToast';
import { chapterOf, paalOfChapter } from '../data/kurals';
import { Stage } from './components/Stage';
import { AboutScreen } from './screens/AboutScreen';
import { HomeScreen } from './screens/HomeScreen';
import { MapScreen, type MapPlace } from './screens/MapScreen';
import { GameScreen } from './screens/GameScreen';

export type Route =
  | { name: 'home' }
  | ({ name: 'map' } & MapPlace)
  | { name: 'about' }
  | { name: 'game'; kuralIndex: number; level: LevelId };

/** the chapter of a Kural, with that Kural selected */
function mapAt(kural: number): Route {
  const chapter = chapterOf(kural);
  return { name: 'map', paal: paalOfChapter(chapter).number, chapter, kural };
}

/** Layer 2 — React UI. Screens + HUD on top of the always-running 3D stage. */
export default function App() {
  const [engine, setEngine] = useState<GameEngine | null>(null);
  const [ready, setReady] = useState(false);
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const { settings } = useProgress();

  useEffect(() => {
    setSoundEnabled(settings.sound);
    setHapticsEnabled(settings.haptics);
    document.documentElement.lang = settings.lang;
  }, [settings]);
  useEffect(() => initBackButton(), []);
  useEffect(() => engine?.setQuality(settings.quality), [engine, settings.quality]);
  useEffect(() => (engine ? onReducedMotion((on) => engine.setReducedMotion(on)) : undefined), [engine]);

  // Tamil fonts must be ready before word tiles are drawn onto canvas textures
  useEffect(() => {
    const fonts = Promise.all([
      document.fonts.load('700 68px "Baloo Thambi 2"', 'அகர'),
      document.fonts.load('700 68px "Noto Sans Tamil"', 'அகர'),
    ]);
    Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))])
      .catch(() => {})
      .finally(() => {
        setReady(true);
        hideSplash();
      });
  }, []);

  return (
    <div id="app">
      <Stage onReady={setEngine} />
      {!ready || !engine ? (
        <div className="loading">VALLUVAM</div>
      ) : route.name === 'home' ? (
        <HomeScreen onPlay={() => setRoute({ name: 'map' })} onAbout={() => setRoute({ name: 'about' })} />
      ) : route.name === 'about' ? (
        <AboutScreen onBack={() => setRoute({ name: 'home' })} />
      ) : route.name === 'map' ? (
        <MapScreen
          place={route}
          onMove={(place) => setRoute({ name: 'map', ...place })}
          onBack={() => setRoute({ name: 'home' })}
          onPlay={(kuralIndex, level) => setRoute({ name: 'game', kuralIndex, level })}
        />
      ) : (
        <GameScreen
          key={`${route.kuralIndex}-${route.level}`}
          engine={engine}
          kuralIndex={route.kuralIndex}
          level={route.level}
          // back on the map, show the Kural just played
          onExit={() => setRoute(mapAt(route.kuralIndex + 1))}
          onGo={(kuralIndex, level) => setRoute({ name: 'game', kuralIndex, level })}
        />
      )}
      {/* never over a game in progress: reloading would lose the run */}
      {route.name !== 'game' && <PwaToast />}
    </div>
  );
}
