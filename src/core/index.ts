import type { HasilKompilasi } from './ast.js';
import { sha256Hex } from './hash.js';
import { parseUndang } from './parser.js';
import { verifikasiKontrak } from './verifier.js';

export * from './ast.js';
export * from './hash.js';
export * from './rational.js';
export * from './terbilang.js';
export * from './lexer.js';
export * from './parser.js';
export * from './verifier.js';
export * from './simulator.js';
export * from './formatter.js';
export * from './codegen/legal-doc.js';
export * from './codegen/ics.js';
export * from './codegen/svg-graph.js';

export function kompilasiDanPeriksa(sumber: string): HasilKompilasi {
  const mulai = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const parsed = parseUndang(sumber);
  const laporan = verifikasiKontrak(parsed.kontrak, parsed.diagnostik);
  const sha256 = sha256Hex(sumber);
  const selesai = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    sumber,
    sha256,
    kontrak: parsed.kontrak,
    laporan,
    waktuKompilasiMs: Math.max(0.01, Number((selesai - mulai).toFixed(2)))
  };
}
