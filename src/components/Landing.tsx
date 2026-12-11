import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { IS_TV } from '../lib/platform';
import { InstallHelp } from './InstallHelp';
import './landing.css';

// Texto de muestra (escrito para Lyra): explica lo que hace la app mientras se anima como una letra.
const DEMO = [
  'Esta es la letra de lo que suena',
  'cada línea aparece justo a tiempo',
  'la que se canta brilla al frente',
  'las demás esperan difuminadas',
  'el fondo toma los colores de la portada',
  'pon tu canción y míralo en vivo',
];
const STEP_MS = 2800;

function LyricDemo() {
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [active, setActive] = useState(reduced ? 2 : 0);
  const [offset, setOffset] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<(HTMLParagraphElement | null)[]>([]);

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => setActive((i) => (i + 1) % DEMO.length), STEP_MS);
    return () => window.clearInterval(id);
  }, [reduced]);

  // Coloca la línea activa a un 38 % de la altura, como en el reproductor.
  useLayoutEffect(() => {
    const place = () => {
      const box = boxRef.current;
      const line = lineRefs.current[active];
      if (box && line) setOffset(box.clientHeight * 0.38 - line.offsetTop - line.offsetHeight / 2);
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [active]);

  return (
    <div className="demo" ref={boxRef} aria-hidden="true">
      <div className="demo-track" style={{ transform: `translateY(${offset}px)` }}>
        {DEMO.map((text, i) => {
          const d = Math.abs(i - active);
          return (
            <p
              key={i}
              ref={(el) => {
                lineRefs.current[i] = el;
              }}
              className={`demo-line${i === active ? ' on' : ''}${i < active ? ' past' : ''}`}
              style={{ '--d': d } as React.CSSProperties}
            >
              {/* La clave fuerza a reiniciar el barrido de color en cada línea nueva */}
              <span key={i === active ? `on-${active}` : 'off'} style={{ animationDuration: `${STEP_MS}ms` }}>
                {text}
              </span>
            </p>
          );
        })}
      </div>
    </div>
  );
}

interface Props {
  error: string | null;
  onLogin: () => void;
}

export function Landing({ error, onLogin }: Props) {
  return (
    <main className="landing">
      <div className="landing-bg" aria-hidden="true">
        <span className="blob b1" />
        <span className="blob b2" />
        <span className="blob b3" />
      </div>

      <section className="landing-copy">
        <h1 className="wordmark">Lyra</h1>
        <p className="lede">La letra de lo que suena en tu Spotify, sincronizada línea por línea y a pantalla completa.</p>
        <div className="landing-actions">
          <button className="connect" onClick={onLogin} autoFocus={IS_TV}>
            Conectar con Spotify
          </button>
          <InstallHelp className="on-landing" />
        </div>
        {error && (
          <p className="landing-error" role="alert">
            {error}
          </p>
        )}
        {IS_TV && (
          <p className="tv-note">
            En la TV solo tienes que iniciar sesión una vez: escribe tu correo y contraseña de Spotify con el control y la sesión
            queda guardada. La música se reproduce desde la app de Spotify de la TV o desde tu teléfono; Lyra muestra la letra y la
            controla.
          </p>
        )}
        <p className="fine">Tu sesión se guarda solo en este dispositivo. Puedes cerrarla cuando quieras desde el botón Salir.</p>
      </section>

      <LyricDemo />
    </main>
  );
}
