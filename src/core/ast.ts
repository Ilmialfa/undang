import type { Rational } from './rational.js';

export interface Span {
  readonly baris: number;
  readonly kolom: number;
  readonly awal: number;
  readonly akhir: number;
}

export type TokenKind =
  | 'KEYWORD'
  | 'IDENT'
  | 'STRING'
  | 'NUMBER'
  | 'RUPIAH'
  | 'PERCENT'
  | 'DATE'
  | 'LBRACE'
  | 'RBRACE'
  | 'LPAREN'
  | 'RPAREN'
  | 'COLON'
  | 'COMMA'
  | 'SEMICOLON'
  | 'EQUALS'
  | 'SLASH'
  | 'UNKNOWN'
  | 'EOF';

export interface Token {
  readonly kind: TokenKind;
  readonly lexeme: string;
  readonly span: Span;
}

export type RezimHukum =
  | 'UMUM'
  | 'PKWT_PP35_2021'
  | 'SEWA_MENYEWA'
  | 'BAGI_HASIL_UMKM'
  | 'JASA_PROYEK';

export type SatuanWaktu = 'hari' | 'minggu' | 'bulan' | 'tahun';

export interface Durasi {
  readonly jumlah: number;
  readonly satuan: SatuanWaktu;
  readonly totalHari: number;
  readonly span: Span;
}

export type NilaiEkspresi =
  | { readonly jenis: 'RUPIAH'; readonly nilai: bigint; readonly teksAsli: string; readonly refNama?: string; readonly span: Span }
  | { readonly jenis: 'PERSEN'; readonly rasional: Rational; readonly teksAsli: string; readonly refNama?: string; readonly span: Span }
  | { readonly jenis: 'PECAHAN'; readonly rasional: Rational; readonly teksAsli: string; readonly refNama?: string; readonly span: Span }
  | { readonly jenis: 'ANGKA'; readonly nilai: bigint; readonly teksAsli: string; readonly refNama?: string; readonly span: Span }
  | { readonly jenis: 'DURASI'; readonly durasi: Durasi; readonly teksAsli: string; readonly refNama?: string; readonly span: Span }
  | { readonly jenis: 'TEKS'; readonly teks: string; readonly teksAsli: string; readonly refNama?: string; readonly span: Span }
  | { readonly jenis: 'REFERENSI'; readonly nama: string; readonly teksAsli: string; readonly refNama?: string; readonly span: Span };

export interface DeklarasiPihak {
  readonly id: string;
  readonly sebutan: string;
  readonly nama: string;
  readonly identitas: string;
  readonly alamat: string;
  readonly peran: string;
  readonly span: Span;
}

export interface DefinisiKonstanta {
  readonly nama: string;
  readonly nilai: NilaiEkspresi;
  readonly span: Span;
}

export interface KetentuanKhusus {
  readonly masaPercobaanHari?: number;
  readonly masaPercobaanSpan?: Span;
  readonly kompensasiAkhirAda?: boolean;
  readonly kompensasiAkhirNominal?: bigint;
  readonly kompensasiAkhirSpan?: Span;
  readonly pemberitahuanPutusHari?: number;
  readonly pemberitahuanPutusSpan?: Span;
  readonly span: Span;
}

export interface EntriPorsi {
  readonly pihak: string;
  readonly rasional: Rational;
  readonly teksAsli: string;
  readonly span: Span;
}

export interface CabangBagiHasil {
  readonly kondisi: 'UNTUNG' | 'RUGI';
  readonly porsi: readonly EntriPorsi[];
  readonly span: Span;
}

export interface BlokBagiHasil {
  readonly judul: string;
  readonly cabang: readonly CabangBagiHasil[];
  readonly span: Span;
}

export type Modalitas = 'WAJIB' | 'BERHAK' | 'DILARANG';
export type PolaritasAksi = 'LAKUKAN' | 'TOLAK' | 'TAHAN';

export interface SanksiPelanggaran {
  readonly denda?: NilaiEkspresi;
  readonly dendaPerSatuan?: SatuanWaktu;
  readonly dendaMaksimum?: NilaiEkspresi;
  readonly kompensasi?: NilaiEkspresi;
  readonly tenggang?: Durasi;
  readonly menuju?: string;
  readonly catatan?: string;
  readonly span: Span;
}

export interface Ayat {
  readonly nomor: number;
  readonly setelah?: string;
  readonly setelahSpan?: Span;
  readonly modalitas: Modalitas;
  readonly pihak: string;
  readonly pihakSpan: Span;
  readonly polaritas: PolaritasAksi;
  readonly aksi: string;
  readonly argumen?: NilaiEkspresi;
  readonly mulaiHari: number;
  readonly akhirHari: number;
  readonly durasi?: Durasi;
  readonly durasiAkhir?: Durasi;
  readonly narasi?: string;
  readonly menuju?: string;
  readonly menujuSpan?: Span;
  readonly sanksi?: SanksiPelanggaran;
  readonly span: Span;
}

export interface Pasal {
  readonly nomor: number;
  readonly judul: string;
  readonly padaKeadaan: readonly string[];
  readonly padaKeadaanSpans: readonly Span[];
  readonly ayat: readonly Ayat[];
  readonly span: Span;
}

export interface DokumenKontrak {
  readonly judul: string;
  readonly nomor?: string;
  readonly tanggal: string;
  readonly tanggalSpan?: Span;
  readonly tempat: string;
  readonly rezim: RezimHukum;
  readonly durasiKontrak?: Durasi;
  readonly pihak: readonly DeklarasiPihak[];
  readonly definisi: readonly DefinisiKonstanta[];
  readonly keadaanAwal: string;
  readonly keadaanAwalSpan?: Span;
  readonly daftarKeadaan: readonly string[];
  readonly keadaanAkhir: readonly string[];
  readonly ketentuanKhusus?: KetentuanKhusus;
  readonly bagiHasil: readonly BlokBagiHasil[];
  readonly pasal: readonly Pasal[];
}

export type TingkatDiagnostik = 'GALAT_SINTAKS' | 'CACAT_LOGIKA' | 'PERINGATAN_NORMA';

export interface LangkahJejak {
  readonly urutan: number;
  readonly keadaan: string;
  readonly pelaku: string;
  readonly tindakan: string;
  readonly keterangan: string;
}

export interface Diagnostik {
  readonly kode: string;
  readonly tingkat: TingkatDiagnostik;
  readonly kategori: string;
  readonly pesan: string;
  readonly pasalTerkait?: string;
  readonly span: Span;
  readonly jejakSengketa?: readonly LangkahJejak[];
  readonly saranPerbaikan?: string;
}

export interface RingkasanPihak {
  readonly id: string;
  readonly sebutan: string;
  readonly nama: string;
  readonly jumlahWajib: number;
  readonly jumlahWajibBerdenda: number;
  readonly jumlahBerhak: number;
  readonly jumlahDilarang: number;
}

export interface LaporanVerifikasi {
  readonly sahSecaraFormal: boolean;
  readonly jumlahGalatSintaks: number;
  readonly jumlahCacatLogika: number;
  readonly jumlahPeringatanNorma: number;
  readonly diagnostik: readonly Diagnostik[];
  readonly keadaanTerjangkau: readonly string[];
  readonly keadaanTakTerjangkau: readonly string[];
  readonly ringkasanPihak: readonly RingkasanPihak[];
  readonly totalTransisiSah: number;
  readonly totalTransisiSanksi: number;
}

export interface HasilKompilasi {
  readonly sumber: string;
  readonly sha256: string;
  readonly kontrak: DokumenKontrak;
  readonly laporan: LaporanVerifikasi;
  readonly waktuKompilasiMs: number;
}
