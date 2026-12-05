import type {
  Ayat,
  BlokBagiHasil,
  CabangBagiHasil,
  DefinisiKonstanta,
  DeklarasiPihak,
  Diagnostik,
  DokumenKontrak,
  Durasi,
  EntriPorsi,
  KetentuanKhusus,
  Modalitas,
  NilaiEkspresi,
  Pasal,
  PolaritasAksi,
  RezimHukum,
  SanksiPelanggaran,
  SatuanWaktu,
  Span,
  Token
} from './ast.js';
import { tokenize } from './lexer.js';
import { rational, rationalFromPercentText } from './rational.js';
import { parseTanggalIso } from './terbilang.js';

const SATUAN_TO_HARI: Record<SatuanWaktu, number> = {
  hari: 1,
  minggu: 7,
  bulan: 30,
  tahun: 365
};

const REZIM_SAH = new Set<RezimHukum>([
  'UMUM',
  'PKWT_PP35_2021',
  'SEWA_MENYEWA',
  'BAGI_HASIL_UMKM',
  'JASA_PROYEK'
]);

const SATUAN_SAH = new Set<string>(['hari', 'minggu', 'bulan', 'tahun']);

export interface HasilParse {
  readonly kontrak: DokumenKontrak;
  readonly diagnostik: readonly Diagnostik[];
}

export function parseUndang(source: string): HasilParse {
  const lex = tokenize(source);
  const tokens = lex.tokens;
  const diagnostik: Diagnostik[] = [...lex.diagnostik];
  let pos = 0;

  const peek = (offset = 0): Token => {
    const idx = Math.min(pos + offset, tokens.length - 1);
    return tokens[idx]!;
  };

  const advance = (): Token => {
    const tok = peek();
    if (tok.kind !== 'EOF') {
      pos++;
    }
    return tok;
  };

  const isKeyword = (kw: string, offset = 0): boolean => {
    const t = peek(offset);
    return t.kind === 'KEYWORD' && t.lexeme === kw;
  };

  const matchKeyword = (kw: string): Token | null => {
    if (isKeyword(kw)) {
      return advance();
    }
    return null;
  };

  const matchKind = (kind: Token['kind']): Token | null => {
    if (peek().kind === kind) {
      return advance();
    }
    return null;
  };

  const reportSyntax = (kode: string, pesan: string, span: Span, saranPerbaikan?: string): void => {
    diagnostik.push({
      kode,
      tingkat: 'GALAT_SINTAKS',
      kategori: 'Sintaks',
      pesan,
      span,
      saranPerbaikan
    });
  };

  const expectKeyword = (kw: string, saran?: string): Token | null => {
    if (isKeyword(kw)) {
      return advance();
    }
    const cur = peek();
    reportSyntax(
      'UDG-P001',
      `Diharapkan kata kunci "${kw}", tetapi ditemukan "${cur.lexeme || 'akhir berkas'}".`,
      cur.span,
      saran ?? `Sisipkan kata kunci ${kw} pada posisi ini.`
    );
    return null;
  };

  const expectString = (konteks: string): string => {
    const cur = peek();
    if (cur.kind === 'STRING') {
      advance();
      return cur.lexeme;
    }
    reportSyntax(
      'UDG-P002',
      `Diharapkan teks tanda kutip "..." untuk ${konteks}, tetapi ditemukan "${cur.lexeme || 'akhir berkas'}".`,
      cur.span,
      'Gunakan tanda kutip ganda "...", misalnya "Perjanjian Sewa Ruko".'
    );
    return '';
  };

  const expectIdentOrKeywordName = (konteks: string): Token => {
    const cur = peek();
    if (cur.kind === 'IDENT' || cur.kind === 'KEYWORD') {
      advance();
      return cur;
    }
    reportSyntax(
      'UDG-P003',
      `Diharapkan pengenal/nama untuk ${konteks}, tetapi ditemukan "${cur.lexeme || 'akhir berkas'}".`,
      cur.span
    );
    return { kind: 'IDENT', lexeme: '__TakTerdefinisi__', span: cur.span };
  };

  const expectNumber = (konteks: string): { value: number; span: Span } => {
    const cur = peek();
    if (cur.kind === 'NUMBER') {
      advance();
      return { value: Number(cur.lexeme), span: cur.span };
    }
    reportSyntax(
      'UDG-P004',
      `Diharapkan angka bulat untuk ${konteks}, tetapi ditemukan "${cur.lexeme || 'akhir berkas'}".`,
      cur.span
    );
    return { value: 0, span: cur.span };
  };

  const skipOptionalPunctuation = (): void => {
    while (peek().kind === 'COMMA' || peek().kind === 'SEMICOLON') {
      advance();
    }
  };

  const sinkronKeTopLevel = (): void => {
    while (peek().kind !== 'EOF') {
      const k = peek();
      if (
        k.kind === 'KEYWORD' &&
        (k.lexeme === 'PIHAK' ||
          k.lexeme === 'DEFINISI' ||
          k.lexeme === 'KEADAAN_AWAL' ||
          k.lexeme === 'KEADAAN' ||
          k.lexeme === 'KEADAAN_AKHIR' ||
          k.lexeme === 'KETENTUAN_KHUSUS' ||
          k.lexeme === 'BAGI_HASIL' ||
          k.lexeme === 'PASAL')
      ) {
        return;
      }
      advance();
    }
  };

  const parseDurasi = (konteks: string): Durasi => {
    const start = peek().span;
    const numTok = matchKind('NUMBER');
    if (!numTok) {
      reportSyntax(
        'UDG-P005',
        `Diharapkan angka durasi untuk ${konteks}, ditemukan "${peek().lexeme || 'akhir berkas'}".`,
        peek().span,
        'Contoh durasi sah: 14 hari atau 12 bulan.'
      );
      return { jumlah: 1, satuan: 'hari', totalHari: 1, span: start };
    }
    const jumlah = Number(numTok.lexeme);
    const satTok = peek();
    if ((satTok.kind === 'IDENT' || satTok.kind === 'KEYWORD') && SATUAN_SAH.has(satTok.lexeme.toLowerCase())) {
      advance();
      const satuan = satTok.lexeme.toLowerCase() as SatuanWaktu;
      return {
        jumlah,
        satuan,
        totalHari: jumlah * SATUAN_TO_HARI[satuan],
        span: {
          baris: start.baris,
          kolom: start.kolom,
          awal: start.awal,
          akhir: satTok.span.akhir
        }
      };
    }
    reportSyntax(
      'UDG-P006',
      `Satuan waktu tidak dikenali "${satTok.lexeme}". Gunakan: hari, minggu, bulan, atau tahun.`,
      satTok.span
    );
    return { jumlah, satuan: 'hari', totalHari: jumlah, span: numTok.span };
  };

  const parseNilaiEkspresi = (konteks: string): NilaiEkspresi => {
    const cur = peek();
    if (cur.kind === 'RUPIAH') {
      advance();
      return {
        jenis: 'RUPIAH',
        nilai: BigInt(cur.lexeme),
        teksAsli: `Rp ${cur.lexeme}`,
        span: cur.span
      };
    }
    if (cur.kind === 'PERCENT') {
      advance();
      return {
        jenis: 'PERSEN',
        rasional: rationalFromPercentText(cur.lexeme),
        teksAsli: cur.lexeme,
        span: cur.span
      };
    }
    if (cur.kind === 'STRING') {
      advance();
      return {
        jenis: 'TEKS',
        teks: cur.lexeme,
        teksAsli: `"${cur.lexeme}"`,
        span: cur.span
      };
    }
    if (cur.kind === 'NUMBER') {
      const next = peek(1);
      if (next.kind === 'SLASH' && peek(2).kind === 'NUMBER') {
        const pemb = advance();
        advance(); // slash
        const peny = advance();
        const q = BigInt(peny.lexeme);
        if (q === 0n) {
          reportSyntax('UDG-P007', 'Penyebut pecahan tidak boleh nol (0).', peny.span);
        }
        return {
          jenis: 'PECAHAN',
          rasional: rational(BigInt(pemb.lexeme), q === 0n ? 1n : q),
          teksAsli: `${pemb.lexeme}/${peny.lexeme}`,
          span: { ...pemb.span, akhir: peny.span.akhir }
        };
      }
      if (
        (next.kind === 'IDENT' || next.kind === 'KEYWORD') &&
        SATUAN_SAH.has(next.lexeme.toLowerCase())
      ) {
        const durasi = parseDurasi(konteks);
        return {
          jenis: 'DURASI',
          durasi,
          teksAsli: `${durasi.jumlah} ${durasi.satuan}`,
          span: durasi.span
        };
      }
      advance();
      return {
        jenis: 'ANGKA',
        nilai: BigInt(cur.lexeme),
        teksAsli: cur.lexeme,
        span: cur.span
      };
    }
    if (cur.kind === 'IDENT') {
      advance();
      return {
        jenis: 'REFERENSI',
        nama: cur.lexeme,
        teksAsli: cur.lexeme,
        span: cur.span
      };
    }

    reportSyntax(
      'UDG-P008',
      `Diharapkan nilai (Rp, persen, pecahan, durasi, atau nama DEFINISI) untuk ${konteks}.`,
      cur.span
    );
    advance();
    return {
      jenis: 'ANGKA',
      nilai: 0n,
      teksAsli: '0',
      span: cur.span
    };
  };

  // ---------------- HEADER ----------------
  let judul = 'Perjanjian Tanpa Judul';
  let nomor: string | undefined;
  let tanggal = '2026-01-01';
  let tanggalSpan: Span | undefined;
  let tempat = 'Indonesia';
  let rezim: RezimHukum = 'UMUM';
  let durasiKontrak: Durasi | undefined;

  if (matchKeyword('PERJANJIAN')) {
    judul = expectString('judul PERJANJIAN') || judul;
  } else {
    reportSyntax(
      'UDG-P009',
      'Dokumen .udg harus diawali dengan deklarasi PERJANJIAN "Judul Perjanjian".',
      peek().span,
      'Awali berkas dengan: PERJANJIAN "Nama Perjanjian"'
    );
  }

  let headerLoop = true;
  while (headerLoop && peek().kind !== 'EOF') {
    if (matchKeyword('NOMOR')) {
      nomor = expectString('NOMOR perjanjian');
    } else if (matchKeyword('TANGGAL')) {
      const t = peek();
      if (t.kind === 'DATE') {
        advance();
        tanggal = t.lexeme;
        tanggalSpan = t.span;
        if (!parseTanggalIso(t.lexeme)) {
          reportSyntax(
            'UDG-P010',
            `Tanggal "${t.lexeme}" bukan tanggal kalender yang sah.`,
            t.span,
            'Periksa kembali bulan dan hari (termasuk tahun kabisat) dalam format YYYY-MM-DD.'
          );
        }
      } else {
        reportSyntax(
          'UDG-P011',
          `Format TANGGAL harus YYYY-MM-DD (misal 2026-12-05), ditemukan "${t.lexeme}".`,
          t.span
        );
        if (t.kind === 'STRING') advance();
      }
    } else if (matchKeyword('TEMPAT')) {
      tempat = expectString('TEMPAT penandatanganan');
    } else if (matchKeyword('REZIM')) {
      const rTok = expectIdentOrKeywordName('REZIM hukum');
      const upper = rTok.lexeme.toUpperCase() as RezimHukum;
      if (REZIM_SAH.has(upper)) {
        rezim = upper;
      } else {
        reportSyntax(
          'UDG-P012',
          `Rezim hukum "${rTok.lexeme}" tidak dikenal. Pilihan sah: UMUM, PKWT_PP35_2021, SEWA_MENYEWA, BAGI_HASIL_UMKM, JASA_PROYEK.`,
          rTok.span
        );
      }
    } else if (matchKeyword('DURASI')) {
      durasiKontrak = parseDurasi('DURASI kontrak');
    } else {
      headerLoop = false;
    }
  }

  // ---------------- TOP-LEVEL SECTIONS ----------------
  const pihakList: DeklarasiPihak[] = [];
  const definisiList: DefinisiKonstanta[] = [];
  const definisiMap = new Map<string, NilaiEkspresi>();
  let keadaanAwal = '';
  let keadaanAwalSpan: Span | undefined;
  const daftarKeadaan: string[] = [];
  const keadaanAkhir: string[] = [];
  let ketentuanKhusus: KetentuanKhusus | undefined;
  const bagiHasilList: BlokBagiHasil[] = [];
  const pasalList: Pasal[] = [];

  const resolveNilai = (expr: NilaiEkspresi): NilaiEkspresi => {
    if (expr.jenis !== 'REFERENSI') {
      return expr;
    }
    const target = definisiMap.get(expr.nama);
    if (!target) {
      reportSyntax(
        'UDG-P013',
        `Konstanta "${expr.nama}" belum dideklarasikan pada blok DEFINISI.`,
        expr.span,
        `Tambahkan "${expr.nama} = ..." di dalam blok DEFINISI { ... }.`
      );
      return expr;
    }
    return { ...target, refNama: expr.nama, span: expr.span };
  };

  while (peek().kind !== 'EOF') {
    if (matchKeyword('PIHAK')) {
      const startSpan = peek(-1).span;
      const idTok = expectIdentOrKeywordName('identitas PIHAK');
      expectKeyword('SEBAGAI', 'Contoh: PIHAK PihakPertama SEBAGAI "Pemberi Kerja" { ... }');
      const sebutan = expectString('sebutan hukum PIHAK') || idTok.lexeme;

      let nama = sebutan;
      let identitas = '-';
      let alamat = '-';
      let peran = sebutan;

      if (matchKind('LBRACE')) {
        while (peek().kind !== 'RBRACE' && peek().kind !== 'EOF') {
          const keyTok = expectIdentOrKeywordName('atribut PIHAK');
          matchKind('COLON');
          const val = expectString(`nilai atribut ${keyTok.lexeme}`);
          const key = keyTok.lexeme.toLowerCase();
          if (key === 'nama') nama = val;
          else if (key === 'identitas' || key === 'nik' || key === 'nib') identitas = val;
          else if (key === 'alamat') alamat = val;
          else if (key === 'peran') peran = val;
          else {
            reportSyntax(
              'UDG-P014',
              `Atribut PIHAK "${keyTok.lexeme}" tidak dikenal. Gunakan nama, identitas, alamat, atau peran.`,
              keyTok.span
            );
          }
          skipOptionalPunctuation();
        }
        if (!matchKind('RBRACE')) {
          reportSyntax('UDG-P015', 'Blok PIHAK tidak ditutup dengan "}".', peek().span);
        }
      } else {
        reportSyntax('UDG-P016', 'Blok PIHAK harus dibuka dengan "{".', peek().span);
        sinkronKeTopLevel();
      }

      pihakList.push({
        id: idTok.lexeme,
        sebutan,
        nama,
        identitas,
        alamat,
        peran,
        span: startSpan
      });
      continue;
    }

    if (matchKeyword('DEFINISI')) {
      if (matchKind('LBRACE')) {
        while (peek().kind !== 'RBRACE' && peek().kind !== 'EOF') {
          const keyTok = expectIdentOrKeywordName('nama konstanta DEFINISI');
          if (!matchKind('EQUALS')) {
            reportSyntax('UDG-P017', `Diharapkan "=" setelah nama konstanta "${keyTok.lexeme}".`, peek().span);
          }
          const rawVal = parseNilaiEkspresi(`konstanta ${keyTok.lexeme}`);
          const resolvedVal = resolveNilai(rawVal);
          definisiList.push({
            nama: keyTok.lexeme,
            nilai: resolvedVal,
            span: keyTok.span
          });
          definisiMap.set(keyTok.lexeme, resolvedVal);
          skipOptionalPunctuation();
        }
        if (!matchKind('RBRACE')) {
          reportSyntax('UDG-P018', 'Blok DEFINISI tidak ditutup dengan "}".', peek().span);
        }
      } else {
        reportSyntax('UDG-P019', 'Blok DEFINISI harus dibuka dengan "{".', peek().span);
        sinkronKeTopLevel();
      }
      continue;
    }

    if (matchKeyword('KEADAAN_AWAL')) {
      const kTok = expectIdentOrKeywordName('KEADAAN_AWAL');
      keadaanAwal = kTok.lexeme;
      keadaanAwalSpan = kTok.span;
      if (!daftarKeadaan.includes(kTok.lexeme)) {
        daftarKeadaan.push(kTok.lexeme);
      }
      skipOptionalPunctuation();
      continue;
    }

    if (matchKeyword('KEADAAN')) {
      do {
        const sTok = expectIdentOrKeywordName('daftar KEADAAN');
        if (!daftarKeadaan.includes(sTok.lexeme)) {
          daftarKeadaan.push(sTok.lexeme);
        }
      } while (matchKind('COMMA'));
      skipOptionalPunctuation();
      continue;
    }

    if (matchKeyword('KEADAAN_AKHIR')) {
      do {
        const sTok = expectIdentOrKeywordName('daftar KEADAAN_AKHIR');
        if (!keadaanAkhir.includes(sTok.lexeme)) {
          keadaanAkhir.push(sTok.lexeme);
        }
        if (!daftarKeadaan.includes(sTok.lexeme)) {
          daftarKeadaan.push(sTok.lexeme);
        }
      } while (matchKind('COMMA'));
      skipOptionalPunctuation();
      continue;
    }

    if (matchKeyword('KETENTUAN_KHUSUS')) {
      const startSpan = peek(-1).span;
      let masaPercobaanHari: number | undefined;
      let masaPercobaanSpan: Span | undefined;
      let kompensasiAkhirAda: boolean | undefined;
      let kompensasiAkhirNominal: bigint | undefined;
      let kompensasiAkhirSpan: Span | undefined;
      let pemberitahuanPutusHari: number | undefined;
      let pemberitahuanPutusSpan: Span | undefined;

      if (matchKind('LBRACE')) {
        while (peek().kind !== 'RBRACE' && peek().kind !== 'EOF') {
          const kTok = expectIdentOrKeywordName('kunci KETENTUAN_KHUSUS');
          matchKind('COLON');
          const key = kTok.lexeme.toLowerCase();
          if (key === 'masa_percobaan') {
            if (matchKeyword('TIDAK_ADA')) {
              masaPercobaanHari = 0;
              masaPercobaanSpan = kTok.span;
            } else {
              const d = parseDurasi('masa_percobaan');
              masaPercobaanHari = d.totalHari;
              masaPercobaanSpan = d.span;
            }
          } else if (key === 'kompensasi_akhir') {
            if (matchKeyword('TIDAK_ADA')) {
              kompensasiAkhirAda = false;
              kompensasiAkhirSpan = peek(-1).span;
            } else if (matchKeyword('ADA')) {
              kompensasiAkhirAda = true;
              kompensasiAkhirSpan = peek(-1).span;
            } else {
              const expr = resolveNilai(parseNilaiEkspresi('kompensasi_akhir'));
              kompensasiAkhirSpan = expr.span;
              if (expr.jenis === 'RUPIAH') {
                kompensasiAkhirAda = expr.nilai > 0n;
                kompensasiAkhirNominal = expr.nilai;
              } else {
                kompensasiAkhirAda = true;
              }
            }
          } else if (key === 'pemberitahuan_putus_sepihak') {
            const d = parseDurasi('pemberitahuan_putus_sepihak');
            pemberitahuanPutusHari = d.totalHari;
            pemberitahuanPutusSpan = d.span;
          } else {
            // Consume arbitrary value gracefully
            if (matchKeyword('TIDAK_ADA') || matchKeyword('ADA')) {
              // consumed
            } else {
              parseNilaiEkspresi(key);
            }
          }
          skipOptionalPunctuation();
        }
        if (!matchKind('RBRACE')) {
          reportSyntax('UDG-P020', 'Blok KETENTUAN_KHUSUS tidak ditutup dengan "}".', peek().span);
        }
      }
      ketentuanKhusus = {
        masaPercobaanHari,
        masaPercobaanSpan,
        kompensasiAkhirAda,
        kompensasiAkhirNominal,
        kompensasiAkhirSpan,
        pemberitahuanPutusHari,
        pemberitahuanPutusSpan,
        span: startSpan
      };
      continue;
    }

    if (matchKeyword('BAGI_HASIL')) {
      const startSpan = peek(-1).span;
      const bhJudul = expectString('judul BAGI_HASIL') || 'Skema Bagi Hasil';
      const cabang: CabangBagiHasil[] = [];

      if (matchKind('LBRACE')) {
        while (peek().kind !== 'RBRACE' && peek().kind !== 'EOF') {
          if (matchKeyword('SAAT')) {
            const cSpan = peek(-1).span;
            let kondisi: 'UNTUNG' | 'RUGI' = 'UNTUNG';
            if (matchKeyword('UNTUNG')) {
              kondisi = 'UNTUNG';
            } else if (matchKeyword('RUGI')) {
              kondisi = 'RUGI';
            } else {
              reportSyntax(
                'UDG-P021',
                `Diharapkan "UNTUNG" atau "RUGI" setelah SAAT, ditemukan "${peek().lexeme}".`,
                peek().span
              );
              advance();
            }

            const porsiList: EntriPorsi[] = [];
            if (matchKind('LBRACE')) {
              while (peek().kind !== 'RBRACE' && peek().kind !== 'EOF') {
                const pTok = expectIdentOrKeywordName('nama penerima bagi hasil');
                matchKind('COLON');
                const valExpr = resolveNilai(parseNilaiEkspresi(`porsi ${pTok.lexeme}`));
                if (valExpr.jenis === 'PERSEN' || valExpr.jenis === 'PECAHAN') {
                  porsiList.push({
                    pihak: pTok.lexeme,
                    rasional: valExpr.rasional,
                    teksAsli: valExpr.teksAsli,
                    span: pTok.span
                  });
                } else {
                  reportSyntax(
                    'UDG-P022',
                    `Porsi bagi hasil untuk "${pTok.lexeme}" harus berupa persen (misal 45%) atau pecahan (misal 3/8).`,
                    valExpr.span
                  );
                }
                skipOptionalPunctuation();
              }
              if (!matchKind('RBRACE')) {
                reportSyntax('UDG-P023', 'Blok SAAT ... tidak ditutup dengan "}".', peek().span);
              }
            }
            cabang.push({ kondisi, porsi: porsiList, span: cSpan });
          } else {
            reportSyntax(
              'UDG-P024',
              `Token tak terduga "${peek().lexeme}" dalam BAGI_HASIL; diharapkan "SAAT UNTUNG" atau "SAAT RUGI".`,
              peek().span
            );
            advance();
          }
          skipOptionalPunctuation();
        }
        if (!matchKind('RBRACE')) {
          reportSyntax('UDG-P025', 'Blok BAGI_HASIL tidak ditutup dengan "}".', peek().span);
        }
      }

      bagiHasilList.push({ judul: bhJudul, cabang, span: startSpan });
      continue;
    }

    if (matchKeyword('PASAL')) {
      const pSpan = peek(-1).span;
      const nomorPasal = expectNumber('nomor PASAL').value;
      const judulPasal = expectString('judul PASAL') || `Pasal ${nomorPasal}`;
      expectKeyword('PADA', 'Contoh: PASAL 1 "Pembayaran" PADA MasaSewa { ... }');

      const padaKeadaan: string[] = [];
      const padaKeadaanSpans: Span[] = [];
      do {
        const sTok = expectIdentOrKeywordName('keadaan PASAL');
        padaKeadaan.push(sTok.lexeme);
        padaKeadaanSpans.push(sTok.span);
      } while (matchKind('COMMA'));

      const ayatList: Ayat[] = [];
      if (matchKind('LBRACE')) {
        while (peek().kind !== 'RBRACE' && peek().kind !== 'EOF') {
          if (matchKeyword('AYAT')) {
            const aSpan = peek(-1).span;
            const nomorAyat = expectNumber('nomor AYAT').value;
            matchKind('COLON');

            let setelah: string | undefined;
            let setelahSpan: Span | undefined;
            if (matchKeyword('SETELAH')) {
              const reqTok = expectIdentOrKeywordName('aksi prasyarat SETELAH');
              setelah = reqTok.lexeme;
              setelahSpan = reqTok.span;
            }

            let modalitas: Modalitas = 'WAJIB';
            if (matchKeyword('WAJIB')) modalitas = 'WAJIB';
            else if (matchKeyword('BERHAK')) modalitas = 'BERHAK';
            else if (matchKeyword('DILARANG')) modalitas = 'DILARANG';
            else {
              reportSyntax(
                'UDG-P026',
                `Diharapkan modalitas WAJIB, BERHAK, atau DILARANG pada Pasal ${nomorPasal} Ayat ${nomorAyat}.`,
                peek().span
              );
            }

            const pihakTok = expectIdentOrKeywordName('subjek pihak AYAT');
            let polaritas: PolaritasAksi = 'LAKUKAN';
            if (matchKeyword('LAKUKAN')) polaritas = 'LAKUKAN';
            else if (matchKeyword('TOLAK')) polaritas = 'TOLAK';
            else if (matchKeyword('TAHAN')) polaritas = 'TAHAN';
            else {
              reportSyntax(
                'UDG-P027',
                `Diharapkan kata kerja modalitas LAKUKAN, TOLAK, atau TAHAN setelah nama pihak "${pihakTok.lexeme}".`,
                peek().span
              );
            }

            const aksiTok = expectIdentOrKeywordName('nama aksi AYAT');
            let argumen: NilaiEkspresi | undefined;
            if (matchKind('LPAREN')) {
              argumen = resolveNilai(parseNilaiEkspresi(`argumen aksi ${aksiTok.lexeme}`));
              if (!matchKind('RPAREN')) {
                reportSyntax('UDG-P028', 'Tanda kurung ")" penutup argumen aksi belum ditulis.', peek().span);
              }
            }

            let mulaiHari = 0;
            let akhirHari = durasiKontrak ? durasiKontrak.totalHari : 365;
            let durasi: Durasi | undefined;
            let durasiAkhir: Durasi | undefined;

            if (matchKeyword('DALAM')) {
              durasi = parseDurasi('batas waktu DALAM');
              mulaiHari = 0;
              akhirHari = durasi.totalHari;
            } else if (matchKeyword('RENTANG')) {
              durasi = parseDurasi('awal RENTANG');
              expectKeyword('SAMPAI', 'Contoh: RENTANG 1 hari SAMPAI 14 hari');
              durasiAkhir = parseDurasi('akhir RENTANG');
              mulaiHari = durasi.totalHari;
              akhirHari = durasiAkhir.totalHari;
              if (akhirHari < mulaiHari) {
                reportSyntax(
                  'UDG-P029',
                  `Rentang waktu terbalik (${mulaiHari} hari sampai ${akhirHari} hari).`,
                  durasiAkhir.span
                );
              }
            }

            let narasi: string | undefined;
            if (matchKeyword('NARASI')) {
              narasi = expectString('NARASI ayat');
            }

            let menuju: string | undefined;
            let menujuSpan: Span | undefined;
            if (matchKeyword('MENUJU')) {
              const mTok = expectIdentOrKeywordName('keadaan tujuan MENUJU');
              menuju = mTok.lexeme;
              menujuSpan = mTok.span;
            }

            let sanksi: SanksiPelanggaran | undefined;
            if (matchKeyword('APABILA')) {
              const sanksiSpan = peek(-1).span;
              expectKeyword('DILANGGAR', 'Gunakan pasangan kata kunci: APABILA DILANGGAR:');
              matchKind('COLON');

              let denda: NilaiEkspresi | undefined;
              let dendaPerSatuan: SatuanWaktu | undefined;
              let dendaMaksimum: NilaiEkspresi | undefined;
              let kompensasi: NilaiEkspresi | undefined;
              let tenggang: Durasi | undefined;
              let sanksiMenuju: string | undefined;
              let catatan: string | undefined;

              while (
                peek().kind !== 'RBRACE' &&
                peek().kind !== 'EOF' &&
                !isKeyword('AYAT')
              ) {
                if (matchKeyword('DENDA')) {
                  denda = resolveNilai(parseNilaiEkspresi('DENDA'));
                  if (matchKeyword('PER')) {
                    const satTok = expectIdentOrKeywordName('satuan waktu PER denda');
                    const lower = satTok.lexeme.toLowerCase();
                    if (SATUAN_SAH.has(lower)) {
                      dendaPerSatuan = lower as SatuanWaktu;
                    } else {
                      reportSyntax('UDG-P030', `Satuan denda "${satTok.lexeme}" harus hari/minggu/bulan/tahun.`, satTok.span);
                    }
                  }
                  if (matchKeyword('MAKSIMUM')) {
                    dendaMaksimum = resolveNilai(parseNilaiEkspresi('MAKSIMUM denda'));
                  }
                } else if (matchKeyword('KOMPENSASI')) {
                  kompensasi = resolveNilai(parseNilaiEkspresi('KOMPENSASI'));
                } else if (matchKeyword('TENGGANG')) {
                  tenggang = parseDurasi('TENGGANG');
                } else if (matchKeyword('MENUJU')) {
                  sanksiMenuju = expectIdentOrKeywordName('keadaan tujuan sanksi').lexeme;
                } else if (matchKeyword('CATATAN')) {
                  catatan = expectString('CATATAN sanksi');
                } else {
                  reportSyntax(
                    'UDG-P031',
                    `Token "${peek().lexeme}" tidak dikenali dalam blok APABILA DILANGGAR.`,
                    peek().span
                  );
                  advance();
                }
                skipOptionalPunctuation();
              }

              sanksi = {
                denda,
                dendaPerSatuan,
                dendaMaksimum,
                kompensasi,
                tenggang,
                menuju: sanksiMenuju,
                catatan,
                span: sanksiSpan
              };
            }

            ayatList.push({
              nomor: nomorAyat,
              setelah,
              setelahSpan,
              modalitas,
              pihak: pihakTok.lexeme,
              pihakSpan: pihakTok.span,
              polaritas,
              aksi: aksiTok.lexeme,
              argumen,
              mulaiHari,
              akhirHari,
              durasi,
              durasiAkhir,
              narasi,
              menuju,
              menujuSpan,
              sanksi,
              span: aSpan
            });
          } else {
            reportSyntax(
              'UDG-P032',
              `Diharapkan deklarasi "AYAT <angka>:" dalam Pasal ${nomorPasal}, ditemukan "${peek().lexeme}".`,
              peek().span
            );
            advance();
          }
          skipOptionalPunctuation();
        }
        if (!matchKind('RBRACE')) {
          reportSyntax('UDG-P033', `Blok Pasal ${nomorPasal} tidak ditutup dengan "}".`, peek().span);
        }
      } else {
        reportSyntax('UDG-P034', `Blok Pasal ${nomorPasal} harus dibuka dengan "{".`, peek().span);
        sinkronKeTopLevel();
      }

      pasalList.push({
        nomor: nomorPasal,
        judul: judulPasal,
        padaKeadaan,
        padaKeadaanSpans,
        ayat: ayatList,
        span: pSpan
      });
      continue;
    }

    // Unexpected top-level token -> recover
    reportSyntax(
      'UDG-P035',
      `Deklarasi tingkat atas tidak dikenal: "${peek().lexeme}".`,
      peek().span,
      'Gunakan PIHAK, DEFINISI, KEADAAN_AWAL, KEADAAN, KETENTUAN_KHUSUS, BAGI_HASIL, atau PASAL.'
    );
    advance();
    sinkronKeTopLevel();
  }

  // Referential integrity checks
  const pihakIds = new Set(pihakList.map((p) => p.id));
  const keadaanIds = new Set(daftarKeadaan);

  if (!keadaanAwal) {
    if (daftarKeadaan.length > 0) {
      keadaanAwal = daftarKeadaan[0]!;
    } else {
      reportSyntax(
        'UDG-P036',
        'Kontrak belum mendeklarasikan KEADAAN_AWAL.',
        { baris: 1, kolom: 1, awal: 0, akhir: 0 },
        'Tambahkan: KEADAAN_AWAL Aktif'
      );
      keadaanAwal = 'Aktif';
      daftarKeadaan.push('Aktif');
      keadaanIds.add('Aktif');
    }
  }

  for (const p of pasalList) {
    for (let idx = 0; idx < p.padaKeadaan.length; idx++) {
      const kName = p.padaKeadaan[idx]!;
      if (!keadaanIds.has(kName)) {
        reportSyntax(
          'UDG-P037',
          `Keadaan "${kName}" pada Pasal ${p.nomor} belum dideklarasikan di KEADAAN.`,
          p.padaKeadaanSpans[idx] ?? p.span,
          `Tambahkan "${kName}" ke daftar KEADAAN.`
        );
      }
    }
    for (const a of p.ayat) {
      if (!pihakIds.has(a.pihak)) {
        reportSyntax(
          'UDG-P038',
          `Pihak "${a.pihak}" pada Pasal ${p.nomor} Ayat ${a.nomor} belum dideklarasikan di blok PIHAK.`,
          a.pihakSpan,
          `Deklarasikan PIHAK ${a.pihak} SEBAGAI "..." { ... }.`
        );
      }
      if (a.menuju && !keadaanIds.has(a.menuju)) {
        reportSyntax(
          'UDG-P039',
          `Keadaan tujuan "${a.menuju}" pada Pasal ${p.nomor} Ayat ${a.nomor} belum dideklarasikan.`,
          a.menujuSpan ?? a.span,
          `Tambahkan "${a.menuju}" ke daftar KEADAAN.`
        );
      }
      if (a.sanksi?.menuju && !keadaanIds.has(a.sanksi.menuju)) {
        reportSyntax(
          'UDG-P040',
          `Keadaan pelanggaran "${a.sanksi.menuju}" pada Pasal ${p.nomor} Ayat ${a.nomor} belum dideklarasikan.`,
          a.sanksi.span,
          `Tambahkan "${a.sanksi.menuju}" ke daftar KEADAAN.`
        );
      }
    }
  }

  const kontrak: DokumenKontrak = {
    judul,
    nomor,
    tanggal,
    tanggalSpan,
    tempat,
    rezim,
    durasiKontrak,
    pihak: pihakList,
    definisi: definisiList,
    keadaanAwal,
    keadaanAwalSpan,
    daftarKeadaan,
    keadaanAkhir,
    ketentuanKhusus,
    bagiHasil: bagiHasilList,
    pasal: pasalList
  };

  return { kontrak, diagnostik };
}
