import { useEffect, useRef } from 'react';
import { moveFocus, type Dir } from '../lib/spatialNav';

const DIRS: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const BACK_KEYS = new Set(['Escape', 'Backspace', 'GoBack', 'BrowserBack']);
const BACK_CODES = new Set([461, 10009]); // botón Atrás de LG y Samsung

/**
 * En modo TV las flechas mueven el foco entre botones y "Atrás" cierra paneles.
 * Se escucha en fase de captura para adelantarse a los atajos de teclado normales.
 * onBack devuelve true si hizo algo (si no, el navegador maneja el botón Atrás).
 */
export function useTvNavigation(enabled: boolean, onBack: () => boolean) {
  const backRef = useRef(onBack);
  useEffect(() => {
    backRef.current = onBack;
  });

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const t = document.activeElement as HTMLElement | null;
      const dir = DIRS[e.key];
      if (dir) {
        const horizontal = dir === 'left' || dir === 'right';
        // Los controles deslizantes y las cajas de texto usan izquierda/derecha para sí mismos.
        if (horizontal && t instanceof HTMLInputElement && ['range', 'text', 'search'].includes(t.type)) return;
        if (horizontal && t?.getAttribute('role') === 'slider') return;
        // Listas desplegables: izquierda/derecha cambian la opción; arriba/abajo se mueven a otro control.
        if (t instanceof HTMLSelectElement && horizontal) {
          const i = t.selectedIndex + (dir === 'right' ? 1 : -1);
          if (i >= 0 && i < t.options.length) {
            const setValue = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
            setValue?.call(t, t.options[i].value);
            t.dispatchEvent(new Event('change', { bubbles: true }));
          }
          e.preventDefault();
          e.stopImmediatePropagation();
          return;
        }
        moveFocus(dir);
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      if (BACK_KEYS.has(e.key) || BACK_CODES.has(e.keyCode)) {
        if (e.key === 'Backspace' && t instanceof HTMLInputElement) return;
        if (backRef.current()) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [enabled]);
}
