// Detecta en qué tipo de dispositivo corre Lyra: computadora, teléfono o TV.
const ua = navigator.userAgent;

/** Navegadores de Smart TV conocidos (Hisense VIDAA, Samsung Tizen, LG webOS, Sony, Fire TV, etc.). */
const TV_RE = /VIDAA|Hisense|SmartTV|SMART-TV|Tizen|Web0S|webOS|NetCast|BRAVIA|HbbTV|CrKey|AFT[A-Z]|GoogleTV|Android TV|AndroidTV|Opera TV|Roku/i;

export type TvPref = 'auto' | 'on' | 'off';
const KEY = 'lyra.tv';

/** Preferencia del modo TV. Con ?tv=1 o ?tv=0 en la dirección se fuerza y se recuerda. */
function readPref(): TvPref {
  const param = new URLSearchParams(window.location.search).get('tv');
  if (param === '1' || param === '0') {
    const v: TvPref = param === '1' ? 'on' : 'off';
    try {
      localStorage.setItem(KEY, v);
    } catch {
      /* sin almacenamiento */
    }
    return v;
  }
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'on' || v === 'off') return v;
  } catch {
    /* sin almacenamiento */
  }
  return 'auto';
}

export const TV_PREF = readPref();
export const TV_DETECTED = TV_RE.test(ua);
export const IS_TV = TV_PREF === 'on' || (TV_PREF === 'auto' && TV_DETECTED);
export const IS_MOBILE = !IS_TV && /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
/** El Web Playback SDK solo funciona en navegadores de computadora. */
export const SUPPORTS_SDK = !IS_TV && !IS_MOBILE;

if (IS_TV) document.documentElement.classList.add('tv');

/** Cambia la preferencia y recarga (el modo TV cambia cómo arranca la app). */
export function setTvPref(v: TvPref) {
  try {
    if (v === 'auto') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, v);
  } catch {
    /* sin almacenamiento */
  }
  const url = new URL(window.location.href);
  url.searchParams.delete('tv');
  window.location.replace(url.toString());
}
