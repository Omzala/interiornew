// Usage: node compress.mjs house.glb house.min.glb
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { quantize, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const OVERLAP = 0.003; // metres

/**
 * Walls, ceilings and arches are separate surfaces that only touch. Rounding leaves hairline cracks between them, so
 * push every open edge outwards by a few millimetres and let neighbours overlap instead.
 */
function seal(primitive) {
  const position = primitive.getAttribute('POSITION'),
    index = primitive.getIndices();
  const p = position.getArray().slice(),
    n = position.getCount(),
    ids = index ? index.getArray() : Uint32Array.from({ length: n }, (_, i) => i);
  // the same corner is stored once per normal and UV; treat those copies as one point
  const seen = new Map(),
    point = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const key = [0, 1, 2].map((k) => Math.round(p[i * 3 + k] * 5000)).join();
    if (!seen.has(key)) seen.set(key, seen.size);
    point[i] = seen.get(key);
  }
  const edges = new Map();
  const id = (a, b) => (point[a] < point[b] ? `${point[a]},${point[b]}` : `${point[b]},${point[a]}`);
  for (let t = 0; t < ids.length; t += 3)
    for (let e = 0; e < 3; e++) {
      const k = id(ids[t + e], ids[t + ((e + 1) % 3)]);
      edges.set(k, (edges.get(k) ?? 0) + 1);
    }
  const push = new Float32Array(n * 3);
  const at = (i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
  let open = 0;
  for (let t = 0; t < ids.length; t += 3)
    for (let e = 0; e < 3; e++) {
      const a = ids[t + e],
        b = ids[t + ((e + 1) % 3)],
        c = ids[t + ((e + 2) % 3)];
      if (edges.get(id(a, b)) !== 1) continue;
      open += 1;
      const A = at(a),
        ab = at(b).map((v, k) => v - A[k]),
        ca = at(c).map((v, k) => A[k] - v);
      const s = ab.reduce((sum, v, k) => sum + v * ca[k], 0) / (ab.reduce((sum, v) => sum + v * v, 0) || 1);
      const out = ca.map((v, k) => v - ab[k] * s),
        len = Math.hypot(...out) || 1;
      for (const v of [a, b]) for (let k = 0; k < 3; k++) push[v * 3 + k] += out[k] / len;
    }
  for (let i = 0; i < n; i++) {
    const len = Math.hypot(push[i * 3], push[i * 3 + 1], push[i * 3 + 2]);
    // corners move diagonally; a straight run of short edges adds up, so cap the length
    if (len > 1e-3)
      for (let k = 0; k < 3; k++) p[i * 3 + k] += (push[i * 3 + k] / len) * Math.min(len, 1.415) * OVERLAP;
  }
  position.setArray(p);
  return open;
}

await MeshoptEncoder.ready;
const [, , source, target] = process.argv;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(source);
let open = 0;
for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) open += seal(prim);
await doc.transform(
  reorder({ encoder: MeshoptEncoder, target: 'size' }),
  quantize({
    quantizePosition: 16,
    quantizeNormal: 8,
    quantizeTexcoord: 13,
    quantizeColor: 8,
    quantizationVolume: 'scene', // one grid for the whole house, so touching parts round the same way
    normalizeWeights: false,
  }),
);
doc
  .createExtension(EXTMeshoptCompression)
  .setRequired(true)
  .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write(target, doc);
const file = fs.readFileSync(target);
console.log(`${open} open edges sealed, ${file.length >> 10} KB, ${gzipSync(file).length >> 10} KB gzipped`);
