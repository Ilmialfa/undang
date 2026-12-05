import {
  bangunAktaDokumenHtmlUtuh,
  bangunAktaFragmentHtml,
  bangunAktaMarkdown,
  bangunGrafSVG,
  bangunKalenderICS,
  escapeHtml,
  formatKodeUndang,
  formatRupiah,
  kompilasiDanPeriksa,
  rationalToPercentString,
  simulasikanKontrak,
  type HasilKompilasi,
  type KejadianSimulasi
} from '../core/index.js';
import { PRESET_KONTRAK, type PresetKontrak } from '../presets/index.js';
import { decodeKodeDariHash, encodeKodeKeHash } from './url-state.js';

const STORAGE_KEY = 'undang_draft_sumber_v1';

const elPresetSelect = document.getElementById('preset-select') as HTMLSelectElement;
const elEditor = document.getElementById('code-editor') as HTMLTextAreaElement;
const elLineNumbers = document.getElementById('line-numbers') as HTMLPreElement;
const elCursorMeta = document.getElementById('cursor-meta') as HTMLSpanElement;
const elCompileMetrics = document.getElementById('compile-metrics') as HTMLSpanElement;
const elPresetNote = document.getElementById('preset-note') as HTMLSpanElement;
const elStatusSeal = document.getElementById('status-seal') as HTMLSpanElement;
const elStatusSummary = document.getElementById('status-summary') as HTMLSpanElement;
const elBtnFormat = document.getElementById('btn-format') as HTMLButtonElement;
const elBtnFix = document.getElementById('btn-fix') as HTMLButtonElement;
const elBtnShare = document.getElementById('btn-share') as HTMLButtonElement;

const elVerdictBanner = document.getElementById('verdict-banner') as HTMLDivElement;
const elDiagnosticsList = document.getElementById('diagnostics-list') as HTMLDivElement;
const elPartyMatrix = document.getElementById('party-matrix') as HTMLDivElement;
const elProfitAuditSection = document.getElementById('profit-audit-section') as HTMLElement;
const elProfitAudit = document.getElementById('profit-audit') as HTMLDivElement;

const elAktaPreview = document.getElementById('akta-preview') as HTMLDivElement;
const elPrintRoot = document.getElementById('print-root') as HTMLDivElement;
const elBtnPrintAkta = document.getElementById('btn-print-akta') as HTMLButtonElement;
const elBtnDownloadHtml = document.getElementById('btn-download-html') as HTMLButtonElement;
const elBtnDownloadMd = document.getElementById('btn-download-md') as HTMLButtonElement;

const elSimCurrentState = document.getElementById('sim-current-state') as HTMLElement;
const elSvgGraphHost = document.getElementById('svg-graph-host') as HTMLDivElement;
const elSimAvailableActions = document.getElementById('sim-available-actions') as HTMLDivElement;
const elSimProfitSection = document.getElementById('sim-profit-section') as HTMLElement;
const elSimProfitCond = document.getElementById('sim-profit-cond') as HTMLSelectElement;
const elSimProfitAmount = document.getElementById('sim-profit-amount') as HTMLInputElement;
const elSimProfitResult = document.getElementById('sim-profit-result') as HTMLDivElement;
const elSimLedgerSummary = document.getElementById('sim-ledger-summary') as HTMLDivElement;
const elSimLogList = document.getElementById('sim-log-list') as HTMLOListElement;
const elBtnSimReset = document.getElementById('btn-sim-reset') as HTMLButtonElement;
const elBtnDownloadIcs = document.getElementById('btn-download-ics') as HTMLButtonElement;
const elBtnDownloadSvg = document.getElementById('btn-download-svg') as HTMLButtonElement;

const elWorkbench = document.querySelector('.workbench') as HTMLElement;

let currentPreset: PresetKontrak = PRESET_KONTRAK[0]!;
let lastCompilation: HasilKompilasi | null = null;
let simEvents: KejadianSimulasi[] = [];

function unduhBerkas(nama: string, isi: string, mime: string): void {
  const blob = new Blob([isi], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function perbaruiNomorBaris(): void {
  const count = elEditor.value.split('\n').length;
  const nums: string[] = [];
  for (let i = 1; i <= count; i++) {
    nums.push(String(i));
  }
  elLineNumbers.textContent = nums.join('\n');
}

function perbaruiPosisiKursor(): void {
  const before = elEditor.value.slice(0, elEditor.selectionStart);
  const lines = before.split('\n');
  const baris = lines.length;
  const kolom = (lines[lines.length - 1]?.length ?? 0) + 1;
  elCursorMeta.textContent = `Baris ${baris}, Kolom ${kolom}`;
}

function lompatKeBaris(baris: number): void {
  const lines = elEditor.value.split('\n');
  const targetIdx = Math.max(0, Math.min(baris - 1, lines.length - 1));
  let offset = 0;
  for (let i = 0; i < targetIdx; i++) {
    offset += lines[i]!.length + 1;
  }
  const lineLen = lines[targetIdx]?.length ?? 0;
  elEditor.focus();
  elEditor.setSelectionRange(offset, offset + lineLen);
  const lineHeight = 13 * 1.6;
  elEditor.scrollTop = Math.max(0, targetIdx * lineHeight - 120);
  elLineNumbers.scrollTop = elEditor.scrollTop;
  perbaruiPosisiKursor();
}

function renderPutusan(hasil: HasilKompilasi): void {
  const { laporan, kontrak } = hasil;

  if (laporan.sahSecaraFormal) {
    elStatusSeal.textContent = 'SAH SECARA FORMAL';
    elStatusSeal.className = 'seal-tag sah';
    elStatusSummary.textContent = `0 cacat logika ditemukan pada "${kontrak.judul}". Seluruh ${laporan.keadaanTerjangkau.length} keadaan terjangkau.`;

    elVerdictBanner.className = 'verdict-banner sah';
    elVerdictBanner.innerHTML = `
      <h2 class="verdict-title">Perjanjian Lulus Verifikasi Model Logika Deontik</h2>
      <p class="verdict-desc">
        Tidak terdapat kontradiksi antar-pasal, kebuntuan prasyarat, kewajiban menggantung, denda tak terbatas, maupun ketidakseimbangan bagi hasil.
        ${laporan.jumlahPeringatanNorma > 0 ? `Terdapat ${laporan.jumlahPeringatanNorma} catatan peringatan norma untuk ditinjau.` : ''}
      </p>
    `;
  } else {
    elStatusSeal.textContent = `DITEMUKAN ${laporan.jumlahCacatLogika + laporan.jumlahGalatSintaks} CACAT`;
    elStatusSeal.className = 'seal-tag cacat';
    elStatusSummary.textContent = `${laporan.jumlahCacatLogika} cacat logika, ${laporan.jumlahGalatSintaks} galat sintaks, ${laporan.jumlahPeringatanNorma} peringatan norma.`;

    elVerdictBanner.className = 'verdict-banner cacat';
    elVerdictBanner.innerHTML = `
      <h2 class="verdict-title">Peringatan Formal: Perjanjian Mengandung Celah Logika atau Norma</h2>
      <p class="verdict-desc">
        Penandatanganan naskah ini berisiko menimbulkan sengketa karena pasal-pasal berikut gagal memenuhi pemeriksaan model formal.
      </p>
    `;
  }

  if (laporan.diagnostik.length === 0) {
    elDiagnosticsList.innerHTML =
      '<p style="color: var(--ink-secondary); margin: 0;">Seluruh pemeriksaan UDG-V001 hingga UDG-V007 lulus tanpa catatan pelanggaran.</p>';
  } else {
    elDiagnosticsList.innerHTML = laporan.diagnostik
      .map((d) => {
        const traceHtml =
          d.jejakSengketa && d.jejakSengketa.length > 0
            ? `<div class="diag-trace">
                <div class="diag-trace-title">Jalur Bukti Sengketa (Counterexample Trace)</div>
                <ol>
                  ${d.jejakSengketa
                    .map(
                      (s) =>
                        `<li><code>[${escapeHtml(s.keadaan)}]</code> <strong>${escapeHtml(s.tindakan)}</strong> — ${escapeHtml(s.keterangan)}</li>`
                    )
                    .join('')}
                </ol>
              </div>`
            : '';

        const saranHtml = d.saranPerbaikan
          ? `<p class="diag-fix"><strong>Saran Perbaikan:</strong> ${escapeHtml(d.saranPerbaikan)}</p>`
          : '';

        return `<article class="diag-item ${escapeHtml(d.tingkat)}">
          <div class="diag-head">
            <span class="diag-code">[${escapeHtml(d.kode)}] ${escapeHtml(d.kategori.toUpperCase())}</span>
            <button type="button" class="diag-loc-btn" data-line="${d.span.baris}">Lihat Baris ${d.span.baris}:${d.span.kolom}</button>
            ${d.pasalTerkait ? `<span class="diag-loc-btn">${escapeHtml(d.pasalTerkait)}</span>` : ''}
          </div>
          <p class="diag-msg">${escapeHtml(d.pesan)}</p>
          ${traceHtml}
          ${saranHtml}
        </article>`;
      })
      .join('');

    elDiagnosticsList.querySelectorAll<HTMLButtonElement>('button[data-line]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const line = Number(btn.dataset.line ?? '1');
        lompatKeBaris(line);
        elWorkbench.setAttribute('data-mobile-pane', 'editor');
      });
    });
  }

  // Matriks Kewajiban Pihak
  if (laporan.ringkasanPihak.length === 0) {
    elPartyMatrix.innerHTML = '<p>Belum ada pihak yang dideklarasikan.</p>';
  } else {
    elPartyMatrix.innerHTML = `
      <table class="legal-table">
        <thead>
          <tr>
            <th>Pihak</th>
            <th>Sebutan Hukum</th>
            <th>Kewajiban</th>
            <th>Berdenda</th>
            <th>Hak</th>
            <th>Larangan</th>
          </tr>
        </thead>
        <tbody>
          ${laporan.ringkasanPihak
            .map(
              (r) => `<tr>
                <td><code>${escapeHtml(r.id)}</code></td>
                <td>${escapeHtml(r.sebutan)}</td>
                <td class="num">${r.jumlahWajib}</td>
                <td class="num">${r.jumlahWajibBerdenda}</td>
                <td class="num">${r.jumlahBerhak}</td>
                <td class="num">${r.jumlahDilarang}</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  // Audit Bagi Hasil
  if (kontrak.bagiHasil.length > 0) {
    elProfitAuditSection.classList.remove('hidden');
    elProfitAudit.innerHTML = kontrak.bagiHasil
      .map((bh) => {
        const rows = bh.cabang
          .map((cab) => {
            const porsiList = cab.porsi
              .map((p) => `${escapeHtml(p.pihak)} (${escapeHtml(p.teksAsli)} = ${escapeHtml(rationalToPercentString(p.rasional))})`)
              .join(', ');
            return `<tr>
              <td><strong>Saat ${escapeHtml(cab.kondisi)}</strong></td>
              <td>${porsiList}</td>
            </tr>`;
          })
          .join('');
        return `<table class="legal-table">
          <thead>
            <tr>
              <th>Kondisi (${escapeHtml(bh.judul)})</th>
              <th>Distribusi Porsi</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>`;
      })
      .join('');
  } else {
    elProfitAuditSection.classList.add('hidden');
  }
}

function renderAkta(hasil: HasilKompilasi): void {
  const fragment = bangunAktaFragmentHtml(hasil.kontrak, hasil.laporan, hasil.sha256);
  elAktaPreview.innerHTML = fragment;
  elPrintRoot.innerHTML = fragment;
}

function renderSimulator(hasil: HasilKompilasi): void {
  const nominalRaw = BigInt(Math.max(0, Math.round(Number(elSimProfitAmount.value || '0'))));
  const kondisi = elSimProfitCond.value === 'RUGI' ? 'RUGI' : 'UNTUNG';

  const sim = simulasikanKontrak(
    hasil.kontrak,
    simEvents,
    hasil.kontrak.bagiHasil.length > 0 ? { kondisi, nominal: nominalRaw } : undefined
  );

  elSimCurrentState.textContent = sim.selesai
    ? `${sim.keadaanSekarang} (SELESAI)`
    : sim.keadaanSekarang;

  elSvgGraphHost.innerHTML = bangunGrafSVG(hasil.kontrak, hasil.laporan, sim.keadaanSekarang);

  if (sim.ayatTersedia.length === 0) {
    elSimAvailableActions.innerHTML =
      '<p style="margin:0; color:var(--ink-secondary);">Tidak ada transisi lanjutan dari keadaan ini. Kontrak mencapai titik akhir simulasi.</p>';
  } else {
    elSimAvailableActions.innerHTML = sim.ayatTersedia
      .map((item) => {
        const { pasal, ayat, prasyaratTerpenuhi, alasanTerkunci } = item;
        const disabledAttr = prasyaratTerpenuhi ? '' : 'disabled';
        const defaultLate = ayat.akhirHari + 4;
        return `<div class="sim-action-row ${prasyaratTerpenuhi ? '' : 'locked'}">
          <div>
            <div><strong>Pasal ${pasal.nomor} Ayat ${ayat.nomor}:</strong> <code>${escapeHtml(ayat.pihak)} ${escapeHtml(ayat.modalitas)} ${escapeHtml(ayat.polaritas)} ${escapeHtml(ayat.aksi)}</code></div>
            <div class="sim-action-meta">
              Batas waktu: hari ke-${ayat.akhirHari}${ayat.menuju ? ` → menuju ${escapeHtml(ayat.menuju)}` : ''}
              ${alasanTerkunci ? ` · <strong>Terkunci:</strong> ${escapeHtml(alasanTerkunci)}` : ''}
            </div>
          </div>
          <div class="sim-action-btns">
            <button type="button" class="btn-sim-ok" data-pasal="${pasal.nomor}" data-ayat="${ayat.nomor}" data-hari="${ayat.akhirHari}" ${disabledAttr}>Penuhi Tepat Waktu</button>
            <input type="number" class="sim-delay-input" value="${defaultLate}" min="${ayat.akhirHari + 1}" aria-label="Hari keterlambatan" ${disabledAttr} />
            <button type="button" class="btn-sim-fail" data-pasal="${pasal.nomor}" data-ayat="${ayat.nomor}" ${disabledAttr}>Simulasikan Lalai</button>
          </div>
        </div>`;
      })
      .join('');

    elSimAvailableActions.querySelectorAll<HTMLButtonElement>('.btn-sim-ok').forEach((btn) => {
      btn.addEventListener('click', () => {
        simEvents.push({
          pasalNomor: Number(btn.dataset.pasal),
          ayatNomor: Number(btn.dataset.ayat),
          jenis: 'PENUHI',
          hariPelaksanaan: Number(btn.dataset.hari)
        });
        if (lastCompilation) renderSimulator(lastCompilation);
      });
    });

    elSimAvailableActions.querySelectorAll<HTMLButtonElement>('.btn-sim-fail').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = btn.closest('.sim-action-row');
        const input = row?.querySelector('.sim-delay-input') as HTMLInputElement | null;
        const hari = Number(input?.value ?? '30');
        simEvents.push({
          pasalNomor: Number(btn.dataset.pasal),
          ayatNomor: Number(btn.dataset.ayat),
          jenis: 'LANGGAR',
          hariPelaksanaan: hari
        });
        if (lastCompilation) renderSimulator(lastCompilation);
      });
    });
  }

  // Pembagian hasil simulasi
  if (sim.pembagianHasil) {
    elSimProfitSection.classList.remove('hidden');
    elSimProfitResult.innerHTML = `
      <table class="legal-table">
        <thead>
          <tr>
            <th>Pihak / Pos</th>
            <th>Porsi</th>
            <th>Nominal (${escapeHtml(sim.pembagianHasil.kondisi)} ${escapeHtml(formatRupiah(sim.pembagianHasil.totalNominal))})</th>
          </tr>
        </thead>
        <tbody>
          ${sim.pembagianHasil.rincian
            .map(
              (r) => `<tr>
                <td>${escapeHtml(r.pihak)}</td>
                <td class="num">${escapeHtml(r.teksPorsi)}</td>
                <td class="num"><strong>${escapeHtml(formatRupiah(r.nominal))}</strong></td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  } else {
    elSimProfitSection.classList.add('hidden');
  }

  // Ringkasan denda & kompensasi per pihak
  const entries = hasil.kontrak.pihak.map((p) => ({
    id: p.id,
    sebutan: p.sebutan,
    denda: sim.dendaPerPihak[p.id] ?? 0n,
    kompensasi: sim.kompensasiPerPihak[p.id] ?? 0n
  }));
  elSimLedgerSummary.innerHTML = `
    <table class="legal-table">
      <thead>
        <tr>
          <th>Pihak</th>
          <th>Total Denda Terhitung</th>
          <th>Kompensasi</th>
        </tr>
      </thead>
      <tbody>
        ${entries
          .map(
            (e) => `<tr>
              <td><code>${escapeHtml(e.id)}</code> — ${escapeHtml(e.sebutan)}</td>
              <td class="num">${escapeHtml(formatRupiah(e.denda))}</td>
              <td class="num">${escapeHtml(formatRupiah(e.kompensasi))}</td>
            </tr>`
          )
          .join('')}
      </tbody>
    </table>
  `;

  if (sim.log.length === 0) {
    elSimLogList.innerHTML = '<li>Belum ada peristiwa simulasi. Klik salah satu aksi di atas.</li>';
  } else {
    elSimLogList.innerHTML = sim.log
      .map(
        (l) =>
          `<li><code>[${escapeHtml(l.keadaanSebelum)} → ${escapeHtml(l.keadaanSesudah)}]</code> ${escapeHtml(l.keterangan)}</li>`
      )
      .join('');
  }
}

function jalankanKompilasiLive(): void {
  const sumber = elEditor.value;
  perbaruiNomorBaris();

  try {
    localStorage.setItem(STORAGE_KEY, sumber);
  } catch {
    // Abaikan jika storage penuh
  }

  const hasil = kompilasiDanPeriksa(sumber);
  lastCompilation = hasil;
  elCompileMetrics.textContent = `${hasil.waktuKompilasiMs} ms · SHA-256 ${hasil.sha256.slice(0, 12)}…`;

  renderPutusan(hasil);
  renderAkta(hasil);
  renderSimulator(hasil);
}

function muatPreset(preset: PresetKontrak): void {
  currentPreset = preset;
  simEvents = [];
  elEditor.value = preset.kode;
  elPresetNote.textContent = preset.ringkasan;
  if (preset.kodePerbaikan) {
    elBtnFix.classList.remove('hidden');
  } else {
    elBtnFix.classList.add('hidden');
  }
  jalankanKompilasiLive();
}

function inisialisasiEvent(): void {
  // Isi pilihan preset
  for (const p of PRESET_KONTRAK) {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = `${p.judulSingkat}`;
    elPresetSelect.appendChild(opt);
  }

  elPresetSelect.addEventListener('change', () => {
    const found = PRESET_KONTRAK.find((p) => p.id === elPresetSelect.value);
    if (found) muatPreset(found);
  });

  elBtnFix.addEventListener('click', () => {
    if (currentPreset.kodePerbaikan) {
      simEvents = [];
      elEditor.value = currentPreset.kodePerbaikan;
      elPresetNote.textContent = 'Menampilkan versi perbaikan yang bebas cacat logika.';
      jalankanKompilasiLive();
    }
  });

  elBtnFormat.addEventListener('click', () => {
    elEditor.value = formatKodeUndang(elEditor.value);
    jalankanKompilasiLive();
  });

  elBtnShare.addEventListener('click', async () => {
    const hash = await encodeKodeKeHash(elEditor.value);
    window.history.replaceState(null, '', hash);
    const fullUrl = window.location.href;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(fullUrl);
      const old = elBtnShare.textContent;
      elBtnShare.textContent = 'Tautan Disalin ke Papan Klip';
      setTimeout(() => {
        elBtnShare.textContent = old;
      }, 2200);
    }
  });

  // Editor sinkronisasi scroll & tab 2 spasi
  elEditor.addEventListener('input', () => {
    simEvents = [];
    jalankanKompilasiLive();
  });
  elEditor.addEventListener('scroll', () => {
    elLineNumbers.scrollTop = elEditor.scrollTop;
  });
  elEditor.addEventListener('click', perbaruiPosisiKursor);
  elEditor.addEventListener('keyup', perbaruiPosisiKursor);
  elEditor.addEventListener('keydown', (ev) => {
    if (ev.key === 'Tab') {
      ev.preventDefault();
      const s = elEditor.selectionStart;
      const e = elEditor.selectionEnd;
      elEditor.value = elEditor.value.slice(0, s) + '  ' + elEditor.value.slice(e);
      elEditor.selectionStart = elEditor.selectionEnd = s + 2;
      jalankanKompilasiLive();
    } else if (ev.altKey && ev.shiftKey && ev.key.toLowerCase() === 'f') {
      ev.preventDefault();
      elEditor.value = formatKodeUndang(elEditor.value);
      jalankanKompilasiLive();
    }
  });

  // Tab switcher
  document.querySelectorAll<HTMLButtonElement>('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab!;
      document.querySelectorAll('.tab-btn').forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
      });
      document.querySelectorAll('.tab-panel').forEach((panel) => {
        panel.classList.toggle('active', panel.id === `tab-${target}`);
      });
    });
  });

  // Mobile pane switcher
  document.querySelectorAll<HTMLButtonElement>('.pane-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pane = btn.dataset.pane ?? 'editor';
      elWorkbench.setAttribute('data-mobile-pane', pane);
      document.querySelectorAll('.pane-btn').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
    });
  });

  // Akta export actions
  elBtnPrintAkta.addEventListener('click', () => {
    window.print();
  });

  elBtnDownloadHtml.addEventListener('click', () => {
    if (!lastCompilation) return;
    const html = bangunAktaDokumenHtmlUtuh(
      lastCompilation.kontrak,
      lastCompilation.laporan,
      lastCompilation.sha256
    );
    unduhBerkas('akta-perjanjian-undang.html', html, 'text/html;charset=utf-8');
  });

  elBtnDownloadMd.addEventListener('click', () => {
    if (!lastCompilation) return;
    const md = bangunAktaMarkdown(
      lastCompilation.kontrak,
      lastCompilation.laporan,
      lastCompilation.sha256
    );
    unduhBerkas('akta-perjanjian-undang.md', md, 'text/markdown;charset=utf-8');
  });

  // Simulator controls
  elBtnSimReset.addEventListener('click', () => {
    simEvents = [];
    if (lastCompilation) renderSimulator(lastCompilation);
  });

  elSimProfitCond.addEventListener('change', () => {
    if (lastCompilation) renderSimulator(lastCompilation);
  });
  elSimProfitAmount.addEventListener('input', () => {
    if (lastCompilation) renderSimulator(lastCompilation);
  });

  elBtnDownloadIcs.addEventListener('click', () => {
    if (!lastCompilation) return;
    const ics = bangunKalenderICS(lastCompilation.kontrak, lastCompilation.sha256);
    unduhBerkas('tenggat-kontrak-undang.ics', ics, 'text/calendar;charset=utf-8');
  });

  elBtnDownloadSvg.addEventListener('click', () => {
    if (!lastCompilation) return;
    const svg = bangunGrafSVG(lastCompilation.kontrak, lastCompilation.laporan);
    unduhBerkas('diagram-keadaan-undang.svg', svg, 'image/svg+xml;charset=utf-8');
  });
}

async function boot(): Promise<void> {
  inisialisasiEvent();

  const fromHash = await decodeKodeDariHash(window.location.hash);
  if (fromHash) {
    elEditor.value = fromHash;
    elPresetNote.textContent = 'Dimuat langsung dari tautan kontrak terkompresi.';
    jalankanKompilasiLive();
    return;
  }

  muatPreset(PRESET_KONTRAK[0]!);
}

void boot();
