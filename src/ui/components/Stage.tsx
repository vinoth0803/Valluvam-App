import { useEffect, useRef } from 'react';
import { GameEngine } from '../../core/engine';

/** The painted backdrop + the WebGL canvas. Mounted once; the engine lives for the whole app. */
export function Stage({ onReady }: { onReady: (e: GameEngine | null) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const engine = new GameEngine(canvas.current!, wrap.current!);
    onReady(engine);
    if (import.meta.env.DEV) (window as unknown as { __engine: GameEngine }).__engine = engine; // for automated play-tests
    return () => {
      engine.dispose();
      onReady(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="stage" ref={wrap}>
      <div className="sky" />
      <div className="sun" />
      <svg className="temple" viewBox="0 0 400 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <g fill="#8a4b08">
          <path d="M20 100 L20 70 L30 70 L30 60 L60 60 L60 70 L70 70 L70 100Z" />
          <path d="M250 100 L256 80 L262 80 L266 64 L274 64 L278 48 L286 48 L290 32 L298 32 L302 18 L318 18 L322 32 L330 32 L334 48 L342 48 L346 64 L354 64 L358 80 L364 80 L370 100Z" />
          <rect x="303" y="10" width="14" height="8" rx="3" />
          <path d="M110 100 L116 84 L124 84 L128 72 L152 72 L156 84 L164 84 L170 100Z" />
          <rect x="0" y="96" width="400" height="4" />
        </g>
      </svg>
      <div className="ground" />
      <canvas ref={canvas} />
    </div>
  );
}
