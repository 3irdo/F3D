import React, { useEffect, useState } from 'react';
import type { ParamSpec, ShelfParams } from '../../lib/forge/configurator';
import { PARAM_SPECS } from '../../lib/forge/configurator';

interface ParamsPanelProps {
  params: ShelfParams;
  onCommit: (key: keyof ShelfParams, value: number) => void;
  resetToken: number;
}

type Drafts = Partial<Record<keyof ShelfParams, string>>;

const GROUPS: readonly { id: ParamSpec['group']; title: string; description: string }[] = [
  {
    id: 'grid',
    title: 'Estructura',
    description: 'Define el tamaño del grid y la separación entre nodos.',
  },
  {
    id: 'print',
    title: 'Pieza imprimible',
    description: 'Ajusta la varilla y la geometría del conector.',
  },
];

export const ParamsPanel: React.FC<ParamsPanelProps> = ({ params, onCommit, resetToken }) => {
  const [drafts, setDrafts] = useState<Drafts>({});

  // "Restablecer" must also discard any half-typed value still in an input.
  useEffect(() => {
    setDrafts({});
  }, [resetToken]);

  const changeDraft = (key: keyof ShelfParams, value: string): void => {
    setDrafts((prev) => ({ ...prev, [key]: value }));
  };

  const clearDraft = (key: keyof ShelfParams): void => {
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const commit = (spec: ParamSpec): void => {
    const raw = drafts[spec.key];
    if (raw === undefined) {
      return;
    }
    const parsed = Number(raw);
    // Clearing a field should not jump to the minimum while the user is typing;
    // on blur we fall back to the last committed value instead.
    const value = raw.trim() !== '' && Number.isFinite(parsed) ? parsed : params[spec.key];
    onCommit(spec.key, value);
    clearDraft(spec.key);
  };

  return (
    <section className="bg-surface border border-line rounded-xl p-5 md:p-6">
      <div>
        <h2 className="text-lg font-semibold text-ink">Medidas</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">
          Todo se mide en milímetros. La previsualización se actualiza al instante.
        </p>
      </div>

      {GROUPS.map((group, index) => (
        <div key={group.id} className={index === 0 ? 'mt-5' : 'mt-5 border-t border-line pt-5'}>
          <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-ink-muted">
            {group.title}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">{group.description}</p>

          <div className="mt-4 space-y-4">
            {PARAM_SPECS.filter((spec) => spec.group === group.id).map((spec) => {
              const inputId = `param-${spec.key}`;
              const helpId = `${inputId}-help`;
              const value = drafts[spec.key] ?? String(params[spec.key]);

              return (
                <div key={spec.key}>
                  <label htmlFor={inputId} className="text-sm font-medium text-ink">
                    {spec.label}
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id={inputId}
                      type="number"
                      value={value}
                      min={spec.min}
                      max={spec.max}
                      step={spec.step}
                      inputMode={spec.integer ? 'numeric' : 'decimal'}
                      aria-describedby={helpId}
                      onChange={(event) => changeDraft(spec.key, event.target.value)}
                      onBlur={() => commit(spec)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          commit(spec);
                        }
                      }}
                      className={`input-field tabular-nums ${spec.unit ? 'pr-14' : ''}`}
                    />
                    {spec.unit && (
                      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-ink-muted">
                        {spec.unit}
                      </span>
                    )}
                  </div>
                  <p id={helpId} className="mt-1 text-xs leading-relaxed text-ink-muted">
                    {spec.help}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
};
