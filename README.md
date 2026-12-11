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

## Qué hay en la pantalla

- **Barra superior:** biblioteca (cola, playlists, búsqueda), buscar, modo solo letra, personalizar, dispositivo, pantalla completa y salir.
- **Biblioteca:** cola de reproducción, "Tus me gusta" y tus playlists (clic para ver canciones y reproducir), y búsqueda de canciones, álbumes, artistas y playlists. En las canciones, el botón de la derecha las agrega a la cola.
- **Personalizar:** temas (Apple, Minimal, Neón, Claro), fondo (fluido, portada o color), oscurecer, colores, fuente, tamaño y alineación de la letra, efectos, modo solo letra y cuándo ocultar los controles. Se puede exportar e importar la configuración.
- **Volumen:** la app de Spotify de escritorio y la del teléfono no dejan que otra app les cambie el volumen. Para controlarlo desde Lyra, elige "Escuchar en Lyra".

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
| L | Modo solo letra |
| Q | Abrir/cerrar la biblioteca (cola) |
| / | Buscar |
| , | Personalizar |
| Esc | Cerrar el panel abierto |

## Publicarlo para usarlo en el teléfono (Vercel, gratis)

El teléfono necesita una dirección con HTTPS. En el teléfono Lyra no reproduce audio (Spotify no lo permite en navegadores móviles): muestra la letra y controla tu app de Spotify.

1. Entra a https://vercel.com e inicia sesión con tu cuenta de GitHub.
2. **Add New → Project**, elige el repo `lyra` y da clic en **Import**.
3. En **Environment Variables** agrega `VITE_SPOTIFY_CLIENT_ID` con tu Client ID. Da clic en **Deploy**.
4. Copia la dirección que te da Vercel (algo como `https://lyra-xxxx.vercel.app`).
5. En el Dashboard de Spotify → tu app → **Settings → Edit**, agrega la Redirect URI `https://lyra-xxxx.vercel.app/callback` (con tu dirección) y guarda.
6. En el teléfono abre esa dirección en Chrome, inicia sesión y, en el menú ⋮, elige **Agregar a la pantalla principal**. Queda como una app.

Cada vez que hagas `git push`, Vercel publica la nueva versión solo.

## Compartir con amigos

El modo desarrollo de Spotify permite hasta 5 cuentas. Para agregar a alguien: Dashboard → tu app → **User Management** → su nombre y correo de Spotify.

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
  lib/library.ts        Cola, playlists, "me gusta" y búsqueda
  lib/settings.ts       Ajustes, temas y fuentes
  components/LibraryPanel.tsx   Panel de biblioteca
  components/SettingsPanel.tsx  Panel de personalización
  App.tsx               Pantalla principal y atajos de teclado
public/
  manifest.webmanifest, sw.js, icons/   Para instalarla como app (PWA)
  styles.css       Estilos (variables CSS para los temas)
```
