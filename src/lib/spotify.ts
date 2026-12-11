import { getAccessToken } from './auth';

const BASE = 'https://api.spotify.com/v1';

export interface Image { url: string; width: number | null; height: number | null }
export interface Track {
  id: string;
  name: string;
  uri: string;
  duration_ms: number;
  artists: { name: string }[];
  album: { name: string; images: Image[] };
}
export interface Device {
  id: string | null;
  name: string;
  type: string;
  is_active: boolean;
  volume_percent: number | null;
  supports_volume?: boolean;
}
export type RepeatMode = 'off' | 'context' | 'track';
export interface PlaybackState {
  is_playing: boolean;
  progress_ms: number | null;
  currently_playing_type: string;
  shuffle_state: boolean;
  repeat_state: RepeatMode;
  item: Track | null;
  device: Device | null;
}

/** Llamada genérica a la Web API. Devuelve null cuando Spotify responde sin contenido. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T | null> {
  const token = await getAccessToken();
  if (!token) throw new Error('La sesión expiró. Vuelve a iniciar sesión.');

  const res = await fetch(BASE + path, {
    ...init,
    headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${token}` },
  });
  if (res.status === 204) return null;
  if (res.status === 429) throw new Error('Spotify pidió bajar el ritmo (429). Espera unos segundos.');
  if (res.status === 404 && path.startsWith('/me/player')) {
    throw new Error('No hay un dispositivo activo. Elige uno arriba a la derecha o usa "Reproducir aquí".');
  }
  if (!res.ok) {
    let msg = (await res.text()).slice(0, 200);
    try {
      msg = JSON.parse(msg).error?.message ?? msg;
    } catch { /* respuesta sin JSON */ }
    throw new Error(`Spotify ${res.status}: ${msg}`);
  }
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function query(params: Record<string, string | number | boolean | undefined>): string {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined) s.set(k, String(v));
  const str = s.toString();
  return str ? `?${str}` : '';
}

/** Estado del reproductor: canción, progreso, dispositivo. null si no hay nada sonando. */
export function getPlaybackState() {
  return api<PlaybackState>('/me/player?additional_types=track');
}

/** Controles. Sin deviceId actúan sobre el dispositivo activo. */
export const playerApi = {
  play: (deviceId?: string) => api('/me/player/play' + query({ device_id: deviceId }), { method: 'PUT' }),
  pause: (deviceId?: string) => api('/me/player/pause' + query({ device_id: deviceId }), { method: 'PUT' }),
  next: () => api('/me/player/next', { method: 'POST' }),
  previous: () => api('/me/player/previous', { method: 'POST' }),
  seek: (ms: number) => api('/me/player/seek' + query({ position_ms: Math.round(ms) }), { method: 'PUT' }),
  volume: (percent: number) =>
    api('/me/player/volume' + query({ volume_percent: Math.round(percent) }), { method: 'PUT' }),
  shuffle: (state: boolean) => api('/me/player/shuffle' + query({ state }), { method: 'PUT' }),
  repeat: (state: RepeatMode) => api('/me/player/repeat' + query({ state }), { method: 'PUT' }),
  devices: () => api<{ devices: Device[] }>('/me/player/devices'),
  /** Reproduce un contexto (playlist, álbum, artista) o una lista de canciones. */
  start: (
    body: { context_uri?: string; uris?: string[]; offset?: { uri: string } | { position: number } },
    deviceId?: string,
  ) =>
    api('/me/player/play' + query({ device_id: deviceId }), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  addToQueue: (uri: string, deviceId?: string) =>
    api('/me/player/queue' + query({ uri, device_id: deviceId }), { method: 'POST' }),
  transfer: (deviceId: string, play = true) =>
    api('/me/player', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device_ids: [deviceId], play }),
    }),
};
