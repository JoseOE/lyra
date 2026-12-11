// Web Playback SDK: convierte esta pestaña en un dispositivo de Spotify llamado "Lyra" (requiere Premium).
import { getAccessToken } from './auth';

export interface SdkState {
  paused: boolean;
  position: number;
  duration: number;
  track_window: { current_track: { id: string | null; uri: string; name: string } };
}

export interface SdkPlayer {
  connect(): Promise<boolean>;
  disconnect(): void;
  addListener(event: string, cb: (data: any) => void): boolean;
  activateElement(): Promise<void>;
  togglePlay(): Promise<void>;
  seek(positionMs: number): Promise<void>;
  setVolume(volume: number): Promise<void>;
}

declare global {
  interface Window {
    onSpotifyWebPlaybackSDKReady?: () => void;
    Spotify?: {
      Player: new (options: {
        name: string;
        getOAuthToken: (cb: (token: string) => void) => void;
        volume?: number;
      }) => SdkPlayer;
    };
  }
}

let sdkLoading: Promise<void> | null = null;

function loadSdk(): Promise<void> {
  if (window.Spotify) return Promise.resolve();
  sdkLoading ??= new Promise((resolve, reject) => {
    window.onSpotifyWebPlaybackSDKReady = () => resolve();
    const script = document.createElement('script');
    script.src = 'https://sdk.scdn.co/spotify-player.js';
    script.async = true;
    script.onerror = () => reject(new Error('No se pudo cargar el Web Playback SDK de Spotify.'));
    document.body.appendChild(script);
  });
  return sdkLoading;
}

export interface WebPlaybackHandlers {
  onReady(deviceId: string): void;
  onNotReady(): void;
  onState(state: SdkState | null): void;
  onError(message: string): void;
}

export async function createWebPlayer(h: WebPlaybackHandlers): Promise<SdkPlayer> {
  await loadSdk();
  const player = new window.Spotify!.Player({
    name: 'Lyra',
    volume: 0.7,
    getOAuthToken: (cb) => {
      getAccessToken().then((t) => cb(t ?? ''));
    },
  });
  player.addListener('ready', ({ device_id }: { device_id: string }) => h.onReady(device_id));
  player.addListener('not_ready', () => h.onNotReady());
  player.addListener('player_state_changed', (s: SdkState | null) => h.onState(s));
  player.addListener('initialization_error', ({ message }: { message: string }) =>
    h.onError(`El reproductor no pudo iniciar: ${message}`),
  );
  player.addListener('authentication_error', ({ message }: { message: string }) =>
    h.onError(`Error de autenticación del reproductor: ${message}. Cierra sesión y vuelve a entrar.`),
  );
  player.addListener('account_error', () => h.onError('Se necesita Spotify Premium para reproducir en Lyra.'));
  player.addListener('playback_error', ({ message }: { message: string }) =>
    h.onError(`Error de reproducción: ${message}`),
  );
  player.addListener('autoplay_failed', () =>
    h.onError('El navegador bloqueó la reproducción automática. Da clic en Play.'),
  );
  await player.connect();
  return player;
}
