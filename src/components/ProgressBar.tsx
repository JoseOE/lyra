import { useRef, useState } from 'react';
import { useAnimationFrame } from '../hooks/useAnimationFrame';

function formatTime(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

interface Props {
  duration: number;
  getPosition: () => number;
  onSeek: (ms: number) => void;
}

/** Barra de progreso que se puede arrastrar. Se actualiza sola a 60 fps sin re-renderizar el resto de la app. */
export function ProgressBar({ duration, getPosition, onSeek }: Props) {
  const [position, setPosition] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useAnimationFrame(() => setPosition(getPosition()));

  const msAt = (clientX: number) => {
    const r = barRef.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * duration;
  };

  const shown = drag ?? position;
  const pct = duration ? (shown / duration) * 100 : 0;

  return (
    <div className="progress">
      <div
        ref={barRef}
        className={`bar${drag !== null ? ' dragging' : ''}`}
        role="slider"
        aria-label="Progreso de la canción"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration / 1000)}
        aria-valuenow={Math.round(shown / 1000)}
        onPointerDown={(e) => {
          if (!duration) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDrag(msAt(e.clientX));
        }}
        onPointerMove={(e) => drag !== null && setDrag(msAt(e.clientX))}
        onPointerUp={(e) => {
          if (drag === null) return;
          onSeek(msAt(e.clientX));
          setDrag(null);
        }}
        onPointerCancel={() => setDrag(null)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
          e.preventDefault();
          e.stopPropagation();
          const delta = e.key === 'ArrowRight' ? 10_000 : -10_000;
          onSeek(Math.min(duration, Math.max(0, getPosition() + delta)));
        }}
      >
        <div className="track">
          <div className="fill" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="times">
        <span>{formatTime(shown)}</span>
        <span>-{formatTime(duration - shown)}</span>
      </div>
    </div>
  );
}
