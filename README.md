# Lyra

Reproductor web para Spotify con vista estilo Apple Music: portada y controles de un lado, letra sincronizada del otro, fondo difuminado con los colores de la portada. Proyecto personal (ver `PLAN.md`).

## Requisitos

- Node.js 20 o más nuevo (`node -v` para revisar)
- Cuenta de Spotify Premium (el modo desarrollo de Spotify la exige)

## 1. Crear la app en Spotify (una sola vez)

1. Entra a https://developer.spotify.com/dashboard e inicia sesión con tu cuenta de Spotify.
2. **Create app**:
   - App name: `Lyra`
   - Redirect URI: `http://127.0.0.1:5173/callback` (exactamente así; Spotify no acepta `localhost`)
   - APIs: marca **Web API** y **Web Playback SDK**
3. Guarda, entra a **Settings** y copia el **Client ID** (el Client Secret NO se usa).

## 2. Configurar y correr

```bash
cd Lyra
copy .env.example .env.local     # en PowerShell: Copy-Item .env.example .env.local
# abre .env.local y pega tu Client ID
npm install
npm run dev
```

Abre **http://127.0.0.1:5173** (no `localhost`), inicia sesión y pon una canción en Spotify. Debe aparecer portada, título y progreso.

## Letras

- Vienen de [LRCLIB](https://lrclib.net) (gratis, sin clave) y se muestran con [AMLL](https://github.com/amll-dev/applemusic-like-lyrics).
- Si la letra va adelantada o atrasada, usa los botones **− / +** abajo a la derecha (pasos de 0.25 s). El ajuste se guarda por canción; clic en el número para restablecerlo.
- Clic en una línea para saltar a ese momento.
- Si una canción no tiene letra sincronizada, se muestra la letra normal o un aviso.

## Atajos de teclado

| Tecla | Acción |
|---|---|
| Espacio | Play / pausa |
| ← / → | Retroceder / adelantar 5 s |
| Shift + ← / → | Canción anterior / siguiente |
| ↑ / ↓ | Subir / bajar volumen |
| F | Pantalla completa |
| S | Aleatorio |
| R | Repetir (todo → una → desactivado) |

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compila para producción en `dist/` |
| `npm run typecheck` | Revisa tipos de TypeScript |

## Estructura

```
src/
  lib/auth.ts           Login con Spotify (OAuth PKCE) y renovación de tokens
  lib/spotify.ts        Llamadas a la Web API (estado y controles)
  lib/webPlayback.ts    Web Playback SDK: el navegador como dispositivo "Lyra"
  lib/lyrics.ts         Letras: LRCLIB, conversión LRC → AMLL, caché y desfase
  hooks/useLyrics.ts    Busca la letra al cambiar de canción
  hooks/usePlayback.ts  Estado del reproductor, controles y progreso interpolado
  hooks/                Pantalla completa, inactividad, wake lock, animación
  components/           Controles, barra, volumen, dispositivos, fondo fluido, letra
  App.tsx               Pantalla principal y atajos de teclado
  styles.css       Estilos (variables CSS para los temas)
```
