import type { DokumenKontrak, LaporanVerifikasi } from '../ast.js';
import { escapeHtml } from './legal-doc.js';

interface EdgeSvg {
  readonly dari: string;
  readonly ke: string;
  readonly label: string;
  readonly jenis: 'SAH' | 'SANKSI';
}

export function bangunGrafSVG(
  kontrak: DokumenKontrak,
  laporan: LaporanVerifikasi,
  keadaanAktif?: string
): string {
  const states = kontrak.daftarKeadaan.length > 0 ? kontrak.daftarKeadaan : ['Aktif'];

  // Hitung kedalaman BFS dari KEADAAN_AWAL untuk tata letak berlapis
  const depthMap = new Map<string, number>();
  const adj = new Map<string, string[]>();
  const edges: EdgeSvg[] = [];

  for (const s of states) {
    adj.set(s, []);
  }

  for (const p of kontrak.pasal) {
    for (const src of p.padaKeadaan) {
      for (const a of p.ayat) {
        if (a.menuju) {
          adj.get(src)?.push(a.menuju);
          edges.push({
            dari: src,
            ke: a.menuju,
            label: `P${p.nomor}.${a.nomor} ${a.aksi}`,
            jenis: 'SAH'
          });
        }
        if (a.sanksi?.menuju) {
          adj.get(src)?.push(a.sanksi.menuju);
          edges.push({
            dari: src,
            ke: a.sanksi.menuju,
            label: `P${p.nomor}.${a.nomor} Lalai`,
            jenis: 'SANKSI'
          });
        }
      }
    }
  }

  const queue: string[] = [];
  if (kontrak.keadaanAwal) {
    depthMap.set(kontrak.keadaanAwal, 0);
    queue.push(kontrak.keadaanAwal);
  }
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const d = depthMap.get(cur) ?? 0;
    for (const next of adj.get(cur) ?? []) {
      if (!depthMap.has(next)) {
        depthMap.set(next, d + 1);
        queue.push(next);
      }
    }
  }

  // Assign orphan states to last layer
  let maxDepth = 0;
  for (const d of depthMap.values()) {
    if (d > maxDepth) maxDepth = d;
  }
  for (const s of states) {
    if (!depthMap.has(s)) {
      depthMap.set(s, maxDepth + 1);
    }
  }

  const layers = new Map<number, string[]>();
  for (const s of states) {
    const d = depthMap.get(s) ?? 0;
    const arr = layers.get(d) ?? [];
    arr.push(s);
    layers.set(d, arr);
  }

  const nodeW = 192;
  const nodeH = 48;
  const colGap = 250;
  const rowGap = 96;
  const padX = 36;
  const padY = 44;

  const totalCols = Math.max(1, ...[...layers.keys()].map((k) => k + 1));
  const maxRows = Math.max(1, ...[...layers.values()].map((v) => v.length));

  const width = Math.max(540, padX * 2 + (totalCols - 1) * colGap + nodeW);
  const height = Math.max(260, padY * 2 + (maxRows - 1) * rowGap + nodeH + 24);

  const posMap = new Map<string, { x: number; y: number }>();
  for (const [col, list] of layers.entries()) {
    const colHeight = (list.length - 1) * rowGap + nodeH;
    const startY = (height - colHeight) / 2;
    list.forEach((s, rowIdx) => {
      posMap.set(s, {
        x: padX + col * colGap,
        y: startY + rowIdx * rowGap
      });
    });
  }

  const unreachableSet = new Set(laporan.keadaanTakTerjangkau);

  const edgeSvgList: string[] = [];
  const pairCounter = new Map<string, number>();

  for (const e of edges) {
    const p1 = posMap.get(e.dari);
    const p2 = posMap.get(e.ke);
    if (!p1 || !p2) continue;

    const pairKey = `${e.dari}->${e.ke}`;
    const count = pairCounter.get(pairKey) ?? 0;
    pairCounter.set(pairKey, count + 1);

    const stroke = e.jenis === 'SAH' ? '#191816' : '#9E1B16';
    const dash = e.jenis === 'SANKSI' ? 'stroke-dasharray="5 4"' : '';
    const marker = e.jenis === 'SAH' ? 'url(#panah-sah)' : 'url(#panah-sanksi)';

    if (e.dari === e.ke) {
      // Self loop
      const cx = p1.x + nodeW / 2;
      const top = p1.y;
      const offset = count * 12;
      const pathD = `M ${cx - 26} ${top} C ${cx - 32} ${top - 38 - offset}, ${cx + 32} ${top - 38 - offset}, ${cx + 26} ${top}`;
      edgeSvgList.push(`<path d="${pathD}" fill="none" stroke="${stroke}" stroke-width="1.4" ${dash} marker-end="${marker}" />`);
      edgeSvgList.push(`<text x="${cx}" y="${top - 32 - offset}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" fill="${stroke}">${escapeHtml(e.label)}</text>`);
      continue;
    }

    const x1 = p1.x + nodeW;
    const y1 = p1.y + nodeH / 2;
    const x2 = p2.x;
    const y2 = p2.y + nodeH / 2;

    const curveLift = (count === 0 ? -1 : 1) * (18 + count * 14);
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2 + curveLift;

    const pathD = `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;
    edgeSvgList.push(`<path d="${pathD}" fill="none" stroke="${stroke}" stroke-width="1.4" ${dash} marker-end="${marker}" />`);
    edgeSvgList.push(`<rect x="${mx - 58}" y="${my - 9}" width="116" height="16" fill="#F8F5EC" />`);
    edgeSvgList.push(`<text x="${mx}" y="${my + 3}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" fill="${stroke}">${escapeHtml(e.label)}</text>`);
  }

  const nodeSvgList: string[] = [];
  for (const s of states) {
    const p = posMap.get(s)!;
    const isStart = s === kontrak.keadaanAwal;
    const isEnd = kontrak.keadaanAkhir.includes(s);
    const isActive = keadaanAktif === s;
    const isUnreachable = unreachableSet.has(s);

    let fill = '#FFFFFF';
    let stroke = '#191816';
    let strokeW = isStart || isEnd ? '2.2' : '1.2';
    let badge = isStart ? 'AWAL' : isEnd ? 'AKHIR' : '';

    if (isUnreachable) {
      fill = '#F4E4E2';
      stroke = '#9E1B16';
      badge = 'TERISOLASI';
    }
    if (isActive) {
      fill = '#EFEAD8';
      stroke = '#1A5C38';
      strokeW = '2.5';
      badge = 'AKTIF';
    }

    nodeSvgList.push(`<rect x="${p.x}" y="${p.y}" width="${nodeW}" height="${nodeH}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}" />`);
    nodeSvgList.push(`<text x="${p.x + nodeW / 2}" y="${p.y + (badge ? 23 : 29)}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="600" font-size="12" fill="#191816">${escapeHtml(s)}</text>`);
    if (badge) {
      nodeSvgList.push(`<text x="${p.x + nodeW / 2}" y="${p.y + 39}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="9" letter-spacing="0.08em" fill="${stroke}">${badge}</text>`);
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Diagram Keadaan Kontrak ${escapeHtml(kontrak.judul)}">
  <defs>
    <marker id="panah-sah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#191816" />
    </marker>
    <marker id="panah-sanksi" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#9E1B16" />
    </marker>
  </defs>
  <rect width="${width}" height="${height}" fill="#F8F5EC" />
  ${edgeSvgList.join('\n  ')}
  ${nodeSvgList.join('\n  ')}
</svg>`;
}
