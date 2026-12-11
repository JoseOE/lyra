import { useState } from 'react';
import { installSteps, useInstallPrompt } from '../hooks/useInstallPrompt';
import { IS_TV } from '../lib/platform';

/** Botón para instalar Lyra como app; si el navegador no lo permite automáticamente, muestra cómo hacerlo. */
export function InstallHelp({ className = '' }: { className?: string }) {
  const { canInstall, installed, install } = useInstallPrompt();
  const [open, setOpen] = useState(false);

  if (IS_TV) return null;
  if (installed) return <p className={`install-done ${className}`}>Lyra ya está instalada en este dispositivo.</p>;

  if (canInstall) {
    return (
      <button className={`install-btn ${className}`} onClick={install}>
        Instalar como app
      </button>
    );
  }

  return (
    <div className={`install-help ${className}`}>
      <button className="install-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        Cómo instalarla como app
      </button>
      {open && <p className="install-steps">{installSteps()}</p>}
    </div>
  );
}
