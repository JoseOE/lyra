// Letras desde LRCLIB (https://lrclib.net): gratis, sin clave. Se convierten al formato de AMLL.
import type { LyricLine } from '@applemusic-like-lyrics/core';
import { parseLrc } from '@applemusic-like-lyrics/lyric';

const BASE = 'https://lrclib.net/api';
const CACHE_KEY = 'lyra.lyrics.v1';
const CACHE_MAX = 150;
const NOT_FOUND_TTL = 24 * 60 * 60 * 1000; // reintentar las no encontradas al día siguiente

export type LyricsResult =
  | { kind: 'synced'; lines: LyricLine[] }
  | { kind: 'plain'; text: string[] }
  | { kind: 'instrumental' }
  | { kind: 'none' };

export interface TrackQuery {
  id: string;
  name: string;
  artist: string;
  album: string;
  durationMs: number;
}

interface LrclibRecord {
  id: number;
  trackName: string;
  artistName: string;
  albumName: string;
  duration: number;
  instrumental: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
}

/** Lo que se guarda en caché: el texto crudo, no las líneas ya procesadas (ocupa menos). */
interface CacheEntry {
  at: number;
  synced: string | null;
  plain: string | null;
  instrumental: boolean;
}

// ---------- caché en localStorage ----------
function readCache(): Record<string, CacheEntry> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}');
  } catch {
    return {};
  }
}

function writeCache(id: string, entry: CacheEntry) {
  const cache = readCache();
  cache[id] = entry;
  const keys = Object.keys(cache);
  if (keys.length > CACHE_MAX) {
    keys
      .sort((a, b) => cache[a].at - cache[b].at)
      .slice(0, keys.length - CACHE_MAX)
      .forEach((k) => delete cache[k]);
  }
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    /* almacenamiento lleno: no pasa nada */
  }
}

// ---------- conversión ----------
/** Convierte LRC a líneas de AMLL y corrige el final de la última línea. */
export function lrcToLines(lrc: string, durationMs: number): LyricLine[] {
  const parsed = (parseLrc(lrc) as unknown as LyricLine[])
    .filter((l) => l.words.some((w) => w.word.trim()))
    .sort((a, b) => a.startTime - b.startTime);
  const end = Math.max(durationMs, 1);
  return parsed.map((line, i) => {
    const next = parsed[i + 1];
    let endTime = line.endTime;
    if (!Number.isFinite(endTime) || endTime <= line.startTime || endTime > end + 60_000) {
      endTime = next ? next.startTime : Math.max(end, line.startTime + 4000);
    }
    const words = line.words.map((w, j) => ({
      ...w,
      endTime: j === line.words.length - 1 ? Math.min(w.endTime, endTime) || endTime : w.endTime,
    }));
    return { ...line, words, endTime };
  });
}

function toResult(entry: CacheEntry | null, durationMs: number): LyricsResult {
  if (!entry) return { kind: 'none' };
  if (entry.synced) {
    const lines = lrcToLines(entry.synced, durationMs);
    if (lines.length) return { kind: 'synced', lines };
  }
  if (entry.plain?.trim()) return { kind: 'plain', text: entry.plain.split(/\r?\n/) };
  if (entry.instrumental) return { kind: 'instrumental' };
  return { kind: 'none' };
}

// ---------- búsqueda ----------
/** Quita "- Remastered", "(feat. ...)" y similares, que suelen impedir encontrar la letra. */
function cleanTitle(title: string): string {
  return title
    .replace(/\s*[-–]\s*(\d{4}\s*)?(remaster(ed)?|live|en vivo|radio edit|versi[oó]n|mono|stereo|edit)\b.*$/i, '')
    .replace(/\s*[([](feat\.?|ft\.?|with|con|prod\.?)\s[^)\]]*[)\]]/gi, '')
    .trim();
}

async function lrclib<T>(path: string, params: Record<string, string | number>): Promise<T | null> {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const res = await fetch(`${BASE}${path}?${qs}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`LRCLIB respondió ${res.status}`);
  return (await res.json()) as T;
}

async function search(q: TrackQuery): Promise<LrclibRecord | null> {
  const seconds = Math.round(q.durationMs / 1000);
  const title = cleanTitle(q.name);

  // 1) Coincidencia exacta (título, artista, álbum y duración)
  const exact = await lrclib<LrclibRecord>('/get', {
    track_name: q.name,
    artist_name: q.artist,
    album_name: q.album,
    duration: seconds,
  }).catch(() => null);
  if (exact?.syncedLyrics || exact?.instrumental) return exact;

  // 2) Búsqueda por título y artista, luego búsqueda libre
  const pick = (list: LrclibRecord[] | null) => {
    const close = (list ?? []).filter((r) => Math.abs(r.duration - seconds) <= 4);
    return close.find((r) => r.syncedLyrics) ?? close.find((r) => r.plainLyrics || r.instrumental) ?? null;
  };
  let found = pick(await lrclib<LrclibRecord[]>('/search', { track_name: title, artist_name: q.artist }));
  if (!found?.syncedLyrics) {
    const loose = pick(await lrclib<LrclibRecord[]>('/search', { q: `${title} ${q.artist}` }));
    if (loose?.syncedLyrics || !found) found = loose;
  }
  return found ?? exact;
}

export async function fetchLyrics(q: TrackQuery, force = false): Promise<LyricsResult> {
  const cached = readCache()[q.id];
  const isFresh = cached && (cached.synced || cached.plain || cached.instrumental || Date.now() - cached.at < NOT_FOUND_TTL);
  if (!force && isFresh) return toResult(cached, q.durationMs);

  const rec = await search(q);
  const entry: CacheEntry = {
    at: Date.now(),
    synced: rec?.syncedLyrics ?? null,
    plain: rec?.plainLyrics ?? null,
    instrumental: rec?.instrumental ?? false,
  };
  writeCache(q.id, entry);
  return toResult(entry, q.durationMs);
}

// ---------- desfase manual por canción ----------
const OFFSET_KEY = 'lyra.offsets.v1';

export function getOffset(trackId: string): number {
  try {
    return JSON.parse(localStorage.getItem(OFFSET_KEY) ?? '{}')[trackId] ?? 0;
  } catch {
    return 0;
  }
}

export function saveOffset(trackId: string, ms: number) {
  try {
    const all = JSON.parse(localStorage.getItem(OFFSET_KEY) ?? '{}');
    if (ms === 0) delete all[trackId];
    else all[trackId] = ms;
    localStorage.setItem(OFFSET_KEY, JSON.stringify(all));
  } catch {
    /* sin almacenamiento */
  }
}
