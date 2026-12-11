// Navegación con las flechas del control de la TV: mueve el foco al elemento más cercano en esa dirección.
export type Dir = 'up' | 'down' | 'left' | 'right';

const SELECTOR =
  'button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function visible(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return false;
  if (el.closest('[inert], [hidden], [aria-hidden="true"]')) return false;
  const style = getComputedStyle(el);
  return style.visibility !== 'hidden' && style.display !== 'none';
}

/** Elementos a los que se puede llegar: si hay un panel abierto, solo los de ese panel. */
export function focusables(): HTMLElement[] {
  const root = document.querySelector<HTMLElement>('.drawer.open') ?? document.body;
  return Array.from(root.querySelectorAll<HTMLElement>(SELECTOR)).filter(visible);
}

export function focusFirst(root?: Element | null): boolean {
  const list = root
    ? Array.from(root.querySelectorAll<HTMLElement>(SELECTOR)).filter(visible)
    : focusables();
  const el = list[0];
  if (!el) return false;
  focusEl(el);
  return true;
}

export function focusEl(el: HTMLElement) {
  el.focus({ preventScroll: true });
  // Solo desplaza el contenedor con scroll más cercano (la pantalla principal está fija).
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

export function moveFocus(dir: Dir): boolean {
  const list = focusables();
  const current = document.activeElement as HTMLElement | null;
  if (!current || current === document.body || !list.includes(current)) {
    return focusFirst();
  }
  const a = current.getBoundingClientRect();
  const ax = a.left + a.width / 2;
  const ay = a.top + a.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const el of list) {
    if (el === current) continue;
    const b = el.getBoundingClientRect();
    const dx = b.left + b.width / 2 - ax;
    const dy = b.top + b.height / 2 - ay;

    // Solo cuenta lo que está en la dirección pedida.
    if (dir === 'right' && dx <= 4) continue;
    if (dir === 'left' && dx >= -4) continue;
    if (dir === 'down' && dy <= 4) continue;
    if (dir === 'up' && dy >= -4) continue;

    // Distancia entre bordes: en la dirección pedida pesa completa; de lado pesa menos.
    // Así "abajo" lleva al siguiente renglón aunque el control esté a la derecha.
    const gapX = Math.max(0, b.left - a.right, a.left - b.right);
    const gapY = Math.max(0, b.top - a.bottom, a.top - b.bottom);
    const vertical = dir === 'up' || dir === 'down';
    const score = vertical
      ? gapY + gapX * 0.6 + Math.abs(dx) * 0.05 // arriba/abajo: el siguiente renglón, aunque esté a un lado
      : Math.abs(dx) + gapY * 3; // izquierda/derecha: casi siempre en el mismo renglón
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  if (!best) return false;
  focusEl(best);
  return true;
}
