import { getAccessToken } from './auth';

const BASE = 'https://api.spotify.com/v1';

export interface Image { url: string; width: number | null; height: number | null }
export interface Track {
  id: string;
  name: string;
  duration_ms: number;
  artists: { name: string }[];
  album: { name: string; images: Image[] };
}
export interface PlaybackState {
  is_playing: boolean;
  progress_ms: number | null;
  currently_playing_type: string;
  item: Track | null;
  device: { name: string; type: string; volume_percent: number | null } | null;
}

/** Llamada genérica a la Web API. Devuelve null cuando Spotify responde 204 (sin contenido). */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T | null> {
  const token = await getAccessToken();
  if (!token) throw new Error('La sesión expiró. Vuelve a iniciar sesión.');

  const res = await fetch(BASE + path, {
    ...init,
    headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${token}` },
  });
  if (res.status === 204) return null;
  if (res.status === 429) throw new Error('Spotify pidió bajar el ritmo (429). Espera unos segundos.');
  if (!res.ok) throw new Error(`Spotify ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const text = await res.text();
  return text ? (JSON.parse(text) as T) : null;
}

/** Estado del reproductor: canción, progreso, dispositivo. null si no hay nada sonando. */
export function getPlaybackState() {
  return api<PlaybackState>('/me/player?additional_types=track');
}
