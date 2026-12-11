import { useEffect, useRef, type ReactNode } from 'react';
import { IS_TV } from '../lib/platform';
import { focusEl, focusFirst } from '../lib/spatialNav';
import { Icon } from './Icon';

interface Props {
  open: boolean;
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  side?: 'left' | 'right';
}

/** Panel lateral de vidrio esmerilado. */
export function Drawer({ open, title, onClose, children, side = 'right' }: Props) {
  const ref = useRef<HTMLElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  // Con el control de la TV: al abrir, el foco entra al panel; al cerrar, regresa al botón que lo abrió.
  useEffect(() => {
    if (!IS_TV) return;
    if (open) {
      returnTo.current = document.activeElement as HTMLElement | null;
      // Primero el contenido; si aún está cargando, las pestañas o el botón de cerrar.
      const t = window.setTimeout(
        () => focusFirst(ref.current?.querySelector('.drawer-body')) || focusFirst(ref.current),
        360,
      );
      return () => window.clearTimeout(t);
    }
    const back = returnTo.current;
    if (back && document.contains(back)) focusEl(back);
    returnTo.current = null;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <aside ref={ref} className={`drawer ${side}${open ? ' open' : ''}`} aria-hidden={!open} inert={!open}>
      <header className="drawer-head">
        <div className="drawer-title">{title}</div>
        <button className="icon-btn" onClick={onClose} aria-label="Cerrar panel">
          <Icon name="close" size={20} />
        </button>
      </header>
      <div className="drawer-body">{children}</div>
    </aside>
  );
}
