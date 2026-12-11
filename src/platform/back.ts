import { useEffect, useRef } from 'react';
import { onBackButton } from './native';

/**
 * Android back-button stack: the most recently mounted handler gets the press.
 * Return true = handled, false = let the app exit.
 */
const stack: Array<() => boolean> = [];

export function initBackButton() {
  return onBackButton(() => (stack.length ? stack[stack.length - 1]() : false));
}

export function useBackHandler(fn: () => boolean) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  useEffect(() => {
    const h = () => ref.current();
    stack.push(h);
    return () => {
      stack.splice(stack.indexOf(h), 1);
    };
  }, []);
}
