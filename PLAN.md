# Plan de trabajo — Lyra

Reproductor web conectado a Spotify con la estética de la vista de letras de Apple Music.

## Objetivo

- **Ver:** portada, título, artista, letra sincronizada que avanza (línea activa resaltada, las demás difuminadas) y fondo con los colores de la portada.
- **Controlar:** play/pausa, anterior/siguiente, barra de progreso, volumen, cola, playlists y búsqueda.
- **Personalizar:** temas, fuentes, nivel de blur, modo solo letra y más.
- **Dónde:** navegador a pantalla completa (principal); teléfono como control remoto; después, versión dentro de Spotify de escritorio.
- **Para quién:** por ahora solo tú; se puede compartir con hasta 5 personas.

## Decisiones técnicas

| Tema | Decisión | Por qué |
|---|---|---|
| Stack | Vite + React + TypeScript | Ya usas React (Expo en GymTrack); rápido y sin backend |
| Login | OAuth Authorization Code + PKCE | No requiere servidor ni guardar el Client Secret |
| Audio en la PC | Web Playback SDK | El navegador se vuelve un dispositivo de Spotify (requiere Premium) y da el progreso exacto |
| Control y datos | Spotify Web API | Cola, playlists, búsqueda, controles |
| Letras | LRCLIB (gratis, sin clave) | Spotify no expone letras por su API |
| Animaciones | Librería AMLL (Apple Music-like Lyrics): componente de letra + fondo fluido | Está hecha para imitar Apple Music; ahorra mucho trabajo. Licencia AGPL-3.0: el código debe quedar público si se comparte (el repo ya lo es) |
| Ajustes | localStorage | Solo es para ti; no hace falta base de datos |
| Teléfono | PWA instalable | Mismo código; en el teléfono controla la app de Spotify |

## Límites a tener en cuenta

- **Modo desarrollo de Spotify (desde feb 2026):** el dueño necesita Premium, 1 app por cuenta y máximo 5 usuarios (cada uno se agrega a mano en el Dashboard). Publicarlo para cualquiera no es viable.
- **Búsqueda:** en modo desarrollo devuelve como máximo 10 resultados por llamada; hay que paginar.
- **Letras:** LRCLIB sincroniza por línea. Muchas canciones poco conocidas no tienen versión sincronizada; en ese caso se muestra la letra estática o un aviso. El resaltado palabra por palabra casi nunca está disponible.
- **Web Playback SDK no funciona en navegadores de teléfono:** en el celular la app funciona como control remoto de Spotify.
- **Redirect URI:** en local debe ser `http://127.0.0.1:5173/callback`; para usarlo en el teléfono hay que publicarlo con HTTPS (Vercel, Netlify o GitHub Pages, gratis).
- **Letras y marca:** las letras tienen derechos de autor; mantenerlo personal. Si se comparte, evitar usar "Spotify" en el nombre.

## Fases

### Fase 0 — Base del proyecto ✅ (hecho)
- [x] Estructura Vite + React + TypeScript
- [x] Login con Spotify (PKCE) y renovación de tokens
- [x] Mostrar canción actual con portada, progreso interpolado y fondo difuminado
- [x] App creada en el Dashboard y probada

### Fase 1 — Reproductor completo ✅
- [x] Integrar Web Playback SDK: el navegador aparece como dispositivo "Lyra"
- [x] Botón para transferir la reproducción a este navegador o a otro dispositivo
- [x] Controles: play/pausa, anterior/siguiente, seek arrastrando la barra, volumen, shuffle, repeat
- [x] Volumen: si Spotify no deja controlarlo en un dispositivo (pasa con la app de escritorio y el teléfono), se explica y se ofrece "Escuchar en Lyra"
- [x] Atajos de teclado (espacio, flechas, F para pantalla completa)
- [x] Pantalla completa y Wake Lock (que no se apague la pantalla)
- [x] Ocultar cursor y controles tras unos segundos sin mover el mouse

### Fase 2 — Diseño estilo Apple Music ✅
- [x] Fondo fluido animado con el componente de fondo de AMLL (usa la portada)
- [x] Transición suave al cambiar de canción
- [x] Layout responsivo: dos columnas en PC, una en teléfono
- [x] Tipografía grande y en negrita para la letra

### Fase 3 — Letras sincronizadas ✅
- [x] Cliente de LRCLIB (`/api/get` con título, artista, álbum y duración; `/api/search` como respaldo)
- [x] Convertir LRC al formato de AMLL (`parseLrc` de @applemusic-like-lyrics/lyric)
- [x] Motor de sincronización: línea activa según el progreso interpolado
- [x] Mostrar la letra con el componente LyricPlayer de AMLL (blur, escala y scroll con resorte); ajustar estilos propios encima
- [x] Clic en una línea para saltar a ese momento
- [x] Ajuste manual de desfase (± ms) por canción
- [x] Caché de letras para no repetir peticiones
- [x] Respaldo: letra estática o mensaje "sin letra"

### Fase 4 — Biblioteca ✅
- [x] Panel de cola (ver lo que sigue, agregar a la cola)
- [x] Mis playlists y su contenido; reproducir desde una canción
- [x] Búsqueda de canciones, artistas y álbumes (con paginación)
- [x] Navegación tipo panel lateral que no tape la letra

### Fase 5 — Personalización ✅
- [x] Panel de ajustes
- [x] Temas predefinidos (Apple, Minimal, Neón, Claro) + colores propios
- [x] Fuentes (varias de Google Fonts), tamaño y alineación de la letra
- [x] Nivel de blur, brillo y tipo de fondo (fluido, portada, color sólido)
- [x] Modo solo letra (oculta portada y controles)
- [x] Guardar y exportar/importar configuración

### Fase 6 — Teléfono y publicación ✅ (código listo; falta publicar en Vercel)
- [x] Convertir en PWA (manifest, ícono, instalable en Android)
- [ ] **Tú:** publicar con HTTPS en Vercel y agregar esa Redirect URI en el Dashboard (pasos en el README)
- [x] Modo control remoto en el teléfono

### Fase 6b — Modo TV ✅ (hecho, falta probarlo en la Hisense)
- [x] Detección de TV (VIDAA, Tizen, webOS, etc.) o forzarlo con `?tv=1` / Personalizar
- [x] Sin reproductor propio en la TV; elige solo un dispositivo con Spotify abierto
- [x] Navegación con flechas, OK y Atrás; teclas de música del control
- [x] Foco muy visible, interfaz más grande, fondo y letra más ligeros por defecto
- [x] Pantalla de entrada con instrucciones para la TV

### Fase 7 — Extras (opcionales, pendientes)
- [ ] Versión dentro de Spotify de escritorio con Spicetify (custom app que reutilice componentes)
- [ ] Compartir con hasta 5 amigos (allowlist del Dashboard)
- [ ] Traducción de la letra
- [ ] Visualizador o efectos al ritmo de la música
- [ ] Empaquetar como app nativa (Capacitor o Tauri) si la PWA no basta

## Decisiones tomadas

- Nombre: **Lyra**
- Repositorio: github.com/JoseOE/lyra
- Animaciones: AMLL (si algo no se ve bien, se ajusta con estilos propios)
- Volumen: Spotify no deja controlar el volumen de la app de escritorio ni del teléfono desde otra app; Lyra lo explica y ofrece "Escuchar en Lyra"
- TV Hisense con VIDAA: no permite instalar apps propias; Lyra se usa en su navegador con el modo TV
- Sin internet no funciona: Spotify no deja usar las canciones descargadas fuera de su app y la API necesita conexión
- Playlists ajenas: en modo desarrollo Spotify solo deja ver las canciones de tus propias playlists; las demás se reproducen completas
