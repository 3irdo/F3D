import React, { useMemo } from 'react';
import type { ConnectorType, NodeKey, ShelfParams } from '../../lib/forge/configurator';
import {
  CONNECTOR_LABELS,
  armsForNode,
  connectorType,
  keyOf,
  nodeColumns,
  nodeRows,
} from '../../lib/forge/configurator';
import { Button } from '../ui/Button';

interface ConfiguratorGridProps {
  params: ShelfParams;
  selected: ReadonlySet<NodeKey>;
  onToggle: (key: NodeKey) => void;
  onPreset: (mode: 'all' | 'perimeter' | 'none') => void;
}

interface GridNode {
  key: NodeKey;
  col: number;
  row: number;
  x: number;
  y: number;
  selected: boolean;
  orphan: boolean;
  type: ConnectorType | null;
}

const PADDING = 0.7;
const AXIS_OFFSET = 0.4;
const NODE_RADIUS = 0.22;
const HIT_RADIUS = 0.3;
const AXIS_FONT = 0.115;

const CONNECTOR_TYPES: readonly ConnectorType[] = ['X', 'T', 'L', 'I'];

const TYPE_FILL: Record<ConnectorType, string> = {
  X: 'fill-brand',
  T: 'fill-action',
  L: 'fill-success',
  I: 'fill-ink-muted',
};

const TYPE_LEGEND_DOT: Record<ConnectorType, string> = {
  X: 'bg-brand',
  T: 'bg-action',
  L: 'bg-success',
  I: 'bg-ink-muted',
};

export const ConfiguratorGrid: React.FC<ConfiguratorGridProps> = ({
  params,
  selected,
  onToggle,
  onPreset,
}) => {
  const cols = nodeColumns(params);
  const rows = nodeRows(params);
  const viewWidth = cols - 1 + PADDING * 2;
  const viewHeight = rows - 1 + PADDING * 2;

  const nodes = useMemo<GridNode[]>(() => {
    const list: GridNode[] = [];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const key = keyOf(col, row);
        const isSelected = selected.has(key);
        const arms = isSelected ? armsForNode(key, selected, params) : [];
        const orphan = isSelected && arms.length === 0;
        list.push({
          key,
          col,
          row,
          x: col,
          y: rows - 1 - row,
          selected: isSelected,
          orphan,
          type: isSelected && !orphan ? connectorType(arms) : null,
        });
      }
    }
    return list;
  }, [cols, params, rows, selected]);

  const connections = useMemo(() => {
    const list: { key: string; x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        if (!selected.has(keyOf(col, row))) {
          continue;
        }
        const y = rows - 1 - row;
        if (col < cols - 1 && selected.has(keyOf(col + 1, row))) {
          list.push({ key: `h-${col}-${row}`, x1: col, y1: y, x2: col + 1, y2: y });
        }
        if (row < rows - 1 && selected.has(keyOf(col, row + 1))) {
          list.push({ key: `v-${col}-${row}`, x1: col, y1: y, x2: col, y2: y - 1 });
        }
      }
    }
    return list;
  }, [cols, rows, selected]);

  return (
    <section className="bg-surface border border-line rounded-xl p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">Patrón de conectores</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            Toca los nodos para activar o desactivar un conector.
          </p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Presets de selección">
          <Button variant="secondary" size="sm" onClick={() => onPreset('all')}>
            Completo
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onPreset('perimeter')}>
            Marco
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onPreset('none')}>
            Limpiar
          </Button>
        </div>
      </div>

      <svg
        viewBox={`${-PADDING} ${-PADDING} ${viewWidth} ${viewHeight}`}
        className="mt-4 w-full h-auto max-w-[560px] mx-auto select-none"
        role="group"
        aria-label="Grid de conectores: selecciona los nodos que forman tu estantería"
      >
        <text
          x={(cols - 1) / 2}
          y={-AXIS_OFFSET}
          textAnchor="middle"
          fontSize={AXIS_FONT}
          fontWeight={500}
          className="fill-ink-muted"
        >
          {params.cellWidth} mm
        </text>
        <text
          x={-AXIS_OFFSET}
          y={(rows - 1) / 2}
          textAnchor="middle"
          fontSize={AXIS_FONT}
          fontWeight={500}
          className="fill-ink-muted"
          transform={`rotate(-90 ${-AXIS_OFFSET} ${(rows - 1) / 2})`}
        >
          {params.cellHeight} mm
        </text>

        {/* Faint grid between every adjacent pair of nodes. */}
        {Array.from({ length: rows }, (_, row) => {
          const y = rows - 1 - row;
          return (
            <g key={`row-${row}`}>
              {Array.from({ length: Math.max(0, cols - 1) }, (_, col) => (
                <line
                  key={`row-${row}-${col}`}
                  x1={col}
                  y1={y}
                  x2={col + 1}
                  y2={y}
                  strokeWidth={0.02}
                  className="stroke-line"
                />
              ))}
            </g>
          );
        })}
        {Array.from({ length: cols }, (_, col) => (
          <g key={`col-${col}`}>
            {Array.from({ length: Math.max(0, rows - 1) }, (_, row) => {
              const y = rows - 1 - row;
              return (
                <line
                  key={`col-${col}-${row}`}
                  x1={col}
                  y1={y}
                  x2={col}
                  y2={y - 1}
                  strokeWidth={0.02}
                  className="stroke-line"
                />
              );
            })}
          </g>
        ))}

        {/* Thick links for active connections (both endpoints selected). */}
        {connections.map((link) => (
          <line
            key={link.key}
            x1={link.x1}
            y1={link.y1}
            x2={link.x2}
            y2={link.y2}
            strokeWidth={0.08}
            strokeLinecap="round"
            className="stroke-brand"
          />
        ))}

        {nodes.map((node) => {
          const state = node.selected ? 'activo' : 'inactivo';
          const label = `Nodo columna ${node.col + 1}, fila ${node.row + 1}, ${state}`;
          return (
            <g
              key={node.key}
              role="button"
              tabIndex={0}
              aria-pressed={node.selected}
              aria-label={label}
              className="group cursor-pointer outline-none"
              onClick={() => onToggle(node.key)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onToggle(node.key);
                }
              }}
            >
              <circle
                cx={node.x}
                cy={node.y}
                r={NODE_RADIUS + 0.04}
                strokeWidth={0.035}
                className="fill-none stroke-brand opacity-0 group-focus-visible:opacity-100"
              />
              <circle
                cx={node.x}
                cy={node.y}
                r={NODE_RADIUS}
                strokeWidth={node.selected ? 0 : 0.035}
                className={
                  node.selected
                    ? node.orphan
                      ? 'fill-warning'
                      : TYPE_FILL[node.type ?? 'I']
                    : 'fill-surface stroke-line-strong'
                }
              />
              {node.selected && (
                <text
                  x={node.x}
                  y={node.y + 0.105}
                  textAnchor="middle"
                  fontSize={0.26}
                  fontWeight={700}
                  className="pointer-events-none fill-white select-none"
                >
                  {node.orphan ? '!' : node.type ?? 'I'}
                </text>
              )}
              {/* Larger transparent target keeps the touch area at ~0.3 units. */}
              <circle cx={node.x} cy={node.y} r={HIT_RADIUS} className="fill-transparent" />
            </g>
          );
        })}
      </svg>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-3">
        {CONNECTOR_TYPES.map((type) => (
          <span key={type} className="inline-flex items-center gap-2 text-xs text-ink-muted">
            <span
              aria-hidden="true"
              className={`h-3 w-3 shrink-0 rounded-sm ${TYPE_LEGEND_DOT[type]}`}
            />
            {CONNECTOR_LABELS[type]}
          </span>
        ))}
        <span className="inline-flex items-center gap-2 text-xs text-ink-muted">
          <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-sm bg-warning" />
          Nodo suelto
        </span>
      </div>
    </section>
  );
};
