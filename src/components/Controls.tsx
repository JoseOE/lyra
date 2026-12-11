import type { RepeatMode } from '../lib/spotify';
import { Icon } from './Icon';

interface Props {
  playing: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onShuffle: () => void;
  onRepeat: () => void;
}

const REPEAT_LABEL: Record<RepeatMode, string> = {
  off: 'Repetir: desactivado',
  context: 'Repetir: todo',
  track: 'Repetir: una canción',
};

export function Controls(p: Props) {
  return (
    <div className="controls">
      <button
        className={`icon-btn toggle${p.shuffle ? ' on' : ''}`}
        onClick={p.onShuffle}
        aria-label={p.shuffle ? 'Desactivar aleatorio' : 'Activar aleatorio'}
        title="Aleatorio (S)"
      >
        <Icon name="shuffle" size={20} />
      </button>
      <button className="icon-btn" onClick={p.onPrevious} aria-label="Anterior" title="Anterior (Shift + ←)">
        <Icon name="previous" size={30} />
      </button>
      <button
        className="icon-btn play"
        onClick={p.onTogglePlay}
        aria-label={p.playing ? 'Pausar' : 'Reproducir'}
        title="Play / Pausa (Espacio)"
      >
        <Icon name={p.playing ? 'pause' : 'play'} size={34} />
      </button>
      <button className="icon-btn" onClick={p.onNext} aria-label="Siguiente" title="Siguiente (Shift + →)">
        <Icon name="next" size={30} />
      </button>
      <button
        className={`icon-btn toggle${p.repeat !== 'off' ? ' on' : ''}`}
        onClick={p.onRepeat}
        aria-label={REPEAT_LABEL[p.repeat]}
        title={`${REPEAT_LABEL[p.repeat]} (R)`}
      >
        <Icon name={p.repeat === 'track' ? 'repeatOne' : 'repeat'} size={20} />
      </button>
    </div>
  );
}
