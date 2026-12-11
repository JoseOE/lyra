import type { LyricLine } from '@applemusic-like-lyrics/core';
import { LyricPlayer } from '@applemusic-like-lyrics/react';
import { useRef, useState } from 'react';
import { useAnimationFrame } from '../hooks/useAnimationFrame';
import { useSettings } from '../hooks/useSettings';
import type { LyricsStatus } from '../hooks/useLyrics';
import type { LyricsResult } from '../lib/lyrics';

interface Props {
  /** Desfase manual en ms (se ajusta en Personalizar → Letra) */
  offset: number;
  status: LyricsStatus;
  result: LyricsResult | null;
  playing: boolean;
  getPosition: () => number;
  onSeek: (ms: number) => void;
  onRetry: () => void;
}

export function LyricsPanel({ offset, status, result, playing, getPosition, onSeek, onRetry }: Props) {
  if (status === 'loading' || status === 'idle') {
    return <p className="lyrics-msg dim">Buscando letra…</p>;
  }
  if (status === 'error') {
    return (
      <div className="lyrics-msg">
        <p>No se pudo conectar con el servicio de letras.</p>
        <button className="pill" onClick={onRetry}>Reintentar</button>
      </div>
    );
  }
  if (!result || result.kind === 'none') {
    return (
      <div className="lyrics-msg">
        <p>No encontré la letra de esta canción.</p>
        <button className="pill" onClick={onRetry}>Buscar de nuevo</button>
      </div>
    );
  }
  if (result.kind === 'instrumental') {
    return <p className="lyrics-msg">Instrumental</p>;
  }
  if (result.kind === 'plain') {
    return (
      <div className="plain-lyrics">
        <p className="plain-note">Letra sin sincronizar</p>
        {result.text.map((line, i) => (line.trim() ? <p key={i}>{line}</p> : <br key={i} />))}
      </div>
    );
  }

  return (
    <SyncedLyrics lines={result.lines} playing={playing} offset={offset} getPosition={getPosition} onSeek={onSeek} />
  );
}

interface SyncedProps {
  lines: LyricLine[];
  playing: boolean;
  offset: number;
  getPosition: () => number;
  onSeek: (ms: number) => void;
}

/** Letra sincronizada con el componente LyricPlayer de AMLL. */
function SyncedLyrics({ lines, playing, offset, getPosition, onSeek }: SyncedProps) {
  const { settings } = useSettings();
  const [time, setTime] = useState(0);
  const [seeking, setSeeking] = useState(false);
  const last = useRef({ t: 0, at: performance.now() });

  useAnimationFrame(() => {
    const now = performance.now();
    const t = Math.max(0, Math.round(getPosition() - offset));
    const expected = last.current.t + (playing ? now - last.current.at : 0);
    // Un salto grande (seek, cambio de canción) se le avisa a AMLL para que reacomode sin animar todo el recorrido.
    const jumped = Math.abs(t - expected) > 1000;
    last.current = { t, at: now };
    setTime(t);
    setSeeking(jumped);
  });

  return (
    <LyricPlayer
      className="amll"
      lyricLines={lines}
      currentTime={time}
      isSeeking={seeking}
      playing={playing}
      alignAnchor="center"
      alignPosition={0.4}
      enableSpring={settings.lyricsSpring}
      enableBlur={settings.lyricsBlur}
      enableScale={settings.lyricsZoom}
      wordFadeWidth={0.5}
      onLyricLineClick={(e) => {
        const line = lines[e.lineIndex];
        if (line) onSeek(Math.max(0, line.startTime + offset));
      }}
    />
  );
}
