import { useRef, type ReactNode } from 'react';
import { useSettings } from '../hooks/useSettings';
import { defaultSettings, FONTS, sanitize, THEMES, type Settings } from '../lib/settings';
import { IS_TV, setTvPref, TV_DETECTED, TV_PREF, type TvPref } from '../lib/platform';
import { Drawer } from './Drawer';
import { InstallHelp } from './InstallHelp';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Desfase de la letra de la canción actual (null si no hay canción) */
  offset: number | null;
  onOffset: (ms: number) => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="set-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function Toggle({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="set-row toggle-row">
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" className="switch" checked={value} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function Slider(props: { label: string; value: number; min: number; max: number; step: number; format: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <label className="set-row">
      <span>{props.label}</span>
      <span className="slider">
        <input
          type="range"
          min={props.min}
          max={props.max}
          step={props.step}
          value={props.value}
          onChange={(e) => props.onChange(Number(e.target.value))}
        />
        <output>{props.format(props.value)}</output>
      </span>
    </label>
  );
}

function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="segmented">
      {options.map((o) => (
        <button key={o.id} className={value === o.id ? 'on' : ''} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SettingsPanel({ open, onClose, offset, onOffset }: Props) {
  const { settings: s, update, replace } = useSettings();
  const fileRef = useRef<HTMLInputElement>(null);

  // Cualquier cambio manual convierte el tema en "personalizado".
  const set = (patch: Partial<Settings>) => update({ ...patch, theme: 'custom' });

  const exportSettings = () => {
    const blob = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'lyra-ajustes.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importSettings = async (file: File) => {
    try {
      replace(sanitize(JSON.parse(await file.text())));
    } catch {
      alert('Ese archivo no es una configuración válida de Lyra.');
    }
  };

  return (
    <Drawer open={open} onClose={onClose} title={<span className="drawer-heading">Personalizar</span>}>
      <div className="settings">
        <Section title="Tema">
          <div className="themes">
            {THEMES.map((t) => (
              <button
                key={t.id}
                className={`theme-card theme-${t.id}${s.theme === t.id ? ' on' : ''}`}
                onClick={() => update({ ...t.values, theme: t.id })}
              >
                <span className="theme-swatch" />
                {t.label}
              </button>
            ))}
          </div>
          {s.theme === 'custom' && <p className="panel-hint">Personalizado</p>}
        </Section>

        <Section title="Fondo">
          <Segmented
            value={s.background}
            onChange={(background) => set({ background })}
            options={[
              { id: 'fluid', label: 'Fluido' },
              { id: 'cover', label: 'Portada' },
              { id: 'solid', label: 'Color' },
            ]}
          />
          {s.background === 'cover' && (
            <Slider label="Desenfoque" value={s.bgBlur} min={0} max={200} step={5} format={(v) => `${v}px`} onChange={(bgBlur) => set({ bgBlur })} />
          )}
          {s.background === 'solid' && (
            <label className="set-row">
              <span>Color</span>
              <input type="color" value={s.solidColor} onChange={(e) => set({ solidColor: e.target.value })} />
            </label>
          )}
          <Slider label="Oscurecer" value={s.bgDim} min={0} max={0.8} step={0.05} format={(v) => `${Math.round(v * 100)}%`} onChange={(bgDim) => set({ bgDim })} />
        </Section>

        <Section title="Colores">
          <label className="set-row">
            <span>Acento</span>
            <input type="color" value={s.accent} onChange={(e) => set({ accent: e.target.value })} />
          </label>
          <label className="set-row">
            <span>Texto</span>
            <Segmented
              value={s.textColor}
              onChange={(textColor) => set({ textColor })}
              options={[
                { id: 'light', label: 'Claro' },
                { id: 'dark', label: 'Oscuro' },
              ]}
            />
          </label>
        </Section>

        <Section title="Letra">
          <label className="set-row">
            <span>Fuente</span>
            <select value={s.lyricsFont} onChange={(e) => set({ lyricsFont: e.target.value })}>
              {FONTS.map((f) => (
                <option key={f.id} value={f.id}>{f.label}</option>
              ))}
            </select>
          </label>
          <Slider label="Tamaño" value={s.lyricsScale} min={0.6} max={1.6} step={0.05} format={(v) => `${Math.round(v * 100)}%`} onChange={(lyricsScale) => set({ lyricsScale })} />
          <label className="set-row">
            <span>Alineación</span>
            <Segmented
              value={s.lyricsAlign}
              onChange={(lyricsAlign) => set({ lyricsAlign })}
              options={[
                { id: 'left', label: 'Izquierda' },
                { id: 'center', label: 'Centro' },
              ]}
            />
          </label>
          {offset !== null && (
            <div className="set-row">
              <span>
                Sincronía de esta canción
                <small>Si la letra va adelantada o atrasada respecto a la voz</small>
              </span>
              <span className="offset-ctl">
                <button className="icon-btn small" onClick={() => onOffset(offset - 250)} aria-label="Mostrar la letra antes">−</button>
                <button className="offset-label" onClick={() => onOffset(0)} disabled={offset === 0} title="Quitar el ajuste">
                  {offset === 0 ? '0.00 s' : `${offset > 0 ? '+' : ''}${(offset / 1000).toFixed(2)} s`}
                </button>
                <button className="icon-btn small" onClick={() => onOffset(offset + 250)} aria-label="Mostrar la letra después">+</button>
              </span>
            </div>
          )}
          <Toggle label="Difuminar líneas que no suenan" value={s.lyricsBlur} onChange={(lyricsBlur) => set({ lyricsBlur })} />
          <Toggle label="Agrandar la línea actual" value={s.lyricsZoom} onChange={(lyricsZoom) => set({ lyricsZoom })} />
          <Toggle
            label="Movimiento con rebote"
            hint="Desactívalo si la computadora va lenta"
            value={s.lyricsSpring}
            onChange={(lyricsSpring) => set({ lyricsSpring })}
          />
        </Section>

        <Section title="Pantalla">
          <Toggle label="Modo solo letra" hint="Tecla L" value={s.lyricsOnly} onChange={(lyricsOnly) => update({ lyricsOnly })} />
          <Slider
            label="Ocultar controles tras"
            value={s.hideAfter}
            min={0}
            max={10}
            step={1}
            format={(v) => (v === 0 ? 'Nunca' : `${v} s`)}
            onChange={(hideAfter) => update({ hideAfter })}
          />
        </Section>

        <Section title="Modo TV">
          <Segmented<TvPref>
            value={TV_PREF}
            onChange={(v) => setTvPref(v)}
            options={[
              { id: 'auto', label: 'Automático' },
              { id: 'on', label: 'Activado' },
              { id: 'off', label: 'Desactivado' },
            ]}
          />
          <p className="panel-hint">
            {IS_TV ? 'Activo' : 'Inactivo'}
            {TV_PREF === 'auto' && (TV_DETECTED ? ' (se detectó una TV)' : ' (no se detectó una TV)')}. Al cambiarlo, la página se recarga.
          </p>
        </Section>

        {!IS_TV && (
          <Section title="App">
            <InstallHelp className="pill-like" />
          </Section>
        )}

        <Section title="Configuración">
          <div className="set-actions">
            <button className="pill" onClick={exportSettings}>Exportar</button>
            <button className="pill" onClick={() => fileRef.current?.click()}>Importar</button>
            <button className="pill" onClick={() => replace(defaultSettings())}>Restablecer</button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importSettings(f);
              e.target.value = '';
            }}
          />
        </Section>
      </div>
    </Drawer>
  );
}
