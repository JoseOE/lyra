// Instalar Lyra como app. Chrome/Edge avisan con "beforeinstallprompt"; se guarda el evento para usarlo con un botón propio.
// Este módulo se importa en main.tsx para escuchar el evento desde el inicio.
import { useEffect, useReducer } from 'react';

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

let deferred: InstallEvent | null = null;
let installedNow = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e as InstallEvent;
  notify();
});
window.addEventListener('appinstalled', () => {
  deferred = null;
  installedNow = true;
  notify();
});

export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** Instrucciones para instalar según el navegador, cuando no hay botón automático. */
export function installSteps(): string {
  const ua = navigator.userAgent;
  if (/HuaweiBrowser/i.test(ua)) {
    return 'En el navegador de Huawei: toca el menú (abajo o arriba a la derecha) y busca "Añadir a" → "Pantalla de inicio". Si no aparece, abre esta página en Chrome.';
  }
  if (/SamsungBrowser/i.test(ua)) {
    return 'En Samsung Internet: toca el menú ☰ → "Añadir página a" → "Pantalla de inicio".';
  }
  if (/iPhone|iPad|iPod/i.test(ua)) {
    return 'En Safari: toca el botón Compartir (el cuadro con la flecha) y elige "Agregar a inicio".';
  }
  if (/Android/i.test(ua)) {
    return 'En Chrome: toca ⋮ (arriba a la derecha) y elige "Instalar app" o "Agregar a la pantalla principal".';
  }
  return 'En Chrome o Edge: usa el ícono de instalar que aparece al final de la barra de direcciones, o el menú → "Instalar Lyra".';
}

export function useInstallPrompt() {
  const [, rerender] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    const l = () => rerender();
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  return {
    canInstall: !!deferred,
    installed: installedNow || isStandalone(),
    install: async () => {
      if (!deferred) return;
      await deferred.prompt();
      await deferred.userChoice.catch(() => null);
      deferred = null;
      notify();
    },
  };
}
