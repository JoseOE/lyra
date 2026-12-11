// Biblioteca: cola, playlists, "me gusta" y búsqueda (endpoints disponibles en modo desarrollo).
import { api, type Image, type Track } from './spotify';

export interface Page<T> { items: T[]; next: string | null; total: number; offset?: number }

export interface Playlist {
  id: string;
  name: string;
  uri: string;
  images: Image[] | null;
  owner: { id: string; display_name: string | null };
  /** En modo desarrollo "tracks" se renombró a "items". */
  items?: { total: number } | null;
  tracks?: { total: number } | null;
}

export interface Album {
  id: string;
  name: string;
  uri: string;
  images: Image[];
  artists: { name: string }[];
  release_date?: string;
}

export interface Artist {
  id: string;
  name: string;
  uri: string;
  images?: Image[];
}

export interface User { id: string; display_name: string | null }

export type SearchType = 'track' | 'album' | 'artist' | 'playlist';

export const LIKED_ID = '__liked__';

/** Imagen más pequeña que siga viéndose bien en una lista. */
export function thumb(images: Image[] | null | undefined, min = 64): string | undefined {
  if (!images?.length) return undefined;
  const sorted = [...images].sort((a, b) => (a.width ?? 0) - (b.width ?? 0));
  return (sorted.find((i) => (i.width ?? 0) >= min) ?? sorted[sorted.length - 1]).url;
}

export function playlistTotal(p: Playlist): number | null {
  return p.items?.total ?? p.tracks?.total ?? null;
}

let me: Promise<User | null> | null = null;
export function getMe() {
  me ??= api<User>('/me').catch(() => null);
  return me;
}

export async function getQueue(): Promise<{ current: Track | null; queue: Track[] }> {
  const r = await api<{ currently_playing: Track | null; queue: (Track & { type?: string })[] }>('/me/player/queue');
  return {
    current: r?.currently_playing ?? null,
    queue: (r?.queue ?? []).filter((t) => !t.type || t.type === 'track'),
  };
}

export async function getMyPlaylists(offset = 0): Promise<Page<Playlist>> {
  const r = await api<Page<Playlist>>(`/me/playlists?limit=50&offset=${offset}`);
  return { items: (r?.items ?? []).filter(Boolean), next: r?.next ?? null, total: r?.total ?? 0 };
}

export async function getPlaylistTracks(id: string, offset = 0): Promise<Page<Track>> {
  if (id === LIKED_ID) {
    const r = await api<Page<{ track: Track }>>(`/me/tracks?limit=50&offset=${offset}`);
    return { items: (r?.items ?? []).map((e) => e.track).filter(Boolean), next: r?.next ?? null, total: r?.total ?? 0 };
  }
  const r = await api<Page<{ item?: Track | null; track?: Track | null }>>(
    `/playlists/${id}/items?limit=50&offset=${offset}&additional_types=track`,
  );
  const items = (r?.items ?? [])
    .map((e) => e.item ?? e.track ?? null)
    .filter((t): t is Track => !!t && !!t.id && (!('type' in t) || (t as { type?: string }).type === 'track'));
  return { items, next: r?.next ?? null, total: r?.total ?? 0 };
}

export interface SearchResults {
  track: Track[];
  album: Album[];
  artist: Artist[];
  playlist: Playlist[];
  hasMore: boolean;
}

/** En modo desarrollo la búsqueda devuelve máximo 10 resultados por llamada. */
export async function search(q: string, type: SearchType, offset = 0): Promise<SearchResults> {
  const params = new URLSearchParams({ q, type, limit: '10', offset: String(offset) });
  const r = await api<{
    tracks?: Page<Track>;
    albums?: Page<Album>;
    artists?: Page<Artist>;
    playlists?: Page<Playlist | null>;
  }>(`/search?${params}`);
  const page = r?.tracks ?? r?.albums ?? r?.artists ?? r?.playlists;
  return {
    track: r?.tracks?.items ?? [],
    album: r?.albums?.items ?? [],
    artist: r?.artists?.items ?? [],
    playlist: (r?.playlists?.items ?? []).filter((p): p is Playlist => !!p),
    hasMore: !!page?.next,
  };
}
