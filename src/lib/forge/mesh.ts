/**
 * Minimal triangle-mesh utilities for the shelf configurator.
 * Coordinates are millimetres. Z is the print axis (0 = build plate).
 * No dependencies: this module runs in the browser bundle.
 */

export type Vec3 = readonly [number, number, number];

export interface Triangle {
  readonly a: Vec3;
  readonly b: Vec3;
  readonly c: Vec3;
}

export interface Rect {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

export interface Bounds {
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
}

const EPS = 1e-9;

/** Appends a planar quad as two consistently wound triangles. */
export function addQuad(out: Triangle[], p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3): void {
  out.push({ a: p0, b: p1, c: p2 }, { a: p0, b: p2, c: p3 });
}

export function uniqueSorted(values: readonly number[]): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  const out: number[] = [];
  for (const value of sorted) {
    if (out.length === 0 || Math.abs(value - out[out.length - 1]) > EPS) {
      out.push(value);
    }
  }
  return out;
}

/**
 * Builds a closed solid by extruding the union of axis-aligned rectangles
 * from z0 to z1. The union is decomposed into grid cells, so every internal
 * face is omitted and the result is a single watertight shell.
 */
export function extrudeUnion(
  rects: readonly Rect[],
  z0: number,
  z1: number
): { triangles: Triangle[]; volume: number } {
  const triangles: Triangle[] = [];
  if (rects.length === 0 || z1 <= z0) {
    return { triangles, volume: 0 };
  }

  const xs = uniqueSorted(rects.flatMap((r) => [r.x0, r.x1]));
  const ys = uniqueSorted(rects.flatMap((r) => [r.y0, r.y1]));

  const cellCount = Math.max(0, xs.length - 1);
  const rowCount = Math.max(0, ys.length - 1);
  const covered: boolean[][] = Array.from({ length: cellCount }, () => new Array<boolean>(rowCount).fill(false));

  // A cell is either fully inside a rectangle or fully outside, because the
  // grid includes every rectangle boundary on both axes.
  for (let i = 0; i < cellCount; i += 1) {
    for (let j = 0; j < rowCount; j += 1) {
      const cx = (xs[i] + xs[i + 1]) / 2;
      const cy = (ys[j] + ys[j + 1]) / 2;
      covered[i][j] = rects.some(
        (r) => cx >= r.x0 - EPS && cx <= r.x1 + EPS && cy >= r.y0 - EPS && cy <= r.y1 + EPS
      );
    }
  }

  const isEmpty = (i: number, j: number): boolean => {
    if (i < 0 || j < 0 || i >= cellCount || j >= rowCount) return true;
    return !covered[i][j];
  };

  let volume = 0;
  const height = z1 - z0;

  for (let i = 0; i < cellCount; i += 1) {
    for (let j = 0; j < rowCount; j += 1) {
      if (!covered[i][j]) continue;
      const x0 = xs[i];
      const x1 = xs[i + 1];
      const y0 = ys[j];
      const y1 = ys[j + 1];
      if (x1 - x0 <= EPS || y1 - y0 <= EPS) {
        continue;
      }

      volume += (x1 - x0) * (y1 - y0) * height;

      // Top cap (+Z).
      addQuad(triangles, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
      // Bottom cap (-Z).
      addQuad(triangles, [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]);

      // Side walls only where the neighbouring cell is empty.
      if (isEmpty(i + 1, j)) {
        addQuad(triangles, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]);
      }
      if (isEmpty(i - 1, j)) {
        addQuad(triangles, [x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]);
      }
      if (isEmpty(i, j + 1)) {
        addQuad(triangles, [x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]);
      }
      if (isEmpty(i, j - 1)) {
        addQuad(triangles, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
      }
    }
  }

  return { triangles, volume };
}

export function translateTriangles(
  triangles: readonly Triangle[],
  dx: number,
  dy: number,
  dz: number
): Triangle[] {
  if (dx === 0 && dy === 0 && dz === 0) {
    return [...triangles];
  }
  const move = (v: Vec3): Vec3 => [v[0] + dx, v[1] + dy, v[2] + dz];
  return triangles.map((t) => ({ a: move(t.a), b: move(t.b), c: move(t.c) }));
}

export function boundsOf(triangles: readonly Triangle[]): Bounds | null {
  if (triangles.length === 0) {
    return null;
  }
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  for (const t of triangles) {
    for (const v of [t.a, t.b, t.c]) {
      minX = Math.min(minX, v[0]);
      minY = Math.min(minY, v[1]);
      minZ = Math.min(minZ, v[2]);
      maxX = Math.max(maxX, v[0]);
      maxY = Math.max(maxY, v[1]);
      maxZ = Math.max(maxZ, v[2]);
    }
  }
  return { minX, minY, minZ, maxX, maxY, maxZ };
}

export interface Normal {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Unit normal of a triangle; zero vector for degenerate triangles. */
export function triangleNormal(t: Triangle): Normal {
  const ux = t.b[0] - t.a[0];
  const uy = t.b[1] - t.a[1];
  const uz = t.b[2] - t.a[2];
  const vx = t.c[0] - t.a[0];
  const vy = t.c[1] - t.a[1];
  const vz = t.c[2] - t.a[2];
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const length = Math.hypot(nx, ny, nz);
  if (length < EPS) {
    return { x: 0, y: 0, z: 0 };
  }
  return { x: nx / length, y: ny / length, z: nz / length };
}
