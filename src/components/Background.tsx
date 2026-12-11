import { BackgroundRender } from '@applemusic-like-lyrics/react';
import { useSettings } from '../hooks/useSettings';

interface Props {
  cover?: string;
  playing: boolean;
  hasLyric: boolean;
}

/** Fondo según los ajustes: fluido animado (AMLL), portada difuminada o color sólido. */
export function Background({ cover, playing, hasLyric }: Props) {
  const { settings } = useSettings();
  const mode = cover ? settings.background : 'solid';

  return (
    <>
      {mode === 'solid' && <div className="bg-solid" style={{ background: settings.solidColor }} />}
      {/* La portada difuminada también sirve de respaldo mientras carga el fondo fluido o si WebGL falla */}
      {mode !== 'solid' && <div className="bg" style={{ backgroundImage: `url(${cover})` }} />}
      {mode === 'fluid' && (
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
