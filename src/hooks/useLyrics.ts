import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchLyrics, type LyricsResult } from '../lib/lyrics';
import type { Track } from '../lib/spotify';

export type LyricsStatus = 'idle' | 'loading' | 'done' | 'error';

/** Busca la letra cada vez que cambia la canción. */
export function useLyrics(track: Track | null) {
  const [status, setStatus] = useState<LyricsStatus>('idle');
  const [result, setResult] = useState<LyricsResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const forceNext = useRef(false);

  const id = track?.id ?? null;
  const name = track?.name ?? '';
  const artist = track?.artists[0]?.name ?? '';
  const album = track?.album.name ?? '';
  const durationMs = track?.duration_ms ?? 0;

  useEffect(() => {
    if (!id) {
      setStatus('idle');
      setResult(null);
      return;
    }
    let cancelled = false;
    const force = forceNext.current;
    forceNext.current = false;
    setStatus('loading');
    setResult(null);
    fetchLyrics({ id, name, artist, album, durationMs }, force)
      .then((r) => {
        if (cancelled) return;
        setResult(r);
        setStatus('done');
      })
      .catch(() => !cancelled && setStatus('error'));
    return () => {
      cancelled = true;
    };
  }, [id, name, artist, album, durationMs, attempt]);

  const retry = useCallback(() => {
    forceNext.current = true;
    setAttempt((a) => a + 1);
  }, []);

  return { status, result, retry };
}
