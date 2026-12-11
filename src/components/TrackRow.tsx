import { useState } from 'react';
import { Icon } from './Icon';

interface Props {
  image?: string;
  title: string;
  subtitle?: string;
  duration?: number;
  active?: boolean;
  round?: boolean;
  onPlay?: () => void;
  onQueue?: () => Promise<boolean>;
}

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function TrackRow({ image, title, subtitle, duration, active, round, onPlay, onQueue }: Props) {
  const [queued, setQueued] = useState(false);
  return (
    <div className={`row${active ? ' active' : ''}${onPlay ? ' clickable' : ''}`}>
      <button className="row-main" onClick={onPlay} disabled={!onPlay}>
        {image ? (
          <img className={`row-img${round ? ' round' : ''}`} src={image} alt="" loading="lazy" />
        ) : (
          <span className={`row-img empty${round ? ' round' : ''}`} />
        )}
        <span className="row-text">
          <span className="row-title">{title}</span>
          {subtitle && <span className="row-sub">{subtitle}</span>}
        </span>
        {duration !== undefined && <span className="row-time">{formatTime(duration)}</span>}
      </button>
      {onQueue && (
        <button
          className="icon-btn row-action"
          aria-label="Agregar a la cola"
          title={queued ? 'Agregada a la cola' : 'Agregar a la cola'}
          onClick={async () => {
            if (await onQueue()) {
              setQueued(true);
              window.setTimeout(() => setQueued(false), 2000);
            }
          }}
        >
          <Icon name={queued ? 'check' : 'queueAdd'} size={18} />
        </button>
      )}
    </div>
  );
}
