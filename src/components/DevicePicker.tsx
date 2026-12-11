import { useEffect, useRef, useState } from 'react';
import type { Device } from '../lib/spotify';
import { Icon } from './Icon';

interface Props {
  current: Device | null;
  localId: string | null;
  load: () => Promise<Device[]>;
  onSelect: (deviceId: string) => void;
}

const TYPE_LABEL: Record<string, string> = {
  Computer: 'Computadora',
  Smartphone: 'Teléfono',
  Speaker: 'Bocina',
  TV: 'TV',
  Tablet: 'Tablet',
};

export function DevicePicker({ current, localId, load, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    load()
      .then(setDevices)
      .catch(() => setDevices([]))
      .finally(() => setLoading(false));
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open, load]);

  // Si Spotify todavía no lista a Lyra, se agrega a mano.
  const list =
    localId && !devices.some((d) => d.id === localId)
      ? [{ id: localId, name: 'Lyra', type: 'Computer', is_active: false, volume_percent: null }, ...devices]
      : devices;

  return (
    <div className="device-picker" ref={ref}>
      <button className="pill" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Icon name="devices" size={18} />
        <span>{current ? current.name : 'Sin dispositivo'}</span>
      </button>
      {open && (
        <div className="popover" role="menu">
          <p className="popover-title">Reproducir en</p>
          {loading && list.length === 0 && <p className="popover-empty">Buscando dispositivos…</p>}
          {!loading && list.length === 0 && (
            <p className="popover-empty">No hay dispositivos. Abre Spotify en tu PC o teléfono.</p>
          )}
          {list.map((d) => (
            <button
              key={d.id ?? d.name}
              role="menuitem"
              className={`device${d.id === current?.id ? ' active' : ''}`}
              disabled={!d.id}
              onClick={() => {
                if (d.id) onSelect(d.id);
                setOpen(false);
              }}
            >
              <span className="device-name">{d.id === localId ? 'Este navegador (Lyra)' : d.name}</span>
              <span className="device-type">{TYPE_LABEL[d.type] ?? d.type}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
