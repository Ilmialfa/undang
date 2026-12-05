import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT_DIR = resolve(import.meta.dirname, '../..');

function readText(relPath: string): string {
  return readFileSync(resolve(ROOT_DIR, relPath), 'utf8');
}

test('Audit CSS Anti-AI-Slop: bebas backdrop-filter, box-shadow glow, darkmode generik, dan animasi mengambang', () => {
  const css = readText('src/web/styles.css');

  assert.equal(/backdrop-filter/i.test(css), false, 'Dilarang memakai backdrop-filter glassmorphism');
  assert.equal(/box-shadow\s*:/i.test(css), false, 'Dilarang memakai box-shadow pada gaya Lembaran Negara datar');
  assert.equal(/#0f172a|#111827|#09090b|#1e293b/i.test(css), false, 'Dilarang memakai darkmode generik AI');
  assert.equal(/@keyframes\s+(float|pulse|bounce)/i.test(css), false, 'Dilarang memakai animasi mengambang/berkedip palsu');
  assert.equal(/tabular-nums/.test(css), true, 'Wajib mengaktifkan font-variant-numeric: tabular-nums');
  assert.equal(/@media\s+print/.test(css), true, 'Wajib menyediakan gaya cetak A4 @media print');
});

test('Audit Copywriting & HTML Anti-AI-Slop: bebas kata klise AI dan emoji dekoratif', () => {
  const files = [
    'index.html',
    'README.md',
    'src/web/main.ts',
    'src/web/render-panels.ts',
    'src/web/render-sim.ts',
    'src/web/spec-tab.ts',
    'src/presets/p1.ts',
    'src/presets/p2.ts',
    'src/presets/p3.ts',
    'src/presets/p4.ts'
  ];

  const kataTerlarang = [
    /\brevolusioner\b/i,
    /\bsolusi terpadu\b/i,
    /\bdi era digital\b/i,
    /\bmulus tanpa hambatan\b/i,
    /\bmemberdayakan\b/i,
    /\btingkatkan produktivitas\b/i,
    /\bseamless\b/i,
    /\bsupercharge\b/i,
    /\bunleash\b/i,
    /\bnext-gen\b/i,
    /\bdelve\b/i,
    /\blorem ipsum\b/i,
    /\bjim\s+doe\b/i,
    /\bjohn\s+doe\b/i
  ];

  const emojiTerlarang = /[🚀✨🔥💡🛡️✅🎉⚡💎]/u;

  for (const rel of files) {
    const content = readText(rel);
    for (const pattern of kataTerlarang) {
      assert.equal(
        pattern.test(content),
        false,
        `Ditemukan kata klise terlarang ${pattern} di dalam ${rel}`
      );
    }
    assert.equal(
      emojiTerlarang.test(content),
      false,
      `Ditemukan emoji dekoratif AI slop di dalam ${rel}`
    );
  }
});

test('Audit CSS Lembaran Negara memastikan tidak ada sudut membulat (border-radius != 0) maupun gradasi', () => {
  const css = readText('src/web/styles.css');
  assert.equal(/linear-gradient|radial-gradient|conic-gradient/i.test(css), false, 'Dilarang memakai gradien warna-warni');
  const radii = [...css.matchAll(/border-radius\s*:\s*([^;]+);/gi)].map((m) => m[1]!.trim());
  for (const r of radii) {
    assert.equal(r, '0', `Ditemukan border-radius non-nol: ${r}`);
  }
});
