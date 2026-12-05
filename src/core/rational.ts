/**
 * Aritmatika pecahan rasional eksak berbasis BigInt agar perhitungan pembagian
 * bagi hasil, persentase, dan nominal Rupiah bebas dari galat IEEE-754 float.
 */

export interface Rational {
  readonly pembilang: bigint;
  readonly penyebut: bigint;
}

function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export function rational(pembilang: bigint, penyebut: bigint = 1n): Rational {
  if (penyebut === 0n) {
    throw new Error('Penyebut pecahan rasional tidak boleh nol.');
  }
  const sign = penyebut < 0n ? -1n : 1n;
  const p = pembilang * sign;
  const q = penyebut * sign;
  if (p === 0n) {
    return { pembilang: 0n, penyebut: 1n };
  }
  const d = gcdBigInt(p, q);
  return { pembilang: p / d, penyebut: q / d };
}

export function rationalFromPercentText(raw: string): Rational {
  const cleaned = raw.trim().replace(/%$/, '').replace(',', '.');
  if (!/^-?\d+(?:\.\d+)?$/.test(cleaned)) {
    throw new Error(`Format persen tidak valid: "${raw}"`);
  }
  const neg = cleaned.startsWith('-');
  const unsigned = neg ? cleaned.slice(1) : cleaned;
  const parts = unsigned.split('.');
  const intPart = parts[0] ?? '0';
  const fracPart = parts[1] ?? '';
  const scale = 10n ** BigInt(fracPart.length);
  const digits = BigInt(intPart + fracPart) * (neg ? -1n : 1n);
  return rational(digits, 100n * scale);
}

export function addRational(a: Rational, b: Rational): Rational {
  return rational(
    a.pembilang * b.penyebut + b.pembilang * a.penyebut,
    a.penyebut * b.penyebut
  );
}

export function subRational(a: Rational, b: Rational): Rational {
  return rational(
    a.pembilang * b.penyebut - b.pembilang * a.penyebut,
    a.penyebut * b.penyebut
  );
}

export function mulRational(a: Rational, b: Rational): Rational {
  return rational(a.pembilang * b.pembilang, a.penyebut * b.penyebut);
}

export function equalRational(a: Rational, b: Rational): boolean {
  return a.pembilang * b.penyebut === b.pembilang * a.penyebut;
}

export function isOne(r: Rational): boolean {
  return r.pembilang === r.penyebut && r.penyebut !== 0n;
}

export function rationalToPercentString(r: Rational): string {
  const scaled = (r.pembilang * 10000n) / r.penyebut;
  const whole = scaled / 100n;
  const rem = (scaled < 0n ? -scaled : scaled) % 100n;
  if (rem === 0n) {
    return `${whole.toString()}%`;
  }
  const dec = rem.toString().padStart(2, '0').replace(/0+$/, '');
  return `${whole.toString()},${dec}%`;
}

export function rationalToFractionString(r: Rational): string {
  if (r.penyebut === 1n) {
    return r.pembilang.toString();
  }
  return `${r.pembilang.toString()}/${r.penyebut.toString()}`;
}

export function kalikanRupiahRasional(nominal: bigint, r: Rational): bigint {
  // Pembulatan ke rupiah penuh terdekat (half-up)
  const num = nominal * r.pembilang;
  const den = r.penyebut;
  if (num >= 0n) {
    return (num + den / 2n) / den;
  }
  return -((-num + den / 2n) / den);
}

export function formatRupiah(nominal: bigint): string {
  const neg = nominal < 0n;
  const abs = neg ? -nominal : nominal;
  const s = abs.toString();
  const formatted = s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${neg ? '-' : ''}Rp ${formatted}`;
}
