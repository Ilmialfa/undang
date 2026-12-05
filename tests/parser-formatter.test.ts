import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatKodeUndang,
  parseUndang
} from '../src/core/index.js';
import { PRESET_KONTRAK } from '../src/presets/index.js';

test('Seluruh 6 preset kontrak dunia nyata diparse dengan 0 galat sintaks', () => {
  for (const preset of PRESET_KONTRAK) {
    const parsed = parseUndang(preset.kode);
    const syntaxErrors = parsed.diagnostik.filter((d) => d.tingkat === 'GALAT_SINTAKS');
    assert.equal(
      syntaxErrors.length,
      0,
      `Preset ${preset.id} gagal parse: ${syntaxErrors.map((e) => e.pesan).join('; ')}`
    );
    assert.ok(parsed.kontrak.pihak.length >= 2);
    assert.ok(parsed.kontrak.pasal.length >= 1);
  }
});

test('Resolusi konstanta DEFINISI mensubstitusi nilai ke argumen, denda, dan maksimum', () => {
  const preset = PRESET_KONTRAK.find((p) => p.id === 'sewa-ruko-jebakan')!;
  const parsed = parseUndang(preset.kode);
  const p1a1 = parsed.kontrak.pasal[0]!.ayat[0]!;
  assert.equal(p1a1.argumen?.jenis, 'RUPIAH');
  if (p1a1.argumen?.jenis === 'RUPIAH') {
    assert.equal(p1a1.argumen.nilai, 48_000_000n);
    assert.equal(p1a1.argumen.refNama, 'NilaiSewaTahunan');
  }
});

test('Parser melakukan pemulihan kesalahan (panic-mode recovery) pada kode belum lengkap', () => {
  const rusak = `PERJANJIAN "Draf Belum Selesai"
TANGGAL 2026-12-05
TEMPAT "Siak"
KEADAAN_AWAL Awal
KEADAAN Awal, Akhir
PASAL 1 "Pembayaran" PADA Awal {
  AYAT 1:
    WAJIB PihakTidakAda LAKUKAN Bayar
`;
  const parsed = parseUndang(rusak);
  assert.ok(parsed.diagnostik.some((d) => d.tingkat === 'GALAT_SINTAKS'));
  assert.equal(parsed.kontrak.judul, 'Draf Belum Selesai');
});

test('Formatter kode UNDANG bersifat idempoten dan mempertahankan hasil kompilasi', () => {
  const preset = PRESET_KONTRAK.find((p) => p.id === 'bagi-hasil-kedai-kopi')!;
  const sekali = formatKodeUndang(preset.kode);
  const duaKali = formatKodeUndang(sekali);
  assert.equal(sekali, duaKali);

  const parsedFormatted = parseUndang(sekali);
  assert.equal(
    parsedFormatted.diagnostik.filter((d) => d.tingkat === 'GALAT_SINTAKS').length,
    0
  );
});

test('Parser menolak referensi konstanta DEFINISI yang tidak ada serta tanggal invalid', () => {
  const kode = `PERJANJIAN "Uji Error"
TANGGAL 2026-02-30
TEMPAT "Jakarta"
PIHAK A SEBAGAI "A" { nama: "Ani" }
KEADAAN_AWAL Mulai
KEADAAN Mulai, Selesai
PASAL 1 "Uji" PADA Mulai {
  AYAT 1:
    WAJIB A LAKUKAN Bayar(KonstantaFiktif)
    DALAM 5 hari
    MENUJU Selesai
    APABILA DILANGGAR:
      MENUJU Selesai
}`;
  const parsed = parseUndang(kode);
  assert.ok(parsed.diagnostik.some((d) => d.kode === 'UDG-P010'));
  assert.ok(parsed.diagnostik.some((d) => d.kode === 'UDG-P013'));
});

test('Lexer melaporkan komentar blok tak tertutup dan tanda kutip tak tertutup tanpa crash', () => {
  const unclosed = `PERJANJIAN "Belum Tutup
/* komentar tidak pernah ditutup`;
  const parsed = parseUndang(unclosed);
  assert.ok(parsed.diagnostik.some((d) => d.kode === 'UDG-L001'));
  assert.ok(parsed.diagnostik.some((d) => d.kode === 'UDG-L002'));
});

test('Parser mendukung RENTANG waktu dan menolak rentang terbalik (UDG-P029)', () => {
  const kode = `PERJANJIAN "Uji Rentang"
TANGGAL 2026-12-05
TEMPAT "Siak"
PIHAK A SEBAGAI "A" { nama: "A" }
KEADAAN_AWAL Aktif
KEADAAN Aktif, Selesai
PASAL 1 "Rentang" PADA Aktif {
  AYAT 1:
    WAJIB A LAKUKAN Serah
    RENTANG 14 hari SAMPAI 7 hari
    MENUJU Selesai
    APABILA DILANGGAR:
      MENUJU Selesai
}`;
  const parsed = parseUndang(kode);
  assert.ok(parsed.diagnostik.some((d) => d.kode === 'UDG-P029'));
});

test('Parser mendukung deklarasi majemuk KEADAAN dan PADA lintas banyak keadaan', () => {
  const kode = `PERJANJIAN "Uji Multi Keadaan"
TANGGAL 2026-12-05
TEMPAT "Siak"
PIHAK A SEBAGAI "A" { nama: "A" }
KEADAAN_AWAL Tahap1
KEADAAN Tahap1, Tahap2, Selesai
KEADAAN_AKHIR Selesai
PASAL 1 "Transisi" PADA Tahap1, Tahap2 {
  AYAT 1:
    WAJIB A LAKUKAN Lapor
    DALAM 5 hari
    MENUJU Selesai
    APABILA DILANGGAR:
      MENUJU Selesai
}`;
  const parsed = parseUndang(kode);
  assert.equal(parsed.diagnostik.filter((d) => d.tingkat === 'GALAT_SINTAKS').length, 0);
  assert.deepEqual(parsed.kontrak.pasal[0]?.padaKeadaan, ['Tahap1', 'Tahap2']);
});
