import { useEffect, type ReactNode } from 'react';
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
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <aside className={`drawer ${side}${open ? ' open' : ''}`} aria-hidden={!open} inert={!open}>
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
