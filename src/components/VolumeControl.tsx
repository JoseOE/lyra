import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { SUPPORTS_SDK } from '../lib/platform';
import { Icon } from './Icon';

interface Props {
  value: number | null;
  /** false cuando Spotify no deja cambiar el volumen del dispositivo actual */
  enabled: boolean;
  deviceName: string;
  onChange: (value: number) => void;
  onPlayHere: () => void;
}

export function VolumeControl({ value, enabled, deviceName, onChange, onPlayHere }: Props) {
  const [local, setLocal] = useState(value ?? 50);
  const dragging = useRef(false);
  const beforeMute = useRef(50);

  useEffect(() => {
    if (!dragging.current && value !== null) setLocal(value);
  }, [value]);

  if (!enabled) {
    return (
      <div className="volume-note">
        <Icon name="volume" size={18} />
        <span title="Spotify no deja que otras apps cambien el volumen de este dispositivo">
          Volumen desde <strong>{deviceName}</strong>
        </span>
        {SUPPORTS_SDK && (
          <button className="pill small" onClick={onPlayHere}>Escuchar en Lyra</button>
        )}
      </div>
    );
  }

  const set = (v: number) => {
    setLocal(v);
    onChange(v);
  };

  return (
    <div className="volume">
      <button
        className="icon-btn"
        aria-label={local > 0 ? 'Silenciar' : 'Quitar silencio'}
        onClick={() => {
          if (local > 0) {
            beforeMute.current = local;
            set(0);
          } else set(beforeMute.current || 50);
        }}
      >
        <Icon name={local > 0 ? 'volume' : 'muted'} size={20} />
      </button>
      <input
        type="range"
        min={0}
        max={100}
        value={local}
        aria-label="Volumen"
        style={{ '--val': `${local}%` } as CSSProperties}
        onPointerDown={() => (dragging.current = true)}
        onPointerUp={() => (dragging.current = false)}
        onChange={(e) => set(Number(e.target.value))}
      />
    </div>
  );
}
