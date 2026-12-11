import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Background } from './components/Background';
import { Controls } from './components/Controls';
import { DevicePicker } from './components/DevicePicker';
import { Icon } from './components/Icon';
import { Landing } from './components/Landing';
import { LibraryPanel, type LibraryTab } from './components/LibraryPanel';
import { LyricsPanel } from './components/LyricsPanel';
import { ProgressBar } from './components/ProgressBar';
import { SettingsPanel } from './components/SettingsPanel';
import { VolumeControl } from './components/VolumeControl';
import { useFullscreen } from './hooks/useFullscreen';
import { useIdle } from './hooks/useIdle';
import { useLyrics } from './hooks/useLyrics';
import { useTvNavigation } from './hooks/useTvNavigation';
import { SUPPORTS_SDK, usePlayback } from './hooks/usePlayback';
import { SettingsContext, useSettings } from './hooks/useSettings';
import { useWakeLock } from './hooks/useWakeLock';
import { handleCallback, isLoggedIn, login, logout } from './lib/auth';
import { thumb } from './lib/library';
import { getOffset, saveOffset } from './lib/lyrics';
import { IS_TV } from './lib/platform';
import { focusFirst } from './lib/spatialNav';
import { ensureFont, loadSettings, saveSettings, type Settings } from './lib/settings';

export default function App() {
  const [ready, setReady] = useState(false);
  const [logged, setLogged] = useState(isLoggedIn());
  const [authError, setAuthError] = useState<string | null>(null);
  const [settings, setSettings] = useState<Settings>(loadSettings);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);
  const replace = useCallback((s: Settings) => {
    saveSettings(s);
    setSettings(s);
  }, []);
  const ctx = useMemo(() => ({ settings, update, replace }), [settings, update, replace]);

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
    return <Landing error={authError} onLogin={() => login().catch((e: Error) => setAuthError(e.message))} />;
  }

  return (
    <SettingsContext.Provider value={ctx}>
      <Player onLogout={() => setLogged(false)} />
    </SettingsContext.Provider>
  );
}

type Panel = 'library' | 'settings' | null;

function Player({ onLogout }: { onLogout: () => void }) {
  const pb = usePlayback(true);
  const { settings, update } = useSettings();
  const [isFullscreen, toggleFullscreen] = useFullscreen();
  const [panel, setPanel] = useState<Panel>(null);
  const [libraryTab, setLibraryTab] = useState<LibraryTab>('queue');
  const idle = useIdle(settings.hideAfter > 0 ? settings.hideAfter * 1000 : 1e12);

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

  // Control de la TV: flechas entre botones y "Atrás" cierra el panel abierto.
  const panelRef = useRef<Panel>(null);
  useEffect(() => {
    panelRef.current = panel;
  }, [panel]);
  useTvNavigation(IS_TV, () => {
    if (!panelRef.current) return false;
    setPanel(null);
    return true;
  });

  // En la TV, el foco empieza en Play (o en el primer botón si no hay nada sonando).
  const hasTrack = !!pb.state?.item;
  useEffect(() => {
    if (!IS_TV || !pb.loaded) return;
    const t = window.setTimeout(() => {
      if (document.activeElement && document.activeElement !== document.body) return;
      const play = document.querySelector<HTMLElement>('.player .icon-btn.play, .mini .icon-btn.play');
      if (play) play.focus({ preventScroll: true });
      else focusFirst(document.querySelector('.player') ?? undefined);
    }, 300);
    return () => window.clearTimeout(t);
  }, [pb.loaded, hasTrack]);

  const openLibrary = useCallback((tab: LibraryTab) => {
    setLibraryTab(tab);
    setPanel('library');
  }, []);
  const closePanel = useCallback(() => setPanel(null), []);

  // Atajos de teclado
  const latest = useRef({ pb, settings, panel });
  useEffect(() => {
    latest.current = { pb, settings, panel };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.isContentEditable || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return;
      if (t instanceof HTMLInputElement && (t.type !== 'range' || e.key.startsWith('Arrow'))) return;
      if (t instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const { pb: p, settings: s, panel: open } = latest.current;
      const isPlaying = p.state?.is_playing ?? false;
      switch (e.key) {
        case 'MediaPlayPause':
          p.togglePlay();
          break;
        case 'MediaPlay':
          if (!isPlaying) p.togglePlay();
          break;
        case 'MediaPause':
        case 'MediaStop':
          if (isPlaying) p.togglePlay();
          break;
        case 'MediaTrackNext':
          p.next();
          break;
        case 'MediaTrackPrevious':
          p.previous();
          break;
        case 'MediaFastForward':
          p.seekBy(10_000);
          break;
        case 'MediaRewind':
          p.seekBy(-10_000);
          break;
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
        case 'l':
        case 'L':
          update({ lyricsOnly: !s.lyricsOnly });
          break;
        case 'q':
        case 'Q':
          if (open === 'library') setPanel(null);
          else openLibrary('queue');
          break;
        case '/':
          openLibrary('search');
          break;
        case ',':
          setPanel(open === 'settings' ? null : 'settings');
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleFullscreen, update, openLibrary]);

  const state = pb.state;
  const track = state?.item ?? null;
  const cover = track?.album.images[0]?.url;
  const device = state?.device ?? null;
  const lyrics = useLyrics(track);

  // Desfase manual de la letra (por canción); se ajusta en Personalizar → Letra.
  const trackId = track?.id ?? null;
  const [offset, setOffset] = useState(0);
  useEffect(() => setOffset(trackId ? getOffset(trackId) : 0), [trackId]);
  const changeOffset = useCallback(
    (ms: number) => {
      if (!trackId) return;
      const v = Math.round(ms / 50) * 50;
      setOffset(v);
      saveOffset(trackId, v);
    },
    [trackId],
  );
  const hasSynced = lyrics.result?.kind === 'synced';
  const fontStack = ensureFont(settings.lyricsFont);

  const style = {
    '--accent': settings.accent,
    '--bg-dim': settings.bgDim,
    '--blur': `${settings.bgBlur}px`,
    '--lyrics-font': fontStack,
    '--lyrics-scale': settings.lyricsScale,
  } as CSSProperties;

  const classes = [
    'app',
    idle && playing && !panel ? 'idle' : '',
    settings.lyricsOnly ? 'lyrics-only' : '',
    settings.textColor === 'dark' ? 'text-dark' : '',
    settings.lyricsAlign === 'center' ? 'align-center' : '',
    panel ? 'panel-open' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const controls = state && (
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
  );

  return (
    <div className={classes} style={style}>
      <Background cover={cover} playing={playing} hasLyric={hasSynced} />

      <header className="toolbar fade">
        <button className="icon-btn" onClick={() => openLibrary('queue')} aria-label="Biblioteca" title="Cola, playlists y búsqueda (Q)">
          <Icon name="library" size={20} />
        </button>
        <button className="icon-btn" onClick={() => openLibrary('search')} aria-label="Buscar" title="Buscar (/)">
          <Icon name="search" size={20} />
        </button>
        <button
          className={`icon-btn${settings.lyricsOnly ? ' on' : ''}`}
          onClick={() => update({ lyricsOnly: !settings.lyricsOnly })}
          aria-label="Modo solo letra"
          title="Modo solo letra (L)"
        >
          <Icon name="lyrics" size={20} />
        </button>
        <button className="icon-btn" onClick={() => setPanel('settings')} aria-label="Personalizar" title="Personalizar (,)">
          <Icon name="settings" size={20} />
        </button>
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
          Salir
        </button>
      </header>

      {!settings.lyricsOnly && (
        <section className="player">
          {track && state ? (
            <div className="now-card">
              <img className="cover" src={cover} alt={`Portada de ${track.album.name}`} />
              <div className="now-overlay">
                <div className="meta">
                  <h1 className="title">{track.name}</h1>
                  <p className="artist">{track.artists.map((a) => a.name).join(', ')}</p>
                </div>
                <ProgressBar duration={track.duration_ms} getPosition={pb.getPosition} onSeek={pb.seek} />
                <div className="fade overlay-controls">
                  {controls}
                  <VolumeControl
                    value={device?.volume_percent ?? null}
                    enabled={pb.canChangeVolume}
                    deviceName={device?.name ?? 'este dispositivo'}
                    onChange={pb.setVolume}
                    onPlayHere={pb.playHere}
                  />
                </div>
              </div>
            </div>
          ) : pb.loaded ? (
            <div className="empty">
              <p>No hay nada sonando.</p>
              {SUPPORTS_SDK ? (
                <>
                  <p className="hint">Pon una canción en Spotify, búscala aquí o empieza a reproducir en Lyra.</p>
                  <div className="empty-actions">
                    <button className="btn" onClick={pb.playHere} disabled={!pb.localDeviceId}>
                      {pb.localDeviceId ? 'Reproducir aquí en Lyra' : 'Preparando reproductor…'}
                    </button>
                    <button className="pill" onClick={() => openLibrary('playlists')}>Ver mis playlists</button>
                  </div>
                </>
              ) : IS_TV ? (
                <>
                  <p className="hint">
                    Pon una canción desde la app de Spotify de la TV o desde tu teléfono, o elígela aquí (necesitas tener Spotify abierto en alguno).
                  </p>
                  <div className="empty-actions">
                    <button className="btn" onClick={() => openLibrary('playlists')}>Mis playlists</button>
                    <button className="pill" onClick={() => openLibrary('search')}>Buscar</button>
                  </div>
                </>
              ) : (
                <p className="hint">Abre la app de Spotify en tu teléfono y pon una canción; Lyra la mostrará aquí.</p>
              )}
            </div>
          ) : null}
        </section>
      )}

      <section className="lyrics">
        {track && (
          <LyricsPanel
            offset={offset}
            status={lyrics.status}
            result={lyrics.result}
            playing={playing}
            getPosition={pb.getPosition}
            onSeek={pb.seek}
            onRetry={lyrics.retry}
          />
        )}
        {settings.lyricsOnly && !track && pb.loaded && <p className="lyrics-msg">No hay nada sonando.</p>}
      </section>

      {settings.lyricsOnly && track && state && (
        <div className="mini fade">
          <img src={thumb(track.album.images, 64)} alt="" />
          <div className="mini-text">
            <strong>{track.name}</strong>
            <span>{track.artists.map((a) => a.name).join(', ')}</span>
          </div>
          <div className="mini-controls">{controls}</div>
          <div className="mini-progress">
            <ProgressBar duration={track.duration_ms} getPosition={pb.getPosition} onSeek={pb.seek} />
          </div>
        </div>
      )}

      <LibraryPanel open={panel === 'library'} tab={libraryTab} onTab={setLibraryTab} onClose={closePanel} pb={pb} />
      <SettingsPanel
        open={panel === 'settings'}
        onClose={closePanel}
        offset={trackId && lyrics.result?.kind === 'synced' ? offset : null}
        onOffset={changeOffset}
      />

      {pb.error && (
        <button className="toast" onClick={pb.clearError}>
          {pb.error}
        </button>
      )}
    </div>
  );
}
