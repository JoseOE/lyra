import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getMe,
  getMyPlaylists,
  getPlaylistTracks,
  getQueue,
  LIKED_ID,
  playlistTotal,
  search,
  thumb,
  type Playlist,
  type SearchResults,
  type SearchType,
} from '../lib/library';
import type { Track } from '../lib/spotify';
import type { Playback } from '../hooks/usePlayback';
import { IS_TV } from '../lib/platform';
import { Drawer } from './Drawer';
import { Icon } from './Icon';
import { TrackRow } from './TrackRow';

export type LibraryTab = 'queue' | 'playlists' | 'search';

interface Props {
  open: boolean;
  tab: LibraryTab;
  onTab: (tab: LibraryTab) => void;
  onClose: () => void;
  pb: Playback;
}

const TABS: { id: LibraryTab; label: string }[] = [
  { id: 'queue', label: 'Cola' },
  { id: 'playlists', label: 'Playlists' },
  { id: 'search', label: 'Buscar' },
];

const artists = (t: Track) => t.artists.map((a) => a.name).join(', ');

export function LibraryPanel({ open, tab, onTab, onClose, pb }: Props) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={
        <nav className="tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={`tab${tab === t.id ? ' on' : ''}`}
              onClick={() => onTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
      }
    >
      {open && tab === 'queue' && <QueueView pb={pb} />}
      {open && tab === 'playlists' && <PlaylistsView pb={pb} />}
      {/* La búsqueda se mantiene montada para no perder lo escrito */}
      <div hidden={tab !== 'search'}>
        <SearchView pb={pb} active={open && tab === 'search'} />
      </div>
    </Drawer>
  );
}

// ---------------- Cola ----------------
function QueueView({ pb }: { pb: Playback }) {
  const [data, setData] = useState<{ current: Track | null; queue: Track[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const trackId = pb.state?.item?.id;

  useEffect(() => {
    let cancelled = false;
    getQueue()
      .then((d) => !cancelled && setData(d))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [trackId]);

  if (error) return <p className="panel-msg">{error}</p>;
  if (!data) return <p className="panel-msg">Cargando…</p>;

  return (
    <div className="list">
      <p className="list-label">Sonando</p>
      {data.current ? (
        <TrackRow
          active
          image={thumb(data.current.album.images)}
          title={data.current.name}
          subtitle={artists(data.current)}
          duration={data.current.duration_ms}
        />
      ) : (
        <p className="panel-msg">Nada por ahora.</p>
      )}
      <p className="list-label">A continuación</p>
      {data.queue.length === 0 && <p className="panel-msg">La cola está vacía.</p>}
      {data.queue.map((t, i) => (
        <TrackRow
          key={`${t.id}-${i}`}
          image={thumb(t.album.images)}
          title={t.name}
          subtitle={artists(t)}
          duration={t.duration_ms}
        />
      ))}
      <p className="panel-hint">Spotify solo deja ver la cola, no reordenarla.</p>
    </div>
  );
}

// ---------------- Playlists ----------------
function PlaylistsView({ pb }: { pb: Playback }) {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [next, setNext] = useState<number | null>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [myId, setMyId] = useState<string | null>(null);

  const loadMore = useCallback(async () => {
    if (next === null || loading) return;
    setLoading(true);
    try {
      const page = await getMyPlaylists(next);
      setPlaylists((p) => [...p, ...page.items]);
      setNext(page.next ? next + page.items.length : null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [next, loading]);

  useEffect(() => {
    loadMore();
    getMe().then((u) => setMyId(u?.id ?? null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (openId) {
    const p = playlists.find((x) => x.id === openId) ?? null;
    return <PlaylistDetail playlist={p} own={!p || p.owner.id === myId} pb={pb} onBack={() => setOpenId(null)} />;
  }

  return (
    <div className="list">
      <TrackRow
        image={undefined}
        title="Tus me gusta"
        subtitle="Canciones guardadas"
        onPlay={() => setOpenId(LIKED_ID)}
      />
      {playlists.map((p) => {
        const total = playlistTotal(p);
        return (
          <TrackRow
            key={p.id}
            image={thumb(p.images)}
            title={p.name}
            subtitle={[p.owner.display_name, total !== null ? `${total} canciones` : null].filter(Boolean).join(' · ')}
            onPlay={() => setOpenId(p.id)}
          />
        );
      })}
      {error && <p className="panel-msg">{error}</p>}
      {loading && <p className="panel-msg">Cargando…</p>}
      {next !== null && !loading && playlists.length > 0 && (
        <button className="pill more" onClick={loadMore}>Cargar más</button>
      )}
    </div>
  );
}

function PlaylistDetail({
  playlist,
  own,
  pb,
  onBack,
}: {
  playlist: Playlist | null;
  own: boolean;
  pb: Playback;
  onBack: () => void;
}) {
  const id = playlist?.id ?? LIKED_ID;
  const isLiked = id === LIKED_ID;
  const [tracks, setTracks] = useState<Track[]>([]);
  const [next, setNext] = useState<number | null>(0);
  const [loading, setLoading] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const currentId = pb.state?.item?.id;

  const loadMore = useCallback(async () => {
    if (next === null || loading) return;
    setLoading(true);
    try {
      const page = await getPlaylistTracks(id, next);
      setTracks((t) => [...t, ...page.items]);
      setNext(page.next ? next + 50 : null);
    } catch (e) {
      const msg = (e as Error).message;
      if (msg.includes('403') || msg.includes('404')) setBlocked(true);
      else setError(msg);
      setNext(null);
    } finally {
      setLoading(false);
    }
  }, [id, next, loading]);

  useEffect(() => {
    loadMore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const playAll = () => {
    if (isLiked) pb.playUris(tracks.map((t) => t.uri), 0);
    else if (playlist) pb.playContext(playlist.uri);
  };

  const playTrack = (i: number) => {
    if (isLiked) pb.playUris(tracks.map((t) => t.uri), i);
    else if (playlist) pb.playContext(playlist.uri, tracks[i].uri);
  };

  return (
    <div className="list">
      <button className="back" onClick={onBack}>
        <Icon name="back" size={18} /> Playlists
      </button>
      <div className="detail-head">
        {playlist && thumb(playlist.images, 200) ? (
          <img className="detail-img" src={thumb(playlist.images, 200)} alt="" />
        ) : (
          <span className="detail-img liked"><Icon name="heart" size={40} /></span>
        )}
        <div>
          <h2 className="detail-title">{playlist?.name ?? 'Tus me gusta'}</h2>
          <button className="btn small" onClick={playAll} disabled={isLiked && tracks.length === 0}>
            Reproducir
          </button>
        </div>
      </div>
      {(blocked || (!own && !isLiked && tracks.length === 0 && !loading)) && (
        <p className="panel-hint">
          Spotify solo deja ver las canciones de tus propias playlists. Esta la puedes reproducir completa.
        </p>
      )}
      {tracks.map((t, i) => (
        <TrackRow
          key={`${t.id}-${i}`}
          active={t.id === currentId}
          image={thumb(t.album.images)}
          title={t.name}
          subtitle={artists(t)}
          duration={t.duration_ms}
          onPlay={() => playTrack(i)}
          onQueue={() => pb.addToQueue(t.uri)}
        />
      ))}
      {error && <p className="panel-msg">{error}</p>}
      {loading && <p className="panel-msg">Cargando…</p>}
      {next !== null && !loading && tracks.length > 0 && (
        <button className="pill more" onClick={loadMore}>Cargar más</button>
      )}
    </div>
  );
}

// ---------------- Búsqueda ----------------
const TYPES: { id: SearchType; label: string }[] = [
  { id: 'track', label: 'Canciones' },
  { id: 'album', label: 'Álbumes' },
  { id: 'artist', label: 'Artistas' },
  { id: 'playlist', label: 'Playlists' },
];

const EMPTY: SearchResults = { track: [], album: [], artist: [], playlist: [], hasMore: false };

function SearchView({ pb, active }: { pb: Playback; active: boolean }) {
  const [query, setQuery] = useState('');
  const [type, setType] = useState<SearchType>('track');
  const [results, setResults] = useState<SearchResults>(EMPTY);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const reqId = useRef(0);
  const currentId = pb.state?.item?.id;

  // Enfocar la caja de búsqueda cuando el panel ya terminó de entrar, sin desplazar la pantalla.
  useEffect(() => {
    if (!active || IS_TV) return;
    const t = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 360);
    return () => window.clearTimeout(t);
  }, [active]);

  // Busca 400 ms después de que dejas de escribir.
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults(EMPTY);
      return;
    }
    const id = ++reqId.current;
    const t = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const r = await search(q, type, 0);
        if (id === reqId.current) {
          setResults(r);
          setOffset(0);
        }
      } catch (e) {
        if (id === reqId.current) setError((e as Error).message);
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    }, 400);
    return () => window.clearTimeout(t);
  }, [query, type]);

  const more = async () => {
    const nextOffset = offset + 10;
    setLoading(true);
    try {
      const r = await search(query.trim(), type, nextOffset);
      setResults((prev) => ({
        track: [...prev.track, ...r.track],
        album: [...prev.album, ...r.album],
        artist: [...prev.artist, ...r.artist],
        playlist: [...prev.playlist, ...r.playlist],
        hasMore: r.hasMore,
      }));
      setOffset(nextOffset);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const count = results[type].length;

  return (
    <div className="list">
      <label className="search-box">
        <Icon name="search" size={18} />
        <input
          ref={inputRef}
          type="search"
          placeholder="Canciones, artistas, álbumes…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="chips">
        {TYPES.map((t) => (
          <button key={t.id} className={`chip${type === t.id ? ' on' : ''}`} onClick={() => setType(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {type === 'track' &&
        results.track.map((t) => (
          <TrackRow
            key={t.id}
            active={t.id === currentId}
            image={thumb(t.album.images)}
            title={t.name}
            subtitle={artists(t)}
            duration={t.duration_ms}
            onPlay={() => pb.playUris([t.uri])}
            onQueue={() => pb.addToQueue(t.uri)}
          />
        ))}
      {type === 'album' &&
        results.album.map((a) => (
          <TrackRow
            key={a.id}
            image={thumb(a.images)}
            title={a.name}
            subtitle={[a.artists.map((x) => x.name).join(', '), a.release_date?.slice(0, 4)].filter(Boolean).join(' · ')}
            onPlay={() => pb.playContext(a.uri)}
          />
        ))}
      {type === 'artist' &&
        results.artist.map((a) => (
          <TrackRow key={a.id} round image={thumb(a.images)} title={a.name} subtitle="Artista" onPlay={() => pb.playContext(a.uri)} />
        ))}
      {type === 'playlist' &&
        results.playlist.map((p) => (
          <TrackRow
            key={p.id}
            image={thumb(p.images)}
            title={p.name}
            subtitle={p.owner.display_name ?? undefined}
            onPlay={() => pb.playContext(p.uri)}
          />
        ))}

      {query.trim() && !loading && !error && count === 0 && <p className="panel-msg">Sin resultados.</p>}
      {error && <p className="panel-msg">{error}</p>}
      {loading && <p className="panel-msg">Buscando…</p>}
      {results.hasMore && !loading && count > 0 && (
        <button className="pill more" onClick={more}>Más resultados</button>
      )}
      {!query.trim() && <p className="panel-hint">Clic en un resultado para reproducirlo; en canciones, el botón de la derecha la agrega a la cola.</p>}
    </div>
  );
}
