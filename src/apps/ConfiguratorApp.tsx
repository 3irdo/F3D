import React, { useMemo, useState } from 'react';
import { ConfiguratorGrid } from '../components/configurator/ConfiguratorGrid';
import { ParamsPanel } from '../components/configurator/ParamsPanel';
import { Button } from '../components/ui/Button';
import type { ConnectorType, NodeKey, ShelfParams, ShelfPlate } from '../lib/forge/configurator';
import {
  CONNECTOR_LABELS,
  DEFAULT_PARAMS,
  PRINT_BED_MM,
  buildShelfPlate,
  coerceParams,
  createSelection,
  pruneSelection,
  rodCutLengths,
  shelfFileName,
  summarizeSelection,
  toggleNode,
  validateParams,
} from '../lib/forge/configurator';
import { binaryStlSize, toBinaryStl } from '../lib/forge/stl';

const EMPTY_PLATE: ShelfPlate = {
  triangles: [],
  parts: [],
  volumeMm3: 0,
  filamentGrams: 0,
  width: 0,
  depth: 0,
  overlapNodes: 0,
};

const CONNECTOR_TYPES: readonly ConnectorType[] = ['X', 'T', 'L', 'I'];

const TYPE_CHIP: Record<ConnectorType, string> = {
  X: 'bg-brand text-white',
  T: 'bg-action text-ink',
  L: 'bg-success text-white',
  I: 'bg-ink-muted text-white',
};

type StatusTone = 'idle' | 'success' | 'error';

interface DownloadStatus {
  tone: StatusTone;
  message: string;
}

const STATUS_TONE_CLASS: Record<StatusTone, string> = {
  idle: 'text-ink-muted',
  success: 'text-success',
  error: 'text-danger',
};

function formatGrams(value: number): string {
  return `${value.toFixed(1)} g`;
}

function formatFootprint(width: number, depth: number): string {
  return `${width.toFixed(1)} × ${depth.toFixed(1)} mm`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const ConfiguratorApp: React.FC = () => {
  const [params, setParams] = useState<ShelfParams>(() => coerceParams({}));
  const [selected, setSelected] = useState<Set<NodeKey>>(() =>
    createSelection(coerceParams({}), 'all')
  );
  const [status, setStatus] = useState<DownloadStatus>({ tone: 'idle', message: '' });
  const [resetToken, setResetToken] = useState(0);

  const summary = useMemo(() => summarizeSelection(selected, params), [params, selected]);

  const meshState = useMemo<{ plate: ShelfPlate; failed: boolean }>(() => {
    try {
      return { plate: buildShelfPlate(selected, params), failed: false };
    } catch (error) {
      // Never let a mesh problem break the render; the download stays disabled.
      console.error(error);
      return { plate: EMPTY_PLATE, failed: true };
    }
  }, [params, selected]);

  const errors = useMemo(() => validateParams(params), [params]);
  const cut = useMemo(() => rodCutLengths(params), [params]);

  const plate = meshState.plate;
  const stlBytes = binaryStlSize(plate.triangles.length);
  const oversizedPart = plate.parts.some(
    (part) => Math.max(part.width, part.depth) > PRINT_BED_MM
  );
  const downloadDisabled =
    errors.length > 0 ||
    summary.total === 0 ||
    meshState.failed ||
    oversizedPart ||
    plate.overlapNodes > 0;

  const commitParam = (key: keyof ShelfParams, value: number): void => {
    const next = coerceParams({ ...params, [key]: value });
    setParams(next);
    setStatus({ tone: 'idle', message: '' });
    if (key === 'bays' || key === 'levels') {
      const gridChanged = next.bays !== params.bays || next.levels !== params.levels;
      if (gridChanged) {
        setSelected((prev) => pruneSelection(prev, next));
      }
    }
  };

  const toggleSelected = (key: NodeKey): void => {
    setSelected((prev) => toggleNode(prev, key));
    setStatus({ tone: 'idle', message: '' });
  };

  const applyPreset = (mode: 'all' | 'perimeter' | 'none'): void => {
    setSelected(createSelection(params, mode));
    setStatus({ tone: 'idle', message: '' });
  };

  const reset = (): void => {
    const next = coerceParams(DEFAULT_PARAMS);
    setParams(next);
    setSelected(createSelection(next, 'all'));
    setStatus({ tone: 'idle', message: '' });
    setResetToken((token) => token + 1);
  };

  const handleDownload = (): void => {
    if (downloadDisabled) {
      return;
    }
    const fileName = shelfFileName(params);
    try {
      const buffer = toBinaryStl(plate.triangles);
      const blob = new Blob([buffer], { type: 'model/stl' });
      const url = URL.createObjectURL(blob);
      try {
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = fileName;
        anchor.rel = 'noopener';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setStatus({
        tone: 'success',
        message: `STL listo: ${fileName} · ${formatBytes(stlBytes)}. Revisa tu carpeta de descargas.`,
      });
    } catch (error) {
      console.error(error);
      setStatus({
        tone: 'error',
        message: 'No pudimos generar el STL. Ajusta las medidas e inténtalo de nuevo.',
      });
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 py-10 grid lg:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start">
      <ParamsPanel params={params} onCommit={commitParam} resetToken={resetToken} />

      <div className="min-w-0 space-y-6">
        <ConfiguratorGrid
          params={params}
          selected={selected}
          onToggle={toggleSelected}
          onPreset={applyPreset}
        />

        <section className="bg-surface border border-line rounded-xl p-5 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-ink">Resumen de impresión</h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                Las piezas se acomodan en una cama virtual de {PRINT_BED_MM} mm.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={reset}>
              Restablecer
            </Button>
          </div>

          <div className="mt-5 flex items-baseline justify-between gap-3">
            <span className="text-sm text-ink-muted">Conectores seleccionados</span>
            <span className="text-2xl font-semibold tabular-nums text-ink">{summary.total}</span>
          </div>

          <div className="mt-2 flex flex-wrap gap-2">
            {CONNECTOR_TYPES.map((type) => (
              <span
                key={type}
                title={CONNECTOR_LABELS[type]}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums ${TYPE_CHIP[type]}`}
              >
                <span aria-hidden="true">{type}</span>
                <span>{summary.byType[type]}</span>
                <span className="sr-only">{CONNECTOR_LABELS[type]}</span>
              </span>
            ))}
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg border border-line px-3 py-2">
              <dt className="text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                Filamento (100 % sólido)
              </dt>
              <dd className="mt-0.5 font-semibold tabular-nums text-ink">
                {formatGrams(plate.filamentGrams)}
              </dd>
            </div>
            <div className="rounded-lg border border-line px-3 py-2">
              <dt className="text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                Huella en cama ({PRINT_BED_MM} mm)
              </dt>
              <dd className="mt-0.5 font-semibold tabular-nums text-ink">
                {formatFootprint(plate.width, plate.depth)}
              </dd>
            </div>
            <div className="rounded-lg border border-line px-3 py-2">
              <dt className="text-[11px] uppercase tracking-[0.12em] text-ink-muted">Tamaño STL</dt>
              <dd className="mt-0.5 font-semibold tabular-nums text-ink">{formatBytes(stlBytes)}</dd>
            </div>
            <div className="rounded-lg border border-line px-3 py-2">
              <dt className="text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                Varillas a cortar
              </dt>
              <dd className="mt-0.5 font-semibold tabular-nums text-ink">
                {cut.horizontal.toFixed(1)} × {cut.vertical.toFixed(1)} mm
              </dd>
              <p className="text-2xs text-ink-muted">por módulo</p>
            </div>
          </dl>

          {summary.orphans > 0 && (
            <p className="mt-4 rounded-lg border border-warning/30 bg-warning/5 px-3 py-2 text-xs leading-relaxed text-warning">
              {summary.orphans === 1
                ? '1 nodo activo no tiene vecino activo y no genera pieza.'
                : `${summary.orphans} nodos activos no tienen vecino activo y no generan pieza.`}{' '}
              Conéctalos con otro nodo o desactívalos.
            </p>
          )}

          {plate.depth > PRINT_BED_MM && (
            <p className="mt-4 rounded-lg border border-warning/30 bg-warning/5 px-3 py-2 text-xs leading-relaxed text-warning">
              El conjunto ocupa {plate.depth.toFixed(0)} mm de fondo. El STL es una sola malla con
              las piezas separadas: en tu slicer usa «dividir en objetos» y acomoda por lotes en
              camas de {PRINT_BED_MM} × {PRINT_BED_MM} mm.
            </p>
          )}

          {oversizedPart && (
            <p className="mt-4 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs leading-relaxed text-danger">
              Al menos una pieza mide más de {PRINT_BED_MM} mm y no cabe en la cama. Reduce el largo
              del brazo o el refuerzo del nodo.
            </p>
          )}

          {plate.overlapNodes > 0 && (
            <p className="mt-4 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs leading-relaxed text-danger">
              {plate.overlapNodes === 1
                ? '1 nodo tiene brazos opuestos que se solapan dentro de la varilla.'
                : `${plate.overlapNodes} nodos tienen brazos opuestos que se solapan dentro de la varilla.`}{' '}
              Reduce el largo del brazo o aumenta el módulo.
            </p>
          )}

          {meshState.failed && (
            <p className="mt-4 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs leading-relaxed text-danger">
              No se pudo calcular la malla con estas medidas. Revisa los parámetros antes de
              descargar.
            </p>
          )}

          {errors.length > 0 && (
            <div className="mt-4 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2">
              <p className="text-xs font-medium text-danger">Revisa estas medidas antes de descargar:</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-danger">
                {errors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            </div>
          )}

          <p className="mt-4 text-xs leading-relaxed text-ink-muted">
            El STL incluye solo los conectores; las varillas y repisas se cortan aparte. Los brazos
            son pestañas planas para pegar: no hay sockets ni huecos para tornillos. El filamento se
            estima al 100 % sólido; con relleno usarás menos material.
          </p>

          <div className="mt-5 border-t border-line pt-4">
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={handleDownload}
              disabled={downloadDisabled}
            >
              Descargar STL
            </Button>
            <p
              role="status"
              aria-live="polite"
              className={`mt-2 min-h-[1.25rem] text-xs ${STATUS_TONE_CLASS[status.tone]}`}
            >
              {status.message}
            </p>
            <p className="mt-1 text-2xs text-ink-muted">
              {summary.total} conectores · {formatBytes(stlBytes)} · {plate.triangles.length} caras
            </p>
          </div>
        </section>
      </div>
    </section>
  );
};
