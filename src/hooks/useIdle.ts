import { useEffect, useState } from 'react';

/** true después de `ms` milisegundos sin mover el mouse, tocar ni teclear. */
export function useIdle(ms: number): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let timer = 0;
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), ms);
    };
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'wheel'] as const;
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    wake();
    return () => {
      events.forEach((e) => window.removeEventListener(e, wake));
      window.clearTimeout(timer);
    };
  }, [ms]);
  return idle;
}
