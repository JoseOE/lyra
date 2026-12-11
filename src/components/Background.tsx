import { BackgroundRender } from '@applemusic-like-lyrics/react';

interface Props {
  cover?: string;
  playing: boolean;
  hasLyric: boolean;
}

/** Fondo fluido animado de AMLL hecho con los colores de la portada. */
export function Background({ cover, playing, hasLyric }: Props) {
  return (
    <>
      {/* Respaldo: la portada difuminada con CSS, visible mientras carga el fondo animado o si WebGL falla */}
      {cover && <div className="bg" style={{ backgroundImage: `url(${cover})` }} />}
      {cover && (
        <div className="bg-fluid">
          <BackgroundRender
            style={{ width: '100%', height: '100%' }}
            album={cover}
            playing={playing}
            hasLyric={hasLyric}
            fps={30}
            flowSpeed={2}
            renderScale={0.5}
          />
        </div>
      )}
      <div className="bg-shade" />
    </>
  );
}
