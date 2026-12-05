/**
 * Konverter Terbilang Bahasa Indonesia presisi untuk angka BigInt, nominal Rupiah,
 * dan format tanggal akta hukum Indonesia menggunakan kalender UTC deterministik.
 */

const SATUAN = [
  '', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima',
  'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'
] as const;

const NAMA_HARI = [
  'Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'
] as const;

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
] as const;

function terbilangRekursif(n: bigint): string {
  if (n < 12n) {
    return SATUAN[Number(n)] ?? '';
  }
  if (n < 20n) {
    return `${terbilangRekursif(n - 10n)} Belas`;
  }
  if (n < 100n) {
    const puluh = terbilangRekursif(n / 10n);
    const sisa = n % 10n;
    return sisa === 0n ? `${puluh} Puluh` : `${puluh} Puluh ${terbilangRekursif(sisa)}`;
  }
  if (n < 200n) {
    const sisa = n - 100n;
    return sisa === 0n ? 'Seratus' : `Seratus ${terbilangRekursif(sisa)}`;
  }
  if (n < 1000n) {
    const ratus = terbilangRekursif(n / 100n);
    const sisa = n % 100n;
    return sisa === 0n ? `${ratus} Ratus` : `${ratus} Ratus ${terbilangRekursif(sisa)}`;
  }
  if (n < 2000n) {
    const sisa = n - 1000n;
    return sisa === 0n ? 'Seribu' : `Seribu ${terbilangRekursif(sisa)}`;
  }
  if (n < 1_000_000n) {
    const ribu = terbilangRekursif(n / 1000n);
    const sisa = n % 1000n;
    return sisa === 0n ? `${ribu} Ribu` : `${ribu} Ribu ${terbilangRekursif(sisa)}`;
  }
  if (n < 1_000_000_000n) {
    const juta = terbilangRekursif(n / 1_000_000n);
    const sisa = n % 1_000_000n;
    return sisa === 0n ? `${juta} Juta` : `${juta} Juta ${terbilangRekursif(sisa)}`;
  }
  if (n < 1_000_000_000_000n) {
    const miliar = terbilangRekursif(n / 1_000_000_000n);
    const sisa = n % 1_000_000_000n;
    return sisa === 0n ? `${miliar} Miliar` : `${miliar} Miliar ${terbilangRekursif(sisa)}`;
  }
  if (n < 1_000_000_000_000_000n) {
    const triliun = terbilangRekursif(n / 1_000_000_000_000n);
    const sisa = n % 1_000_000_000_000n;
    return sisa === 0n ? `${triliun} Triliun` : `${triliun} Triliun ${terbilangRekursif(sisa)}`;
  }
  const kuadriliun = terbilangRekursif(n / 1_000_000_000_000_000n);
  const sisa = n % 1_000_000_000_000_000n;
  return sisa === 0n ? `${kuadriliun} Kuadriliun` : `${kuadriliun} Kuadriliun ${terbilangRekursif(sisa)}`;
}

export function angkaKeTerbilang(n: bigint): string {
  if (n === 0n) {
    return 'Nol';
  }
  if (n < 0n) {
    return `Minus ${terbilangRekursif(-n)}`;
  }
  return terbilangRekursif(n);
}

export function rupiahKeTerbilang(n: bigint): string {
  return `${angkaKeTerbilang(n)} Rupiah`;
}

export interface TanggalParsed {
  tahun: number;
  bulan: number;
  hari: number;
  utcDate: Date;
}

export function parseTanggalIso(iso: string): TanggalParsed | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) {
    return null;
  }
  const tahun = Number(m[1]);
  const bulan = Number(m[2]);
  const hari = Number(m[3]);
  if (bulan < 1 || bulan > 12 || hari < 1 || hari > 31) {
    return null;
  }
  const utcDate = new Date(Date.UTC(tahun, bulan - 1, hari));
  if (
    utcDate.getUTCFullYear() !== tahun ||
    utcDate.getUTCMonth() !== bulan - 1 ||
    utcDate.getUTCDate() !== hari
  ) {
    return null;
  }
  return { tahun, bulan, hari, utcDate };
}

export function tanggalKeKalimatAkta(iso: string): string {
  const parsed = parseTanggalIso(iso);
  if (!parsed) {
    return iso;
  }
  const hariPekan = NAMA_HARI[parsed.utcDate.getUTCDay()] ?? '';
  const namaBulan = NAMA_BULAN[parsed.bulan - 1] ?? '';
  const tglTerbilang = angkaKeTerbilang(BigInt(parsed.hari));
  const thnTerbilang = angkaKeTerbilang(BigInt(parsed.tahun));
  return `hari ${hariPekan}, tanggal ${tglTerbilang} bulan ${namaBulan} tahun ${thnTerbilang}`;
}

export function tanggalKeFormatPendek(iso: string): string {
  const parsed = parseTanggalIso(iso);
  if (!parsed) {
    return iso;
  }
  const namaBulan = NAMA_BULAN[parsed.bulan - 1] ?? '';
  return `${parsed.hari} ${namaBulan} ${parsed.tahun}`;
}
