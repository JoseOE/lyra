import { useEffect, useRef, useState } from 'react';
import { Background } from './components/Background';
import { Controls } from './components/Controls';
import { DevicePicker } from './components/DevicePicker';
import { Icon } from './components/Icon';
import { LyricsPanel } from './components/LyricsPanel';
import { ProgressBar } from './components/ProgressBar';
import { VolumeControl } from './components/VolumeControl';
import { useFullscreen } from './hooks/useFullscreen';
import { useIdle } from './hooks/useIdle';
import { useLyrics } from './hooks/useLyrics';
import { usePlayback } from './hooks/usePlayback';
import { useWakeLock } from './hooks/useWakeLock';
import { handleCallback, isLoggedIn, login, logout } from './lib/auth';

export default function App() {
  const [ready, setReady] = useState(false);
  const [logged, setLogged] = useState(isLoggedIn());
  const [authError, setAuthError] = useState<string | null>(null);

  // Regreso desde Spotify con ?code=... o ?error=...
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const err = params.get('error');
    (async () => {
      try {
        if (err) setAuthError(`Spotify canceló el inicio de sesión: ${err}`);
        else if (code) {
          await handleCallback(code);
          setLogged(true);
        }
      } catch (e) {
        setAuthError((e as Error).message);
      } finally {
        if (code || err) window.history.replaceState(null, '', '/');
        setReady(true);
      }
    })();
  }, []);

  if (!ready) return null;

  if (!logged) {
    return (
      <main className="login">
        <h1>Lyra</h1>
        <p>Conecta tu cuenta de Spotify para empezar.</p>
        <button className="btn" onClick={() => login().catch((e: Error) => setAuthError(e.message))}>
          Iniciar sesión con Spotify
        </button>
        {authError && <p className="error">{authError}</p>}
      </main>
    );
  }

  return <Player onLogout={() => setLogged(false)} />;
}

function Player({ onLogout }: { onLogout: () => void }) {
  const pb = usePlayback(true);
  const [isFullscreen, toggleFullscreen] = useFullscreen();
  const idle = useIdle(3000);

  const playing = pb.state?.is_playing ?? false;
  useWakeLock(playing);

  // Si la sesión caducó sin poder renovarse, regresar al login.
  useEffect(() => {
    if (pb.error && !isLoggedIn()) onLogout();
  }, [pb.error, onLogout]);

  // Los avisos de error se quitan solos.
  useEffect(() => {
    if (!pb.error) return;
    const t = window.setTimeout(pb.clearError, 6000);
    return () => window.clearTimeout(t);
  }, [pb.error, pb.clearError]);

  // Atajos de teclado
  const pbRef = useRef(pb);
  useEffect(() => {
    pbRef.current = pb;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.isContentEditable || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return;
      if (t instanceof HTMLInputElement && (t.type !== 'range' || e.key.startsWith('Arrow'))) return;
      if (t instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const p = pbRef.current;
      switch (e.key) {
        case ' ':
          p.togglePlay();
          break;
        case 'ArrowRight':
          if (e.shiftKey) p.next();
          else p.seekBy(5000);
          break;
        case 'ArrowLeft':
          if (e.shiftKey) p.previous();
          else p.seekBy(-5000);
          break;
        case 'ArrowUp':
          p.changeVolume(5);
          break;
        case 'ArrowDown':
          p.changeVolume(-5);
          break;
        case 'f':
        case 'F':
          toggleFullscreen();
          break;
        case 's':
        case 'S':
          p.toggleShuffle();
          break;
        case 'r':
        case 'R':
          p.cycleRepeat();
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleFullscreen]);

  const state = pb.state;
  const track = state?.item ?? null;
  const cover = track?.album.images[0]?.url;
  const device = state?.device ?? null;
  const lyrics = useLyrics(track);
  const hasSynced = lyrics.result?.kind === 'synced';

  return (
    <div className={`app${idle && playing ? ' idle' : ''}`}>
      <Background cover={cover} playing={playing} hasLyric={hasSynced} />

      <header className="toolbar fade">
        <DevicePicker current={device} localId={pb.localDeviceId} load={pb.getDevices} onSelect={pb.transfer} />
        <button
          className="icon-btn"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
          title="Pantalla completa (F)"
        >
          <Icon name={isFullscreen ? 'exitFullscreen' : 'fullscreen'} size={20} />
        </button>
        <button
          className="pill"
          onClick={() => {
            logout();
            onLogout();
          }}
        >
          Cerrar sesión
        </button>
      </header>

      <section className="player">
        {track && state ? (
          <>
            <img className="cover" src={cover} alt={`Portada de ${track.album.name}`} />
            <div className="meta">
              <h1 className="title">{track.name}</h1>
              <p className="artist">{track.artists.map((a) => a.name).join(', ')}</p>
            </div>
            <ProgressBar duration={track.duration_ms} getPosition={pb.getPosition} onSeek={pb.seek} />
            <div className="fade">
              <Controls
                playing={playing}
                shuffle={state.shuffle_state}
                repeat={state.repeat_state}
                onTogglePlay={pb.togglePlay}
                onNext={pb.next}
                onPrevious={pb.previous}
                onShuffle={pb.toggleShuffle}
                onRepeat={pb.cycleRepeat}
              />
              <VolumeControl
                value={device?.volume_percent ?? null}
                enabled={pb.canChangeVolume}
                deviceName={device?.name ?? 'este dispositivo'}
                onChange={pb.setVolume}
                onPlayHere={pb.playHere}
              />
            </div>
          </>
        ) : pb.loaded ? (
          <div className="empty">
            <p>No hay nada sonando.</p>
            <p className="hint">Pon una canción en Spotify (PC o teléfono) o empieza a reproducir aquí.</p>
            <button className="btn" onClick={pb.playHere} disabled={!pb.localDeviceId}>
              {pb.localDeviceId ? 'Reproducir aquí en Lyra' : 'Preparando reproductor…'}
            </button>
          </div>
        ) : null}
      </section>

      <section className="lyrics">
        {track && (
          <LyricsPanel
            trackId={track.id}
            status={lyrics.status}
            result={lyrics.result}
            playing={playing}
            getPosition={pb.getPosition}
            onSeek={pb.seek}
            onRetry={lyrics.retry}
          />
        )}
      </section>

      {pb.error && (
        <button className="toast" onClick={pb.clearError}>
          {pb.error}
        </button>
      )}
    </div>
  );
}
