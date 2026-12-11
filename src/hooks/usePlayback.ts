import { useCallback, useEffect, useRef, useState } from 'react';
import { getPlaybackState, playerApi, type Device, type PlaybackState, type RepeatMode } from '../lib/spotify';
import { IS_TV, SUPPORTS_SDK } from '../lib/platform';
import { createWebPlayer, type SdkPlayer, type SdkState } from '../lib/webPlayback';

/** Último progreso conocido y el instante en que llegó; con eso se calcula el progreso actual sin preguntar a Spotify. */
export interface Clock { progress: number; at: number; playing: boolean; duration: number }

export function clockNow(c: Clock): number {
  const t = c.playing ? c.progress + (performance.now() - c.at) : c.progress;
  return c.duration ? Math.min(Math.max(t, 0), c.duration) : Math.max(t, 0);
}

export { SUPPORTS_SDK };

const NEXT_REPEAT: Record<RepeatMode, RepeatMode> = { off: 'context', context: 'track', track: 'off' };

export function usePlayback(enabled: boolean) {
  const [state, setStateRaw] = useState<PlaybackState | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localDeviceId, setLocalDeviceId] = useState<string | null>(null);
  // Dispositivos que rechazaron el cambio de volumen (por ejemplo, la app de Spotify de escritorio o el teléfono).
  const [volumeLocked, setVolumeLocked] = useState<string[]>([]);

  const stateRef = useRef<PlaybackState | null>(null);
  const localIdRef = useRef<string | null>(null);
  const clock = useRef<Clock>({ progress: 0, at: 0, playing: false, duration: 0 });
  const sdk = useRef<SdkPlayer | null>(null);
  // Tras una acción, se ignoran las consultas un momento: Spotify tarda en reflejar el cambio.
  const ignoreUntil = useRef(0);
  const volumeTimer = useRef<number | undefined>(undefined);
  const volumeLockedRef = useRef<string[]>([]);

  const setState = useCallback((value: PlaybackState | null) => {
    stateRef.current = value;
    setStateRaw(value);
  }, []);

  const fail = useCallback((e: unknown) => setError(e instanceof Error ? e.message : String(e)), []);

  const isLocal = () => !!sdk.current && !!localIdRef.current && stateRef.current?.device?.id === localIdRef.current;

  const refresh = useCallback(async () => {
    const t0 = performance.now();
    try {
      const s = await getPlaybackState();
      if (performance.now() < ignoreUntil.current) return;
      setState(s);
      clock.current = {
        progress: s?.progress_ms ?? 0,
        at: (t0 + performance.now()) / 2, // compensa la latencia de la red
        playing: s?.is_playing ?? false,
        duration: s?.item?.duration_ms ?? 0,
      };
    } catch (e) {
      fail(e);
    } finally {
      setLoaded(true);
    }
  }, [fail, setState]);

  // Consultar el estado: cada 2 s, o cada 5 s si suena en Lyra (el SDK avisa los cambios al instante).
  const playingHere = !!localDeviceId && state?.device?.id === localDeviceId;
  useEffect(() => {
    if (!enabled) return;
    refresh();
    const id = window.setInterval(refresh, playingHere ? 5000 : 2000);
    return () => window.clearInterval(id);
  }, [enabled, playingHere, refresh]);

  // Crear el dispositivo "Lyra" en esta pestaña.
  useEffect(() => {
    if (!enabled || !SUPPORTS_SDK) return;
    let cancelled = false;
    let created: SdkPlayer | null = null;

    const onSdkState = (s: SdkState | null) => {
      if (!s) return;
      clock.current = { progress: s.position, at: performance.now(), playing: !s.paused, duration: s.duration };
      const prev = stateRef.current;
      if (prev && prev.item?.id === s.track_window.current_track.id) {
        setState({ ...prev, is_playing: !s.paused, progress_ms: s.position });
      } else {
        refresh(); // cambió la canción: pedir los datos completos (portada, artistas)
      }
    };

    createWebPlayer({
      onReady: (id) => {
        if (cancelled) return;
        localIdRef.current = id;
        setLocalDeviceId(id);
      },
      onNotReady: () => {
        if (cancelled) return;
        localIdRef.current = null;
        setLocalDeviceId(null);
      },
      onState: (s) => !cancelled && onSdkState(s),
      onError: (m) => !cancelled && setError(m),
    })
      .then((p) => {
        created = p;
        if (cancelled) p.disconnect();
        else sdk.current = p;
      })
      .catch((e) => !cancelled && fail(e));

    return () => {
      cancelled = true;
      created?.disconnect();
      sdk.current = null;
      localIdRef.current = null;
    };
  }, [enabled, fail, refresh, setState]);

  const act = useCallback(
    async (
      fn: () => Promise<unknown>,
      opts: { optimistic?: (s: PlaybackState) => PlaybackState; refreshIn?: number } = {},
    ) => {
      const { optimistic, refreshIn = 1500 } = opts;
      if (optimistic && stateRef.current) setState(optimistic(stateRef.current));
      ignoreUntil.current = performance.now() + refreshIn;
      try {
        await fn();
      } catch (e) {
        ignoreUntil.current = 0;
        fail(e);
      }
      window.setTimeout(refresh, refreshIn + 50);
    },
    [fail, refresh, setState],
  );

  const transfer = useCallback(
    (deviceId: string) => act(() => playerApi.transfer(deviceId, true), { refreshIn: 1200 }),
    [act],
  );

  const playHere = useCallback(async () => {
    if (!SUPPORTS_SDK) {
      setError(
        IS_TV
          ? 'En la TV, Lyra no reproduce el audio: pon la música desde la app de Spotify de la TV o desde tu teléfono.'
          : 'En el teléfono Lyra controla tu app de Spotify: ábrela y pon una canción.',
      );
      return;
    }
    if (!sdk.current || !localIdRef.current) {
      setError('El reproductor de Lyra todavía no está listo. Espera unos segundos.');
      return;
    }
    await sdk.current.activateElement(); // desbloquea el audio con el clic del usuario
    transfer(localIdRef.current);
  }, [transfer]);

  const togglePlay = useCallback(() => {
    if (!stateRef.current) {
      playHere();
      return;
    }
    const c = clock.current;
    const playing = c.playing;
    clock.current = { ...c, progress: clockNow(c), at: performance.now(), playing: !playing };
    const local = isLocal();
    act(() => (local ? sdk.current!.togglePlay() : playing ? playerApi.pause() : playerApi.play()), {
      optimistic: (s) => ({ ...s, is_playing: !playing }),
    });
  }, [act, playHere]);

  const next = useCallback(() => act(() => playerApi.next(), { refreshIn: 700 }), [act]);
  const previous = useCallback(() => act(() => playerApi.previous(), { refreshIn: 700 }), [act]);

  const seek = useCallback(
    (ms: number) => {
      clock.current = { ...clock.current, progress: ms, at: performance.now() };
      const local = isLocal();
      act(() => (local ? sdk.current!.seek(ms) : playerApi.seek(ms)), {
        optimistic: (s) => ({ ...s, progress_ms: ms }),
      });
    },
    [act],
  );

  const seekBy = useCallback((delta: number) => seek(clockNow(clock.current) + delta), [seek]);

  const setVolume = useCallback(
    (percent: number) => {
      const v = Math.min(100, Math.max(0, Math.round(percent)));
      const s = stateRef.current;
      const deviceId = s?.device?.id ?? null;
      if (isLocal()) {
        if (s?.device) setState({ ...s, device: { ...s.device, volume_percent: v } });
        sdk.current!.setVolume(v / 100).catch(fail);
        return;
      }
      if (!s?.device || s.device.supports_volume === false || (deviceId && volumeLockedRef.current.includes(deviceId))) {
        return;
      }
      setState({ ...s, device: { ...s.device, volume_percent: v } });
      ignoreUntil.current = performance.now() + 1500;
      window.clearTimeout(volumeTimer.current);
      // En otros dispositivos se espera a que dejes de mover el control para no saturar la API.
      volumeTimer.current = window.setTimeout(async () => {
        try {
          await playerApi.volume(v);
        } catch (e) {
          if (e instanceof Error && e.message.includes('403') && deviceId) {
            // Spotify no deja controlar el volumen de ese dispositivo: se marca y la interfaz lo explica.
            volumeLockedRef.current = [...volumeLockedRef.current, deviceId];
            setVolumeLocked(volumeLockedRef.current);
          } else fail(e);
        }
        ignoreUntil.current = 0;
        refresh();
      }, 250);
    },
    [fail, refresh, setState],
  );

  const changeVolume = useCallback(
    (delta: number) => setVolume((stateRef.current?.device?.volume_percent ?? 50) + delta),
    [setVolume],
  );

  const toggleShuffle = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    act(() => playerApi.shuffle(!s.shuffle_state), { optimistic: (p) => ({ ...p, shuffle_state: !s.shuffle_state }) });
  }, [act]);

  const cycleRepeat = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    const mode = NEXT_REPEAT[s.repeat_state] ?? 'off';
    act(() => playerApi.repeat(mode), { optimistic: (p) => ({ ...p, repeat_state: mode }) });
  }, [act]);

  /** Si no hay dispositivo activo, se reproduce en Lyra (si está listo). */
  const targetDevice = useCallback(async (): Promise<string | undefined> => {
    if (stateRef.current?.device) return undefined;
    if (sdk.current && localIdRef.current) {
      await sdk.current.activateElement().catch(() => {});
      return localIdRef.current;
    }
    // Sin reproductor propio (TV o teléfono): usar un dispositivo que tenga Spotify abierto, de preferencia la TV.
    const list = (await playerApi.devices().catch(() => null))?.devices ?? [];
    const pick = list.find((d) => d.type === 'TV') ?? list.find((d) => d.type === 'Smartphone') ?? list[0];
    if (!pick?.id) {
      setError('Abre la app de Spotify en la TV o en tu teléfono para poder reproducir desde Lyra.');
    }
    return pick?.id ?? undefined;
  }, []);

  const playContext = useCallback(
    async (contextUri: string, trackUri?: string) => {
      const device = await targetDevice();
      act(() => playerApi.start({ context_uri: contextUri, ...(trackUri ? { offset: { uri: trackUri } } : {}) }, device), {
        refreshIn: 900,
      });
    },
    [act, targetDevice],
  );

  const playUris = useCallback(
    async (uris: string[], position = 0) => {
      const device = await targetDevice();
      // La API acepta máximo 100 canciones por llamada.
      const start = Math.max(0, position - 20);
      const slice = uris.slice(start, start + 100);
      act(() => playerApi.start({ uris: slice, offset: { position: position - start } }, device), { refreshIn: 900 });
    },
    [act, targetDevice],
  );

  const addToQueue = useCallback(
    async (uri: string) => {
      try {
        await playerApi.addToQueue(uri);
        return true;
      } catch (e) {
        fail(e);
        return false;
      }
    },
    [fail],
  );

  const getDevices = useCallback(async (): Promise<Device[]> => (await playerApi.devices())?.devices ?? [], []);

  const getPosition = useCallback(() => clockNow(clock.current), []);

  const device = state?.device ?? null;
  const canChangeVolume =
    !!device &&
    (playingHere || (device.supports_volume !== false && !(device.id && volumeLocked.includes(device.id))));

  return {
    state,
    canChangeVolume,
    loaded,
    error,
    clearError: () => setError(null),
    localDeviceId,
    getPosition,
    togglePlay,
    next,
    previous,
    seek,
    seekBy,
    setVolume,
    changeVolume,
    toggleShuffle,
    cycleRepeat,
    transfer,
    playHere,
    playContext,
    playUris,
    addToQueue,
    getDevices,
  };
}

export type Playback = ReturnType<typeof usePlayback>;
