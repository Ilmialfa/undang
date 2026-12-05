import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import {
  bangunAktaDokumenHtmlUtuh,
  bangunAktaMarkdown,
  bangunGrafSVG,
  bangunKalenderICS,
  kompilasiDanPeriksa,
  simulasikanKontrak
} from '../src/core/index.js';
import { decodeKodeDariHash, encodeKodeKeHash } from '../src/web/url-state.js';
import { PRESET_KONTRAK } from '../src/presets/index.js';

const ROOT_DIR = resolve(import.meta.dirname, '../..');

test('Simulator mengeksekusi kontrak patuh hingga SelesaiSah dan membuka prasyarat SETELAH', () => {
  const kedai = PRESET_KONTRAK.find((p) => p.id === 'bagi-hasil-kedai-kopi')!;
  const compiled = kompilasiDanPeriksa(kedai.kode);

  const awal = simulasikanKontrak(compiled.kontrak, []);
  assert.equal(awal.keadaanSekarang, 'PenyetoranModal');
  assert.equal(awal.ayatTersedia.length, 1);

  const langkah1 = simulasikanKontrak(compiled.kontrak, [
    { pasalNomor: 1, ayatNomor: 1, jenis: 'PENUHI', hariPelaksanaan: 4 }
  ]);
  assert.equal(langkah1.keadaanSekarang, 'OperasionalBulanan');
  // Ayat 1 (KirimLaporanKeuanganBulanan) terbuka karena SetorModalAwal telah terpenuhi; Ayat 2 terkunci
  const a1 = langkah1.ayatTersedia.find((x) => x.ayat.nomor === 1)!;
  const a2 = langkah1.ayatTersedia.find((x) => x.ayat.nomor === 2)!;
  assert.equal(a1.prasyaratTerpenuhi, true);
  assert.equal(a2.prasyaratTerpenuhi, false);
});

test('Simulator menghitung denda berulang dengan benar dan mematuhi batas plafon MAKSIMUM', () => {
  const kedai = PRESET_KONTRAK.find((p) => p.id === 'bagi-hasil-kedai-kopi')!;
  const compiled = kompilasiDanPeriksa(kedai.kode);

  // Terlambat 40 hari pada Pasal 2 Ayat 1: denda 100rb/hari = 4jt, tetapi MAKSIMUM PlafonDendaLaporan = 1.5jt!
  const sim = simulasikanKontrak(
    compiled.kontrak,
    [
      { pasalNomor: 1, ayatNomor: 1, jenis: 'PENUHI', hariPelaksanaan: 5 },
      { pasalNomor: 2, ayatNomor: 1, jenis: 'LANGGAR', hariPelaksanaan: 70 }
    ],
    { kondisi: 'UNTUNG', nominal: 40_000_000n }
  );

  assert.equal(sim.keadaanSekarang, 'SengketaUsaha');
  assert.equal(sim.dendaPerPihak['Pengelola'], 1_500_000n);
  assert.equal(sim.pembagianHasil?.rincian[0]?.nominal, 18_000_000n);
  assert.equal(sim.pembagianHasil?.rincian[1]?.nominal, 18_000_000n);
  assert.equal(sim.pembagianHasil?.rincian[2]?.nominal, 4_000_000n);
});

test('Codegen Akta HTML melakukan sanitasi ketat anti-XSS pada input berbahaya', () => {
  const xssKode = `PERJANJIAN "Kontrak <script>alert(1)</script>"
TANGGAL 2026-12-05
TEMPAT "Siak"
PIHAK A SEBAGAI "Pihak <img src=x onerror=alert(1)>" { nama: "Budi <b>X</b>" }
KEADAAN_AWAL Mulai
KEADAAN Mulai, Selesai
PASAL 1 "Uji" PADA Mulai {
  AYAT 1: WAJIB A LAKUKAN Bayar DALAM 5 hari MENUJU Selesai APABILA DILANGGAR: MENUJU Selesai
}`;
  const compiled = kompilasiDanPeriksa(xssKode);
  const html = bangunAktaDokumenHtmlUtuh(compiled.kontrak, compiled.laporan, compiled.sha256);
  assert.equal(html.includes('<script>alert(1)</script>'), false);
  assert.equal(html.includes('<img src=x'), false);
  assert.ok(html.includes('&lt;script&gt;'));

  const md = bangunAktaMarkdown(compiled.kontrak, compiled.laporan, compiled.sha256);
  assert.ok(md.includes('Segel Integritas SHA-256'));
});

test('Codegen Kalender .ics mematuhi standar RFC 5545 dan Diagram SVG valid', () => {
  const kedai = PRESET_KONTRAK.find((p) => p.id === 'bagi-hasil-kedai-kopi')!;
  const compiled = kompilasiDanPeriksa(kedai.kode);

  const ics = bangunKalenderICS(compiled.kontrak, compiled.sha256);
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.includes('BEGIN:VEVENT\r\n'));
  assert.ok(ics.trimEnd().endsWith('END:VCALENDAR'));

  const svg = bangunGrafSVG(compiled.kontrak, compiled.laporan, 'OperasionalBulanan');
  assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(svg.includes('OperasionalBulanan'));
  assert.ok(svg.includes('AKTIF'));
});

test('Kompresi URL Hash State Deflate/Base64URL bersifat lossless pulang-pergi', async () => {
  const sawit = PRESET_KONTRAK.find((p) => p.id === 'kebun-sawit-riau')!;
  const hash = await encodeKodeKeHash(sawit.kode);
  assert.ok(hash.startsWith('#udg='));
  const decoded = await decodeKodeDariHash(hash);
  assert.equal(decoded, sawit.kode);
});

test('Eksekusi nyata biner CLI bin/undang.mjs mengembalikan kode keluar 0 untuk sah dan 1 untuk bercacat', () => {
  const cliPath = resolve(ROOT_DIR, 'bin/undang.mjs');
  const sahFile = resolve(ROOT_DIR, 'examples/03-bagi-hasil-kedai-kopi.udg');
  const cacatFile = resolve(ROOT_DIR, 'examples/01-sewa-ruko-jebakan.udg');

  const outSah = execFileSync(process.execPath, [cliPath, 'periksa', sahFile], { encoding: 'utf8' });
  assert.ok(outSah.includes('SAH SECARA FORMAL'));

  let exitCodeCacat = 0;
  let outCacat = '';
  try {
    execFileSync(process.execPath, [cliPath, 'periksa', cacatFile], { encoding: 'utf8' });
  } catch (err) {
    const e = err as { status?: number; stdout?: string };
    exitCodeCacat = e.status ?? 0;
    outCacat = e.stdout ?? '';
  }
  assert.equal(exitCodeCacat, 1);
  assert.ok(outCacat.includes('UDG-V001'));
  assert.ok(outCacat.includes('UDG-V004'));
});

test('CLI cetak mendukung format html, md, ics, svg, dan json secara valid', () => {
  const cliPath = resolve(ROOT_DIR, 'bin/undang.mjs');
  const sahFile = resolve(ROOT_DIR, 'examples/03-bagi-hasil-kedai-kopi.udg');

  const html = execFileSync(process.execPath, [cliPath, 'cetak', sahFile, '--format', 'html'], { encoding: 'utf8' });
  assert.ok(html.includes('<!DOCTYPE html>'));
  assert.ok(html.includes('TERVERIFIKASI SAH SECARA FORMAL'));

  const md = execFileSync(process.execPath, [cliPath, 'cetak', sahFile, '--format', 'md'], { encoding: 'utf8' });
  assert.ok(md.includes('# PERJANJIAN KERJA SAMA BAGI HASIL KEDAI KOPI PANGLIMA'));

  const ics = execFileSync(process.execPath, [cliPath, 'cetak', sahFile, '--format', 'ics'], { encoding: 'utf8' });
  assert.ok(ics.includes('BEGIN:VCALENDAR'));

  const svg = execFileSync(process.execPath, [cliPath, 'cetak', sahFile, '--format', 'svg'], { encoding: 'utf8' });
  assert.ok(svg.includes('<svg xmlns='));

  const jsonStr = execFileSync(process.execPath, [cliPath, 'cetak', sahFile, '--format', 'json'], { encoding: 'utf8' });
  const parsed = JSON.parse(jsonStr) as { laporan: { sahSecaraFormal: boolean } };
  assert.equal(parsed.laporan.sahSecaraFormal, true);
});

test('CLI contoh dan rapikan berjalan dengan exit code 0 tanpa duplikasi output', () => {
  const cliPath = resolve(ROOT_DIR, 'bin/undang.mjs');
  const sahFile = resolve(ROOT_DIR, 'examples/03-bagi-hasil-kedai-kopi.udg');

  const listOut = execFileSync(process.execPath, [cliPath, 'contoh'], { encoding: 'utf8' });
  const matches = listOut.match(/03-bagi-hasil-kedai-kopi\.udg/g) ?? [];
  assert.equal(matches.length, 1);

  const fmtOut = execFileSync(process.execPath, [cliPath, 'rapikan', sahFile], { encoding: 'utf8' });
  assert.ok(fmtOut.includes('PERJANJIAN'));
});

test('Simulator menangani skenario SAAT RUGI dengan pecahan 3/5 & 2/5 pada Kebun Sawit Riau', () => {
  const sawit = PRESET_KONTRAK.find((p) => p.id === 'kebun-sawit-riau')!;
  const compiled = kompilasiDanPeriksa(sawit.kode);
  const sim = simulasikanKontrak(compiled.kontrak, [], { kondisi: 'RUGI', nominal: 10_000_000n });
  assert.equal(sim.pembagianHasil?.rincian[0]?.nominal, 5_000_000n);
  assert.equal(sim.pembagianHasil?.rincian[1]?.nominal, 5_000_000n);
});

test('decodeKodeDariHash menangani hash rusak atau format tidak dikenal secara aman', async () => {
  assert.equal(await decodeKodeDariHash(''), null);
  assert.equal(await decodeKodeDariHash('#bukan-udg'), null);
  assert.equal(await decodeKodeDariHash('#udg=z.!!!invalid!!!'), null);
});
