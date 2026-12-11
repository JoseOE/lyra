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
- **Sincronía de la letra:** si una canción va adelantada o atrasada, ajústala en **Personalizar → Letra → Sincronía de esta canción**.

## Letras

- Vienen de [LRCLIB](https://lrclib.net) (gratis, sin clave) y se muestran con [AMLL](https://github.com/amll-dev/applemusic-like-lyrics).
- Si la letra va adelantada o atrasada, ajústala en **Personalizar → Letra → Sincronía de esta canción** (pasos de 0.25 s). Se guarda por canción; clic en el número para quitar el ajuste.
- Necesitan internet: se descargan de LRCLIB la primera vez y se guardan en el navegador (las últimas 150 canciones), así que la segunda vez cargan al instante.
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

## Usar Lyra en la TV (Hisense VIDAA y otras)

Las TV con VIDAA no permiten instalar apps propias, así que Lyra se abre en el navegador de la TV con un **modo TV**:

1. Abre el navegador de la TV y entra a tu dirección de Vercel. Guárdala en favoritos para no escribirla otra vez.
2. Inicia sesión una sola vez (correo y contraseña de Spotify con el control). La sesión queda guardada.
3. Pon música desde la app de Spotify de la TV o desde tu teléfono. En la TV, Lyra no reproduce el audio: muestra la letra y controla la música.

Con el control: **flechas** para moverte, **OK** para elegir, **Atrás** para cerrar un panel. Si tu control tiene botones de música (⏯ ⏭ ⏮ ⏩ ⏪), también funcionan. Sobre la barra de progreso, izquierda/derecha retroceden o adelantan 10 s.

Lyra detecta la TV sola. Si no la detecta, entra una vez a `https://TU-DIRECCION.vercel.app/?tv=1`, o actívalo en **Personalizar → Modo TV**. En la TV el fondo va sin animación y la letra sin desenfoque para que vaya fluido; se puede cambiar en Personalizar.

## Compartir con amigos

El modo desarrollo de Spotify permite hasta 5 cuentas por app. Para agregar a alguien: Dashboard → tu app → **User Management** → su nombre y el correo de su cuenta de Spotify. Luego mándale tu enlace de Vercel; cada quien entra con su propia cuenta y sus ajustes se guardan en su dispositivo.

Quien no esté en la lista no podrá iniciar sesión. Las cuentas sin Premium probablemente solo puedan ver la canción y la letra, sin controles.

## Cómo tener tu propia Lyra

Si quieres tu propia versión (con tus propios 5 lugares), sigue estos pasos. Necesitas una cuenta de Spotify Premium, una de GitHub y Node.js 20 o más nuevo.

1. **Copia el proyecto.** En GitHub, abre este repositorio y da clic en **Fork** para tener tu copia. Después descárgala:
   ```bash
   git clone https://github.com/TU_USUARIO/lyra.git
   cd lyra
   ```
2. **Crea tu app en Spotify.** En https://developer.spotify.com/dashboard → **Create app**:
   - Redirect URI: `http://127.0.0.1:5173/callback`
   - APIs: **Web API** y **Web Playback SDK**
   - Guarda y copia el **Client ID** desde **Settings**.
3. **Configura y prueba en tu computadora:**
   ```bash
   copy .env.example .env.local     # macOS/Linux: cp .env.example .env.local
   # abre .env.local y pega tu Client ID
   npm install
   npm run dev
   ```
   Abre http://127.0.0.1:5173 e inicia sesión.
4. **Publícala** siguiendo la sección [Publicarlo para usarlo en el teléfono](#publicarlo-para-usarlo-en-el-teléfono-vercel-gratis): importa tu fork en Vercel, agrega `VITE_SPOTIFY_CLIENT_ID` y registra en Spotify la Redirect URI `https://TU-DIRECCION.vercel.app/callback`.
5. **Invita a tus amigos** desde **User Management** (máximo 5).

### Licencia

Lyra usa [AMLL](https://github.com/amll-dev/applemusic-like-lyrics), que tiene licencia AGPL-3.0. Si compartes tu versión con otras personas, su código también debe quedar público (por ejemplo, dejando tu fork de GitHub como público).

Las letras vienen de LRCLIB y tienen derechos de sus autores: Lyra es para uso personal, no para publicar letras.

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
