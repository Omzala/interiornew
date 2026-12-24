import { NodeIO } from '@gltf-transform/core'; import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { reorder, quantize } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'; import fs from 'fs';
await MeshoptEncoder.ready; const [,, src, dst] = process.argv;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src);
// one shared quantisation volume keeps every part aligned
await doc.transform(reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 13, quantizeColor: 8, quantizationVolume: 'mesh', normalizeWeights: false }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write(dst, doc); const b = fs.statSync(dst).size; const { gzipSync, brotliCompressSync } = await import('zlib'); const raw = fs.readFileSync(dst); console.log('out', (b / 1024) | 0, 'KB', 'gzip', (gzipSync(raw).length / 1024) | 0, 'KB', 'br', (brotliCompressSync(raw).length / 1024) | 0, 'KB');
