import { useEffect, useRef, useState } from 'react';
import { handleCallback, isLoggedIn, login, logout } from './lib/auth';
import { getPlaybackState, type PlaybackState } from './lib/spotify';

const POLL_MS = 2000;

function formatTime(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [logged, setLogged] = useState(isLoggedIn());
  const [error, setError] = useState<string | null>(null);
  const [playback, setPlayback] = useState<PlaybackState | null>(null);
  const [progress, setProgress] = useState(0);
  // Último progreso que reportó Spotify y el momento en que llegó: entre consultas se interpola localmente.
  const sync = useRef({ progress: 0, at: 0, playing: false, duration: 0 });

  // 1) Regreso desde Spotify con ?code=... o ?error=...
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const err = params.get('error');
    (async () => {
      try {
        if (err) setError(`Spotify canceló el inicio de sesión: ${err}`);
        else if (code) {
          await handleCallback(code);
          setLogged(true);
        }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        if (code || err) window.history.replaceState(null, '', '/');
        setReady(true);
      }
    })();
  }, []);

  // 2) Consultar qué está sonando cada 2 s
  useEffect(() => {
    if (!logged) return;
    let alive = true;
    const tick = async () => {
      try {
        const state = await getPlaybackState();
        if (!alive) return;
        setPlayback(state);
        sync.current = {
          progress: state?.progress_ms ?? 0,
          at: performance.now(),
          playing: state?.is_playing ?? false,
          duration: state?.item?.duration_ms ?? 0,
        };
        setError(null);
      } catch (e) {
        if (!alive) return;
        setError((e as Error).message);
        if (!isLoggedIn()) setLogged(false);
      }
    };
    tick();
    const id = setInterval(tick, POLL_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [logged]);

  // 3) Avance suave del progreso a 60 fps (base para sincronizar la letra en la Fase 3)
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const { progress: p, at, playing, duration } = sync.current;
      const now = playing ? p + (performance.now() - at) : p;
      setProgress(duration ? Math.min(now, duration) : now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!ready) return null;

  if (!logged) {
    return (
      <main className="login">
        <h1>Lyra</h1>
        <p>Conecta tu cuenta de Spotify para empezar.</p>
        <button
          className="btn"
          onClick={() => login().catch((e: Error) => setError(e.message))}
        >
          Iniciar sesión con Spotify
        </button>
        {error && <p className="error">{error}</p>}
      </main>
    );
  }

  const track = playback?.item ?? null;
  const cover = track?.album.images[0]?.url;
  const duration = track?.duration_ms ?? 0;

  return (
    <div className="app">
      {cover && <div className="bg" style={{ backgroundImage: `url(${cover})` }} />}
      <div className="bg-shade" />

      <section className="player">
        {track ? (
          <>
            <img className="cover" src={cover} alt={`Portada de ${track.album.name}`} />
            <div className="meta">
              <h1 className="title">{track.name}</h1>
              <p className="artist">{track.artists.map((a) => a.name).join(', ')}</p>
            </div>
            <div className="progress">
              <div className="bar">
                <div className="fill" style={{ width: duration ? `${(progress / duration) * 100}%` : 0 }} />
              </div>
              <div className="times">
                <span>{formatTime(progress)}</span>
                <span>-{formatTime(duration - progress)}</span>
              </div>
            </div>
            <p className="device">
              {playback?.is_playing ? 'Reproduciendo' : 'En pausa'} en {playback?.device?.name ?? '—'}
            </p>
          </>
        ) : (
          <p className="empty">
            No hay nada sonando. Pon una canción en Spotify (PC o teléfono) y aparecerá aquí.
          </p>
        )}
      </section>

      <section className="lyrics">
        <p className="placeholder">La letra sincronizada aparecerá aquí (Fase 3).</p>
      </section>

      <button
        className="logout"
        onClick={() => {
          logout();
          setLogged(false);
          setPlayback(null);
        }}
      >
        Cerrar sesión
      </button>
      {error && <p className="error floating">{error}</p>}
    </div>
  );
}
