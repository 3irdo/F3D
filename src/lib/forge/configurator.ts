import type { Rect, Triangle } from './mesh';
import { boundsOf, extrudeUnion, translateTriangles } from './mesh';

/** Grid model and printable connector geometry for the shelf configurator. */

export type Arm = 'N' | 'E' | 'S' | 'W';
export type ConnectorType = 'X' | 'T' | 'L' | 'I';
export type NodeKey = string;

export interface ShelfParams {
  /** Bays (cells) horizontally. Nodes per row = bays + 1. */
  bays: number;
  /** Bays (cells) vertically. Nodes per column = levels + 1. */
  levels: number;
  /** Bay width in mm. */
  cellWidth: number;
  /** Bay height in mm. */
  cellHeight: number;
  /** Square rod side in mm. */
  rodSize: number;
  /** Assembly clearance per side in mm. */
  clearance: number;
  /** Arm length measured from the node core edge, in mm. */
  armLength: number;
  /** Printed thickness (Z) in mm. */
  thickness: number;
  /** Extra material around the rod size for the node core, in mm. */
  nodeMargin: number;
}

export interface ParamSpec {
  key: keyof ShelfParams;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  group: 'grid' | 'print';
  integer?: boolean;
  help: string;
}

export const DEFAULT_PARAMS: ShelfParams = {
  bays: 2,
  levels: 2,
  cellWidth: 200,
  cellHeight: 200,
  rodSize: 20,
  clearance: 0.4,
  armLength: 26,
  thickness: 6,
  nodeMargin: 5,
};

export const PARAM_SPECS: readonly ParamSpec[] = [
  {
    key: 'bays',
    label: 'Módulos horizontales',
    unit: '',
    min: 1,
    max: 6,
    step: 1,
    group: 'grid',
    integer: true,
    help: 'Número de columnas de la estantería.',
  },
  {
    key: 'levels',
    label: 'Módulos verticales',
    unit: '',
    min: 1,
    max: 6,
    step: 1,
    group: 'grid',
    integer: true,
    help: 'Número de filas de la estantería.',
  },
  {
    key: 'cellWidth',
    label: 'Ancho por módulo',
    unit: 'mm',
    min: 60,
    max: 500,
    step: 5,
    group: 'grid',
    help: 'Distancia entre nodos en horizontal.',
  },
  {
    key: 'cellHeight',
    label: 'Alto por módulo',
    unit: 'mm',
    min: 60,
    max: 500,
    step: 5,
    group: 'grid',
    help: 'Distancia entre nodos en vertical.',
  },
  {
    key: 'rodSize',
    label: 'Lado de la varilla',
    unit: 'mm',
    min: 8,
    max: 50,
    step: 1,
    group: 'print',
    help: 'Sección cuadrada de la varilla que usarás en el ensamble.',
  },
  {
    key: 'clearance',
    label: 'Holgura de ensamble',
    unit: 'mm',
    min: 0,
    max: 2,
    step: 0.1,
    group: 'print',
    help: 'Se resta por cada lado al ancho del brazo para que no sobresalga de la varilla.',
  },
  {
    key: 'armLength',
    label: 'Largo del brazo',
    unit: 'mm',
    min: 8,
    max: 80,
    step: 1,
    group: 'print',
    help: 'Cuánto avanza cada brazo desde el nodo.',
  },
  {
    key: 'thickness',
    label: 'Grosor de impresión',
    unit: 'mm',
    min: 2,
    max: 20,
    step: 0.5,
    group: 'print',
    help: 'Altura (eje Z) de la pieza; define capas y rigidez.',
  },
  {
    key: 'nodeMargin',
    label: 'Refuerzo del nodo',
    unit: 'mm',
    min: 0,
    max: 20,
    step: 0.5,
    group: 'print',
    help: 'Material extra alrededor del centro para rigidizar la unión.',
  },
];

export const CONNECTOR_LABELS: Record<ConnectorType, string> = {
  X: 'Cruz (4 brazos)',
  T: 'T (3 brazos)',
  L: 'Esquina (2 brazos)',
  I: 'Recto (1-2 brazos)',
};

const MIN_ARM_WIDTH = 3;
/** Width of the virtual print bed; parts wrap at this X size. */
export const PRINT_BED_MM = 220;

export function keyOf(col: number, row: number): NodeKey {
  return `${col}:${row}`;
}

export function parseKey(key: NodeKey): { col: number; row: number } {
  const [col, row] = key.split(':').map(Number);
  return { col: Number.isFinite(col) ? col : 0, row: Number.isFinite(row) ? row : 0 };
}

export function nodeColumns(params: Pick<ShelfParams, 'bays'>): number {
  return Math.round(params.bays) + 1;
}

export function nodeRows(params: Pick<ShelfParams, 'levels'>): number {
  return Math.round(params.levels) + 1;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

/** Clamps every numeric parameter into its supported range. */
export function coerceParams(input: Partial<ShelfParams>): ShelfParams {
  const merged = { ...DEFAULT_PARAMS, ...input };
  const out = { ...DEFAULT_PARAMS };
  for (const spec of PARAM_SPECS) {
    const value = Number(merged[spec.key]);
    const clamped = clamp(value, spec.min, spec.max);
    out[spec.key] = spec.integer ? Math.round(clamped) : Math.round(clamped * 10) / 10;
  }
  return out;
}

export function validateParams(params: ShelfParams): string[] {
  const errors: string[] = [];
  const armWidth = armWidthMm(params);
  if (armWidth < MIN_ARM_WIDTH) {
    errors.push(
      `La holgura (${params.clearance} mm) es demasiado grande para una varilla de ${params.rodSize} mm: el brazo quedaría en ${armWidth.toFixed(1)} mm.`
    );
  }
  if (params.armLength > Math.max(params.cellWidth, params.cellHeight)) {
    errors.push('El largo del brazo no debería superar el tamaño del módulo.');
  }
  const cut = rodCutLengths(params);
  const minCut = Math.min(cut.horizontal, cut.vertical);
  if (cut.horizontal <= 0 || cut.vertical <= 0) {
    errors.push(
      'El módulo es más pequeño que el nodo: aumenta el ancho/alto del módulo o reduce el refuerzo del nodo.'
    );
  } else if (params.armLength > minCut) {
    errors.push(
      `El brazo (${params.armLength} mm) es más largo que la varilla que queda entre dos nodos (${minCut} mm).`
    );
  }
  return errors;
}

export function armWidthMm(params: Pick<ShelfParams, 'rodSize' | 'clearance'>): number {
  return params.rodSize - params.clearance * 2;
}

/** Square core of the node, shared by every arm. */
export function coreSizeMm(params: Pick<ShelfParams, 'rodSize' | 'nodeMargin'>): number {
  return params.rodSize + params.nodeMargin * 2;
}

/**
 * Length to cut each rod: distance between node centres minus the core that
 * occupies each end.
 */
export function rodCutLengths(
  params: Pick<ShelfParams, 'cellWidth' | 'cellHeight' | 'rodSize' | 'nodeMargin'>
): { horizontal: number; vertical: number } {
  const core = coreSizeMm(params);
  return {
    horizontal: Math.round((params.cellWidth - core) * 10) / 10,
    vertical: Math.round((params.cellHeight - core) * 10) / 10,
  };
}

export function createSelection(
  params: Pick<ShelfParams, 'bays' | 'levels'>,
  mode: 'all' | 'perimeter' | 'none' = 'all'
): Set<NodeKey> {
  const cols = nodeColumns(params);
  const rows = nodeRows(params);
  const selected = new Set<NodeKey>();
  if (mode === 'none') {
    return selected;
  }
  for (let col = 0; col < cols; col += 1) {
    for (let row = 0; row < rows; row += 1) {
      const onEdge = col === 0 || col === cols - 1 || row === 0 || row === rows - 1;
      if (mode === 'all' || onEdge) {
        selected.add(keyOf(col, row));
      }
    }
  }
  return selected;
}

export function toggleNode(selected: ReadonlySet<NodeKey>, key: NodeKey): Set<NodeKey> {
  const next = new Set(selected);
  if (next.has(key)) {
    next.delete(key);
  } else {
    next.add(key);
  }
  return next;
}

/** Drops nodes that fall outside the current grid after resizing. */
export function pruneSelection(
  selected: ReadonlySet<NodeKey>,
  params: Pick<ShelfParams, 'bays' | 'levels'>
): Set<NodeKey> {
  const cols = nodeColumns(params);
  const rows = nodeRows(params);
  const next = new Set<NodeKey>();
  for (const key of selected) {
    const { col, row } = parseKey(key);
    if (col >= 0 && col < cols && row >= 0 && row < rows) {
      next.add(keyOf(col, row));
    }
  }
  return next;
}

export function armsForNode(
  key: NodeKey,
  selected: ReadonlySet<NodeKey>,
  params: Pick<ShelfParams, 'bays' | 'levels'>
): Arm[] {
  const { col, row } = parseKey(key);
  const cols = nodeColumns(params);
  const rows = nodeRows(params);
  const arms: Arm[] = [];
  if (row > 0 && selected.has(keyOf(col, row - 1))) arms.push('N');
  if (col < cols - 1 && selected.has(keyOf(col + 1, row))) arms.push('E');
  if (row < rows - 1 && selected.has(keyOf(col, row + 1))) arms.push('S');
  if (col > 0 && selected.has(keyOf(col - 1, row))) arms.push('W');
  return arms;
}

export function connectorType(arms: readonly Arm[]): ConnectorType {
  if (arms.length >= 4) return 'X';
  if (arms.length === 3) return 'T';
  if (arms.length === 2) {
    const straight =
      (arms.includes('N') && arms.includes('S')) || (arms.includes('E') && arms.includes('W'));
    return straight ? 'I' : 'L';
  }
  return 'I';
}

export interface SelectionSummary {
  /** Selected nodes that can actually connect to a neighbour. */
  total: number;
  byType: Record<ConnectorType, number>;
  /** Selected nodes with no selected neighbour; they produce no part. */
  orphans: number;
}

export function summarizeSelection(
  selected: ReadonlySet<NodeKey>,
  params: Pick<ShelfParams, 'bays' | 'levels'>
): SelectionSummary {
  const byType: Record<ConnectorType, number> = { X: 0, T: 0, L: 0, I: 0 };
  let total = 0;
  let orphans = 0;
  for (const key of selected) {
    const arms = armsForNode(key, selected, params);
    if (arms.length === 0) {
      orphans += 1;
      continue;
    }
    total += 1;
    byType[connectorType(arms)] += 1;
  }
  return { total, byType, orphans };
}

export interface ConnectorMesh {
  triangles: Triangle[];
  volumeMm3: number;
  width: number;
  depth: number;
}

/** Builds one node connector centred at the origin, lying on z = 0. */
export function buildConnectorMesh(arms: readonly Arm[], params: ShelfParams): ConnectorMesh {
  const core = coreSizeMm(params);
  const half = core / 2;
  const armWidth = Math.max(MIN_ARM_WIDTH, armWidthMm(params));
  const reach = params.armLength;
  const halfArm = armWidth / 2;

  const rects: Rect[] = [{ x0: -half, y0: -half, x1: half, y1: half }];
  if (arms.includes('E')) rects.push({ x0: half, y0: -halfArm, x1: half + reach, y1: halfArm });
  if (arms.includes('W')) rects.push({ x0: -half - reach, y0: -halfArm, x1: -half, y1: halfArm });
  if (arms.includes('N')) rects.push({ x0: -halfArm, y0: half, x1: halfArm, y1: half + reach });
  if (arms.includes('S')) rects.push({ x0: -halfArm, y0: -half - reach, x1: halfArm, y1: -half });

  const { triangles, volume } = extrudeUnion(rects, 0, params.thickness);
  const bounds = boundsOf(triangles);
  return {
    triangles,
    volumeMm3: volume,
    width: bounds ? bounds.maxX - bounds.minX : 0,
    depth: bounds ? bounds.maxY - bounds.minY : 0,
  };
}

export interface PlatePart {
  key: NodeKey;
  arms: Arm[];
  type: ConnectorType;
  width: number;
  depth: number;
  x: number;
  y: number;
}

export interface ShelfPlate {
  triangles: Triangle[];
  parts: PlatePart[];
  volumeMm3: number;
  filamentGrams: number;
  width: number;
  depth: number;
  /** Nodes whose opposing arms would collide inside the same rod. */
  overlapNodes: number;
}

const BED_WIDTH_MM = PRINT_BED_MM;
const PART_GAP_MM = 5;
const FILAMENT_DENSITY_G_CM3 = 1.24;

/**
 * Lays every connector flat on a virtual print bed, wrapping rows at 220 mm,
 * so the downloaded STL can go straight into a slicer.
 */
export function buildShelfPlate(
  selected: ReadonlySet<NodeKey>,
  params: ShelfParams
): ShelfPlate {
  const meshParts: { key: NodeKey; arms: Arm[]; type: ConnectorType; mesh: ConnectorMesh }[] = [];
  const cols = nodeColumns(params);
  const rows = nodeRows(params);
  const cut = rodCutLengths(params);
  let overlapNodes = 0;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const key = keyOf(col, row);
      if (!selected.has(key)) continue;
      const arms = armsForNode(key, selected, params);
      if (arms.length === 0) continue;
      const overlapsVertically =
        arms.includes('N') && arms.includes('S') && params.armLength * 2 > cut.vertical;
      const overlapsHorizontally =
        arms.includes('E') && arms.includes('W') && params.armLength * 2 > cut.horizontal;
      if (overlapsVertically || overlapsHorizontally) {
        overlapNodes += 1;
      }
      meshParts.push({ key, arms, type: connectorType(arms), mesh: buildConnectorMesh(arms, params) });
    }
  }

  const triangles: Triangle[] = [];
  const parts: PlatePart[] = [];
  let cursorX = 0;
  let cursorY = 0;
  let rowDepth = 0;
  let volume = 0;
  let plateWidth = 0;

  for (const part of meshParts) {
    const bounds = boundsOf(part.mesh.triangles);
    const width = part.mesh.width;
    const depth = part.mesh.depth;
    if (cursorX > 0 && cursorX + width > BED_WIDTH_MM) {
      cursorX = 0;
      cursorY += rowDepth + PART_GAP_MM;
      rowDepth = 0;
    }
    const dx = cursorX - (bounds?.minX ?? 0);
    const dy = cursorY - (bounds?.minY ?? 0);
    triangles.push(...translateTriangles(part.mesh.triangles, dx, dy, 0));
    parts.push({ key: part.key, arms: part.arms, type: part.type, width, depth, x: cursorX, y: cursorY });
    volume += part.mesh.volumeMm3;
    plateWidth = Math.max(plateWidth, cursorX + width);
    cursorX += width + PART_GAP_MM;
    rowDepth = Math.max(rowDepth, depth);
  }

  return {
    triangles,
    parts,
    volumeMm3: volume,
    filamentGrams: Math.round((volume / 1000) * FILAMENT_DENSITY_G_CM3 * 10) / 10,
    width: Math.round(plateWidth * 10) / 10,
    depth: Math.round((cursorY + rowDepth) * 10) / 10,
    overlapNodes,
  };
}

export function shelfFileName(params: Pick<ShelfParams, 'bays' | 'levels'>): string {
  return `fraktal3d-conectores-${params.bays}x${params.levels}.stl`;
}
