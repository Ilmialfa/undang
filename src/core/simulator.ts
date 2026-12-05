import type {
  Ayat,
  DokumenKontrak,
  NilaiEkspresi,
  Pasal,
  SatuanWaktu
} from './ast.js';
import { formatRupiah, kalikanRupiahRasional } from './rational.js';

export interface KejadianSimulasi {
  readonly pasalNomor: number;
  readonly ayatNomor: number;
  readonly jenis: 'PENUHI' | 'LANGGAR';
  readonly hariPelaksanaan?: number;
}

export interface LogSimulasi {
  readonly urutan: number;
  readonly pasalNomor: number;
  readonly ayatNomor: number;
  readonly pihak: string;
  readonly aksi: string;
  readonly jenis: 'PENUHI' | 'LANGGAR';
  readonly hariPelaksanaan: number;
  readonly dendaDikenakan: bigint;
  readonly kompensasiDikenakan: bigint;
  readonly keadaanSebelum: string;
  readonly keadaanSesudah: string;
  readonly keterangan: string;
}

export interface AyatTersedia {
  readonly pasal: Pasal;
  readonly ayat: Ayat;
  readonly prasyaratTerpenuhi: boolean;
  readonly alasanTerkunci?: string;
}

export interface PembagianSimulasiItem {
  readonly pihak: string;
  readonly teksPorsi: string;
  readonly nominal: bigint;
}

export interface HasilSimulasiBagiHasil {
  readonly judul: string;
  readonly kondisi: 'UNTUNG' | 'RUGI';
  readonly totalNominal: bigint;
  readonly rincian: readonly PembagianSimulasiItem[];
}

export interface HasilSimulasi {
  readonly keadaanSekarang: string;
  readonly selesai: boolean;
  readonly dendaPerPihak: Readonly<Record<string, bigint>>;
  readonly kompensasiPerPihak: Readonly<Record<string, bigint>>;
  readonly aksiTerpenuhi: readonly string[];
  readonly log: readonly LogSimulasi[];
  readonly ayatTersedia: readonly AyatTersedia[];
  readonly pembagianHasil?: HasilSimulasiBagiHasil;
}

const SATUAN_HARI: Record<SatuanWaktu, number> = {
  hari: 1,
  minggu: 7,
  bulan: 30,
  tahun: 365
};

function ambilNominalDasar(kontrak: DokumenKontrak): bigint {
  // Cari konstanta DEFINISI bertipe RUPIAH terbesar sebagai basis persentase bila denda memakai %
  let maks = 0n;
  for (const def of kontrak.definisi) {
    if (def.nilai.jenis === 'RUPIAH' && def.nilai.nilai > maks) {
      maks = def.nilai.nilai;
    }
  }
  return maks;
}

function nilaiKeRupiah(expr: NilaiEkspresi | undefined, basisNominal: bigint): bigint {
  if (!expr) return 0n;
  if (expr.jenis === 'RUPIAH') return expr.nilai;
  if (expr.jenis === 'PERSEN' || expr.jenis === 'PECAHAN') {
    return kalikanRupiahRasional(basisNominal, expr.rasional);
  }
  if (expr.jenis === 'ANGKA') return expr.nilai;
  return 0n;
}

export function simulasikanKontrak(
  kontrak: DokumenKontrak,
  kejadian: readonly KejadianSimulasi[],
  simulasiBagiHasil?: { readonly kondisi: 'UNTUNG' | 'RUGI'; readonly nominal: bigint }
): HasilSimulasi {
  let keadaanSekarang = kontrak.keadaanAwal;
  const aksiTerpenuhi = new Set<string>();
  const dendaPerPihak: Record<string, bigint> = {};
  const kompensasiPerPihak: Record<string, bigint> = {};
  const log: LogSimulasi[] = [];
  const basisNominal = ambilNominalDasar(kontrak);

  for (const p of kontrak.pihak) {
    dendaPerPihak[p.id] = 0n;
    kompensasiPerPihak[p.id] = 0n;
  }

  for (let i = 0; i < kejadian.length; i++) {
    const ev = kejadian[i]!;
    const pasal = kontrak.pasal.find(
      (p) => p.nomor === ev.pasalNomor && p.padaKeadaan.includes(keadaanSekarang)
    );
    const ayat = pasal?.ayat.find((a) => a.nomor === ev.ayatNomor);
    if (!pasal || !ayat) {
      continue;
    }

    const sebelum = keadaanSekarang;
    const hari = ev.hariPelaksanaan ?? ayat.akhirHari;
    let denda = 0n;
    let kompensasi = 0n;
    let keterangan = '';

    if (ev.jenis === 'PENUHI') {
      aksiTerpenuhi.add(ayat.aksi);
      if (ayat.menuju) {
        keadaanSekarang = ayat.menuju;
      }
      keterangan = `${ayat.pihak} melaksanakan ${ayat.aksi} pada hari ke-${hari}.`;
    } else {
      const sanksi = ayat.sanksi;
      if (sanksi) {
        if (sanksi.denda) {
          const satuanNilai = nilaiKeRupiah(sanksi.denda, basisNominal);
          if (sanksi.dendaPerSatuan) {
            const terlambatHari = Math.max(1, hari - ayat.akhirHari);
            const pembagi = SATUAN_HARI[sanksi.dendaPerSatuan];
            const periode = BigInt(Math.max(1, Math.ceil(terlambatHari / pembagi)));
            denda = satuanNilai * periode;
          } else {
            denda = satuanNilai;
          }
          if (sanksi.dendaMaksimum) {
            const plafon = nilaiKeRupiah(sanksi.dendaMaksimum, basisNominal);
            if (plafon > 0n && denda > plafon) {
              denda = plafon;
            }
          }
        }
        if (sanksi.kompensasi) {
          kompensasi = nilaiKeRupiah(sanksi.kompensasi, basisNominal);
        }
        if (sanksi.menuju) {
          keadaanSekarang = sanksi.menuju;
        }
      }

      dendaPerPihak[ayat.pihak] = (dendaPerPihak[ayat.pihak] ?? 0n) + denda;
      kompensasiPerPihak[ayat.pihak] = (kompensasiPerPihak[ayat.pihak] ?? 0n) + kompensasi;

      const bagianCatatan: string[] = [];
      if (denda > 0n) bagianCatatan.push(`denda ${formatRupiah(denda)}`);
      if (kompensasi > 0n) bagianCatatan.push(`kompensasi ${formatRupiah(kompensasi)}`);
      if (sanksi?.catatan) bagianCatatan.push(sanksi.catatan);
      keterangan =
        bagianCatatan.length > 0
          ? `${ayat.pihak} melanggar ${ayat.aksi} (hari ke-${hari}): ${bagianCatatan.join('; ')}.`
          : `${ayat.pihak} melanggar ${ayat.aksi} pada hari ke-${hari}.`;
    }

    log.push({
      urutan: log.length + 1,
      pasalNomor: pasal.nomor,
      ayatNomor: ayat.nomor,
      pihak: ayat.pihak,
      aksi: ayat.aksi,
      jenis: ev.jenis,
      hariPelaksanaan: hari,
      dendaDikenakan: denda,
      kompensasiDikenakan: kompensasi,
      keadaanSebelum: sebelum,
      keadaanSesudah: keadaanSekarang,
      keterangan
    });
  }

  const ayatTersedia: AyatTersedia[] = [];
  for (const p of kontrak.pasal) {
    if (!p.padaKeadaan.includes(keadaanSekarang)) continue;
    for (const a of p.ayat) {
      const ok = !a.setelah || aksiTerpenuhi.has(a.setelah);
      ayatTersedia.push({
        pasal: p,
        ayat: a,
        prasyaratTerpenuhi: ok,
        alasanTerkunci: ok ? undefined : `Menunggu aksi "${a.setelah}" diselesaikan.`
      });
    }
  }

  let pembagianHasil: HasilSimulasiBagiHasil | undefined;
  if (simulasiBagiHasil && kontrak.bagiHasil.length > 0) {
    const bh = kontrak.bagiHasil[0]!;
    const cabang = bh.cabang.find((c) => c.kondisi === simulasiBagiHasil.kondisi);
    if (cabang) {
      const total = simulasiBagiHasil.nominal < 0n ? -simulasiBagiHasil.nominal : simulasiBagiHasil.nominal;
      const rincian = cabang.porsi.map((item) => ({
        pihak: item.pihak,
        teksPorsi: item.teksAsli,
        nominal: kalikanRupiahRasional(total, item.rasional)
      }));
      pembagianHasil = {
        judul: bh.judul,
        kondisi: cabang.kondisi,
        totalNominal: total,
        rincian
      };
    }
  }

  const selesai =
    kontrak.keadaanAkhir.includes(keadaanSekarang) || ayatTersedia.length === 0;

  return {
    keadaanSekarang,
    selesai,
    dendaPerPihak,
    kompensasiPerPihak,
    aksiTerpenuhi: [...aksiTerpenuhi],
    log,
    ayatTersedia,
    pembagianHasil
  };
}
