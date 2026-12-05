import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addRational,
  angkaKeTerbilang,
  equalRational,
  formatRupiah,
  isOne,
  kalikanRupiahRasional,
  mulRational,
  parseTanggalIso,
  rational,
  rationalFromPercentText,
  rationalToFractionString,
  rationalToPercentString,
  rupiahKeTerbilang,
  sha256Hex,
  subRational,
  tanggalKeKalimatAkta
} from '../src/core/index.js';

test('SHA-256 sesuai vektor resmi NIST FIPS 180-4', () => {
  assert.equal(
    sha256Hex(''),
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  );
  assert.equal(
    sha256Hex('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  );
  assert.equal(
    sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'),
    '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'
  );
});

test('Aritmatika Rational menyederhanakan pecahan dan bebas galat float', () => {
  const r1 = rationalFromPercentText('33.33%');
  const r2 = rationalFromPercentText('66.67%');
  assert.equal(isOne(addRational(r1, r2)), true);

  const a = rational(1n, 3n);
  const b = rational(2n, 3n);
  assert.equal(isOne(addRational(a, b)), true);

  const c = rational(4n, 8n);
  assert.equal(c.pembilang, 1n);
  assert.equal(c.penyebut, 2n);

  assert.throws(() => rational(1n, 0n));
});

test('kalikanRupiahRasional menghitung nominal eksak tanpa pecahan mengambang', () => {
  const laba = 25_000_000n;
  const porsi = rationalFromPercentText('45%');
  assert.equal(kalikanRupiahRasional(laba, porsi), 11_250_000n);
  assert.equal(formatRupiah(11_250_000n), 'Rp 11.250.000');
  assert.equal(formatRupiah(-500_000n), '-Rp 500.000');
});

test('angkaKeTerbilang dan rupiahKeTerbilang akurat hingga triliunan', () => {
  assert.equal(angkaKeTerbilang(0n), 'Nol');
  assert.equal(angkaKeTerbilang(11n), 'Sebelas');
  assert.equal(angkaKeTerbilang(100n), 'Seratus');
  assert.equal(angkaKeTerbilang(1_000n), 'Seribu');
  assert.equal(angkaKeTerbilang(1_011n), 'Seribu Sebelas');
  assert.equal(
    rupiahKeTerbilang(120_000_000n),
    'Seratus Dua Puluh Juta Rupiah'
  );
  assert.equal(
    rupiahKeTerbilang(1_002_000_050_000n),
    'Satu Triliun Dua Miliar Lima Puluh Ribu Rupiah'
  );
});

test('parseTanggalIso memvalidasi tahun kabisat dan tanggalKeKalimatAkta memakai UTC deterministik', () => {
  assert.notEqual(parseTanggalIso('2024-02-29'), null);
  assert.equal(parseTanggalIso('2025-02-29'), null);
  assert.equal(parseTanggalIso('2026-13-01'), null);

  assert.equal(
    tanggalKeKalimatAkta('2026-12-05'),
    'hari Sabtu, tanggal Lima bulan Desember tahun Dua Ribu Dua Puluh Enam'
  );
});

test('subRational, mulRational, equalRational, dan rationalToFractionString bekerja eksak', () => {
  const setengah = rational(1n, 2n);
  const sepertiga = rational(1n, 3n);
  const selisih = subRational(setengah, sepertiga);
  assert.equal(selisih.pembilang, 1n);
  assert.equal(selisih.penyebut, 6n);
  assert.equal(equalRational(mulRational(setengah, sepertiga), selisih), true);
  assert.equal(rationalToFractionString(selisih), '1/6');
  assert.equal(rationalToPercentString(rational(1n, 8n)), '12,5%');
});

test('angkaKeTerbilang menangani bilangan negatif dan kelipatan ratusan/ribuan batas', () => {
  assert.equal(angkaKeTerbilang(-15n), 'Minus Lima Belas');
  assert.equal(angkaKeTerbilang(200n), 'Dua Ratus');
  assert.equal(angkaKeTerbilang(2_000n), 'Dua Ribu');
  assert.equal(angkaKeTerbilang(1_000_000n), 'Satu Juta');
  assert.equal(tanggalKeKalimatAkta('bukan-tanggal'), 'bukan-tanggal');
});
