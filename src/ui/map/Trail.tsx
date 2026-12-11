import { useEffect, useRef, type ReactNode } from 'react';

/** vertical distance between two stops, px */
const STEP = 112;
/** how far the road swings either side of the middle, % of the width */
const SWING = 26;

const xAt = (i: number) => 50 + SWING * Math.sin((i * Math.PI) / 2.5);
const yAt = (i: number) => i * STEP + STEP / 2;

interface Props<T> {
  items: readonly T[];
  keyOf: (item: T) => number;
  render: (item: T) => ReactNode;
  /** the stop Valluvar is standing at */
  current?: number;
}

/** A winding road with one stop per item. */
export function Trail<T>({ items, keyOf, render, current }: Props<T>) {
  const here = useRef<HTMLDivElement>(null);
  // bring the player's stop into view when the map opens
  useEffect(() => {
    here.current?.scrollIntoView({ block: 'center' });
  }, []);

  const height = items.length * STEP + 24; // room for a two-line name under the last stop
  const road = items
    .map((_, i) =>
      i === 0
        ? `M ${xAt(0)} ${yAt(0)}`
        : `C ${xAt(i - 1)} ${yAt(i - 1) + STEP / 2} ${xAt(i)} ${yAt(i) - STEP / 2} ${xAt(i)} ${yAt(i)}`,
    )
    .join(' ');

  return (
    <div className="trail" style={{ height }}>
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
        <path className="road" d={road} vectorEffect="non-scaling-stroke" />
        <path className="road-dash" d={road} vectorEffect="non-scaling-stroke" />
      </svg>
      {items.map((item, i) => {
        const isHere = keyOf(item) === current;
        return (
          <div key={keyOf(item)} ref={isHere ? here : undefined} style={{ left: `${xAt(i)}%`, top: yAt(i) }}>
            {render(item)}
            {isHere && (
              <img
                className={`here ${xAt(i) > 50 ? 'left' : 'right'}`}
                src={`${import.meta.env.BASE_URL}mascot/valluvar.webp`}
                alt=""
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
