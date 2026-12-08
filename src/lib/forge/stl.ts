import type { Triangle } from './mesh';
import { triangleNormal } from './mesh';

/** Bytes required by a binary STL with `triangleCount` facets. */
export function binaryStlSize(triangleCount: number): number {
  return 84 + triangleCount * 50;
}

/**
 * Serialises triangles to the binary STL format (little endian, millimetres).
 * Slicers such as Cura, PrusaSlicer and Bambu Studio read this directly.
 */
export function toBinaryStl(
  triangles: readonly Triangle[],
  header = 'Fraktal 3D - configurador de estanterias'
): ArrayBuffer {
  const buffer = new ArrayBuffer(binaryStlSize(triangles.length));
  const view = new DataView(buffer);

  const ascii = header.slice(0, 80);
  for (let i = 0; i < ascii.length; i += 1) {
    view.setUint8(i, ascii.charCodeAt(i) & 0x7f);
  }
  view.setUint32(80, triangles.length, true);

  let offset = 84;
  const writeVector = (x: number, y: number, z: number): void => {
    view.setFloat32(offset, x, true);
    view.setFloat32(offset + 4, y, true);
    view.setFloat32(offset + 8, z, true);
    offset += 12;
  };

  for (const t of triangles) {
    const n = triangleNormal(t);
    writeVector(n.x, n.y, n.z);
    writeVector(t.a[0], t.a[1], t.a[2]);
    writeVector(t.b[0], t.b[1], t.b[2]);
    writeVector(t.c[0], t.c[1], t.c[2]);
    view.setUint16(offset, 0, true);
    offset += 2;
  }

  return buffer;
}
