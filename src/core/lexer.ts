import type { Diagnostik, Span, Token, TokenKind } from './ast.js';

export const KATA_KUNCI = new Set<string>([
  'PERJANJIAN',
  'NOMOR',
  'TANGGAL',
  'TEMPAT',
  'REZIM',
  'DURASI',
  'PIHAK',
  'SEBAGAI',
  'DEFINISI',
  'KEADAAN_AWAL',
  'KEADAAN',
  'KEADAAN_AKHIR',
  'KETENTUAN_KHUSUS',
  'BAGI_HASIL',
  'SAAT',
  'UNTUNG',
  'RUGI',
  'PASAL',
  'PADA',
  'AYAT',
  'SETELAH',
  'WAJIB',
  'BERHAK',
  'DILARANG',
  'LAKUKAN',
  'TOLAK',
  'TAHAN',
  'DALAM',
  'RENTANG',
  'SAMPAI',
  'NARASI',
  'MENUJU',
  'APABILA',
  'DILANGGAR',
  'DENDA',
  'PER',
  'MAKSIMUM',
  'KOMPENSASI',
  'TENGGANG',
  'CATATAN',
  'TIDAK_ADA',
  'ADA'
]);

export interface HasilLeksikal {
  readonly tokens: readonly Token[];
  readonly diagnostik: readonly Diagnostik[];
}

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

function isIdentStart(ch: string): boolean {
  return (
    (ch >= 'a' && ch <= 'z') ||
    (ch >= 'A' && ch <= 'Z') ||
    ch === '_'
  );
}

function isIdentPart(ch: string): boolean {
  return isIdentStart(ch) || isDigit(ch);
}

export function tokenize(source: string): HasilLeksikal {
  const tokens: Token[] = [];
  const diagnostik: Diagnostik[] = [];

  let i = 0;
  let baris = 1;
  let kolom = 1;
  const len = source.length;

  const advance = (count = 1): void => {
    for (let step = 0; step < count && i < len; step++) {
      if (source[i] === '\n') {
        baris++;
        kolom = 1;
      } else {
        kolom++;
      }
      i++;
    }
  };

  const makeSpan = (awal: number, startBaris: number, startKolom: number): Span => ({
    baris: startBaris,
    kolom: startKolom,
    awal,
    akhir: i
  });

  while (i < len) {
    const ch = source[i]!;

    // Whitespace
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      advance();
      continue;
    }

    // Line comment //
    if (ch === '/' && source[i + 1] === '/') {
      while (i < len && source[i] !== '\n') {
        advance();
      }
      continue;
    }

    // Block comment /* ... */
    if (ch === '/' && source[i + 1] === '*') {
      const startPos = i;
      const startBaris = baris;
      const startKolom = kolom;
      advance(2);
      let closed = false;
      while (i < len) {
        if (source[i] === '*' && source[i + 1] === '/') {
          advance(2);
          closed = true;
          break;
        }
        advance();
      }
      if (!closed) {
        diagnostik.push({
          kode: 'UDG-L001',
          tingkat: 'GALAT_SINTAKS',
          kategori: 'Leksikal',
          pesan: 'Komentar blok /* ... */ tidak ditutup hingga akhir berkas.',
          span: makeSpan(startPos, startBaris, startKolom),
          saranPerbaikan: 'Tambahkan penutup */ pada akhir komentar.'
        });
      }
      continue;
    }

    const startPos = i;
    const startBaris = baris;
    const startKolom = kolom;

    // Single-char punctuation
    const singleMap: Record<string, TokenKind> = {
      '{': 'LBRACE',
      '}': 'RBRACE',
      '(': 'LPAREN',
      ')': 'RPAREN',
      ':': 'COLON',
      ',': 'COMMA',
      ';': 'SEMICOLON',
      '=': 'EQUALS',
      '/': 'SLASH'
    };

    const mapped = singleMap[ch];
    if (mapped) {
      advance();
      tokens.push({
        kind: mapped,
        lexeme: ch,
        span: makeSpan(startPos, startBaris, startKolom)
      });
      continue;
    }

    // String literal "..."
    if (ch === '"') {
      advance();
      let value = '';
      let closed = false;
      while (i < len) {
        const c = source[i]!;
        if (c === '"') {
          advance();
          closed = true;
          break;
        }
        if (c === '\\' && i + 1 < len) {
          const next = source[i + 1]!;
          if (next === 'n') {
            value += '\n';
          } else if (next === 't') {
            value += '\t';
          } else {
            value += next;
          }
          advance(2);
          continue;
        }
        if (c === '\n') {
          break;
        }
        value += c;
        advance();
      }
      if (!closed) {
        diagnostik.push({
          kode: 'UDG-L002',
          tingkat: 'GALAT_SINTAKS',
          kategori: 'Leksikal',
          pesan: 'Teks tanda kutip "..." belum ditutup pada baris ini.',
          span: makeSpan(startPos, startBaris, startKolom),
          saranPerbaikan: 'Tutup string dengan tanda kutip ganda ".'
        });
      }
      tokens.push({
        kind: 'STRING',
        lexeme: value,
        span: makeSpan(startPos, startBaris, startKolom)
      });
      continue;
    }

    // Rupiah literal: Rp 120_000_000 or Rp120.000.000
    if (
      ch === 'R' &&
      source[i + 1] === 'p' &&
      !isIdentPart(source[i + 2] ?? '')
    ) {
      let look = i + 2;
      while (look < len && (source[look] === ' ' || source[look] === '\t')) {
        look++;
      }
      if (look < len && isDigit(source[look]!)) {
        advance(look - i);
        let digits = '';
        while (i < len) {
          const c = source[i]!;
          if (isDigit(c)) {
            digits += c;
            advance();
          } else if ((c === '_' || c === '.') && isDigit(source[i + 1] ?? '')) {
            advance();
          } else {
            break;
          }
        }
        tokens.push({
          kind: 'RUPIAH',
          lexeme: digits,
          span: makeSpan(startPos, startBaris, startKolom)
        });
        continue;
      }
    }

    // Date YYYY-MM-DD or Number or Percent
    if (isDigit(ch)) {
      const slice10 = source.slice(i, i + 10);
      if (
        /^\d{4}-\d{2}-\d{2}$/.test(slice10) &&
        !isDigit(source[i + 10] ?? '') &&
        source[i + 10] !== '%'
      ) {
        advance(10);
        tokens.push({
          kind: 'DATE',
          lexeme: slice10,
          span: makeSpan(startPos, startBaris, startKolom)
        });
        continue;
      }

      let rawNum = '';
      let hasDecimal = false;
      while (i < len) {
        const c = source[i]!;
        if (isDigit(c)) {
          rawNum += c;
          advance();
        } else if (c === '_' && isDigit(source[i + 1] ?? '')) {
          advance();
        } else if ((c === '.' || c === ',') && !hasDecimal && isDigit(source[i + 1] ?? '')) {
          // Only treat dot/comma inside number as decimal when followed by % later or < 3 digits,
          // unless followed by 3 digits and not percent -> keep simple: allow decimal only if followed by % soon
          const rest = source.slice(i);
          if (/^[.,]\d+%/.test(rest)) {
            hasDecimal = true;
            rawNum += '.';
            advance();
          } else {
            break;
          }
        } else {
          break;
        }
      }

      if (source[i] === '%') {
        advance();
        tokens.push({
          kind: 'PERCENT',
          lexeme: `${rawNum}%`,
          span: makeSpan(startPos, startBaris, startKolom)
        });
        continue;
      }

      tokens.push({
        kind: 'NUMBER',
        lexeme: rawNum,
        span: makeSpan(startPos, startBaris, startKolom)
      });
      continue;
    }

    // Identifiers and Keywords
    if (isIdentStart(ch)) {
      let ident = '';
      while (i < len && isIdentPart(source[i]!)) {
        ident += source[i]!;
        advance();
      }
      const kind: TokenKind = KATA_KUNCI.has(ident) ? 'KEYWORD' : 'IDENT';
      tokens.push({
        kind,
        lexeme: ident,
        span: makeSpan(startPos, startBaris, startKolom)
      });
      continue;
    }

    // Unknown character
    advance();
    diagnostik.push({
      kode: 'UDG-L003',
      tingkat: 'GALAT_SINTAKS',
      kategori: 'Leksikal',
      pesan: `Karakter tidak dikenali: "${ch}".`,
      span: makeSpan(startPos, startBaris, startKolom),
      saranPerbaikan: 'Hapus karakter asing ini atau apit dalam tanda kutip jika merupakan teks.'
    });
    tokens.push({
      kind: 'UNKNOWN',
      lexeme: ch,
      span: makeSpan(startPos, startBaris, startKolom)
    });
  }

  tokens.push({
    kind: 'EOF',
    lexeme: '',
    span: { baris, kolom, awal: i, akhir: i }
  });

  return { tokens, diagnostik };
}
