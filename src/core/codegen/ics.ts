import type { DokumenKontrak } from '../ast.js';
import { parseTanggalIso } from '../terbilang.js';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatIcsDate(utc: Date): string {
  return `${utc.getUTCFullYear()}${pad2(utc.getUTCMonth() + 1)}${pad2(utc.getUTCDate())}`;
}

function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function bangunKalenderICS(kontrak: DokumenKontrak, sha256: string): string {
  const base = parseTanggalIso(kontrak.tanggal)?.utcDate ?? new Date(Date.UTC(2026, 0, 1));
  const dtStamp = formatIcsDate(base) + 'T080000Z';

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Ilmialfa//UNDANG Formal Contract Compiler//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(kontrak.judul)}`
  ];

  for (const p of kontrak.pasal) {
    for (const a of p.ayat) {
      if (a.modalitas !== 'WAJIB' && !a.durasi) {
        continue;
      }
      const eventDate = new Date(base.getTime() + a.akhirHari * 86_400_000);
      const nextDay = new Date(eventDate.getTime() + 86_400_000);
      const summary = `[Pasal ${p.nomor}:${a.nomor}] ${a.pihak} ${a.modalitas} ${a.aksi}`;
      const desc = a.narasi
        ? a.narasi
        : `Keadaan: ${p.padaKeadaan.join(', ')}. Tenggat hari ke-${a.akhirHari} sejak tanggal perjanjian.`;

      lines.push('BEGIN:VEVENT');
      lines.push(`UID:undang-${sha256.slice(0, 12)}-p${p.nomor}-a${a.nomor}@ilmialfa.github.io`);
      lines.push(`DTSTAMP:${dtStamp}`);
      lines.push(`DTSTART;VALUE=DATE:${formatIcsDate(eventDate)}`);
      lines.push(`DTEND;VALUE=DATE:${formatIcsDate(nextDay)}`);
      lines.push(`SUMMARY:${escapeIcsText(summary)}`);
      lines.push(`DESCRIPTION:${escapeIcsText(desc)}`);
      lines.push('END:VEVENT');
    }
  }

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}
