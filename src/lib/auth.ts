// Inicio de sesión con Spotify usando Authorization Code + PKCE (no necesita backend ni client secret).
const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID;
// Por defecto se usa la dirección actual + /callback, así funciona igual en local y publicado.
const REDIRECT_URI = import.meta.env.VITE_REDIRECT_URI || `${window.location.origin}/callback`;
const AUTH_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';

const TOKENS_KEY = 'lyra.tokens';
const VERIFIER_KEY = 'lyra.verifier';

// streaming + user-read-email + user-read-private los pide el Web Playback SDK (Fase 1).
const SCOPES = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'streaming',
  'user-read-email',
  'user-read-private',
  'playlist-read-private',
  'playlist-read-collaborative',
  'user-library-read',
].join(' ');

type Tokens = { access_token: string; refresh_token: string; expires_at: number };

function randomString(length = 64): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const values = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(values, (v) => chars[v % chars.length]).join('');
}

async function codeChallenge(verifier: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return btoa(String.fromCharCode(...new Uint8Array(hash)))
    .replace(/=+$/, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function readTokens(): Tokens | null {
  try {
    const raw = localStorage.getItem(TOKENS_KEY);
    return raw ? (JSON.parse(raw) as Tokens) : null;
  } catch {
    return null;
  }
}

function saveTokens(data: { access_token: string; refresh_token?: string; expires_in: number }) {
  const prev = readTokens();
  const tokens: Tokens = {
    access_token: data.access_token,
    // Spotify no siempre manda un refresh_token nuevo: si no viene, se conserva el anterior.
    refresh_token: data.refresh_token ?? prev?.refresh_token ?? '',
    expires_at: Date.now() + data.expires_in * 1000,
  };
  localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
}

async function postToken(body: Record<string, string>) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body),
  });
  if (!res.ok) throw new Error(`Error al obtener token (${res.status}): ${await res.text()}`);
  saveTokens(await res.json());
}

/** La Redirect URI que se manda a Spotify; debe estar registrada tal cual en el Dashboard. */
export function getRedirectUri(): string {
  return REDIRECT_URI;
}

export function isLoggedIn(): boolean {
  return readTokens() !== null;
}

export async function login(): Promise<void> {
  if (!CLIENT_ID || CLIENT_ID.startsWith('pega_aqui')) {
    throw new Error('Falta VITE_SPOTIFY_CLIENT_ID en .env.local (revisa el README).');
  }
  const verifier = randomString(64);
  localStorage.setItem(VERIFIER_KEY, verifier);
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    scope: SCOPES,
    redirect_uri: REDIRECT_URI,
    code_challenge_method: 'S256',
    code_challenge: await codeChallenge(verifier),
  });
  window.location.href = `${AUTH_URL}?${params}`;
}

let callbackPromise: Promise<void> | null = null;

/** Cambia el ?code= del redirect por tokens. Se protege contra la doble ejecución de StrictMode. */
export function handleCallback(code: string): Promise<void> {
  if (!callbackPromise) {
    callbackPromise = (async () => {
      const verifier = localStorage.getItem(VERIFIER_KEY);
      if (!verifier) throw new Error('No se encontró el code_verifier. Vuelve a iniciar sesión.');
      await postToken({
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT_URI,
        client_id: CLIENT_ID,
        code_verifier: verifier,
      });
      localStorage.removeItem(VERIFIER_KEY);
    })();
  }
  return callbackPromise;
}

let refreshPromise: Promise<void> | null = null;

/** Devuelve un access token válido, renovándolo si está por vencer. */
export async function getAccessToken(): Promise<string | null> {
  const tokens = readTokens();
  if (!tokens) return null;
  if (Date.now() < tokens.expires_at - 60_000) return tokens.access_token;
  if (!tokens.refresh_token) return null;

  refreshPromise ??= postToken({
    grant_type: 'refresh_token',
    refresh_token: tokens.refresh_token,
    client_id: CLIENT_ID,
  }).finally(() => {
    refreshPromise = null;
  });
  try {
    await refreshPromise;
  } catch {
    logout();
    return null;
  }
  return readTokens()?.access_token ?? null;
}

export function logout(): void {
  localStorage.removeItem(TOKENS_KEY);
  localStorage.removeItem(VERIFIER_KEY);
}
