import { useEffect, useRef } from 'react';

/** Ejecuta cb en cada cuadro de animación (~60 veces por segundo). */
export function useAnimationFrame(cb: () => void) {
  const cbRef = useRef(cb);
  useEffect(() => {
    cbRef.current = cb;
  });
  useEffect(() => {
    let id = 0;
    const loop = () => {
      cbRef.current();
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, []);
}
