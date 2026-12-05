import {
  bangunAktaFragmentHtml,
  escapeHtml,
  rationalToPercentString,
  type HasilKompilasi
} from '../core/index.js';

export interface PanelElements {
  elStatusSeal: HTMLSpanElement;
  elStatusSummary: HTMLSpanElement;
  elVerdictBanner: HTMLDivElement;
  elDiagnosticsList: HTMLDivElement;
  elPartyMatrix: HTMLDivElement;
  elProfitAuditSection: HTMLElement;
  elProfitAudit: HTMLDivElement;
  elAktaPreview: HTMLDivElement;
  elPrintRoot: HTMLDivElement;
  elSimCurrentState: HTMLElement;
  elSvgGraphHost: HTMLDivElement;
  elSimAvailableActions: HTMLDivElement;
  elSimProfitSection: HTMLElement;
  elSimProfitCond: HTMLSelectElement;
  elSimProfitAmount: HTMLInputElement;
  elSimProfitResult: HTMLDivElement;
  elSimLedgerSummary: HTMLDivElement;
  elSimLogList: HTMLOListElement;
  elWorkbench: HTMLElement;
}

/** Merender panel Putusan Audit, matriks pihak, dan ringkasan bagi hasil. */
export function renderPutusan(
  els: PanelElements,
  hasil: HasilKompilasi,
  onJumpToLine: (line: number) => void
): void {
  const { laporan, kontrak } = hasil;

  if (laporan.sahSecaraFormal) {
    els.elStatusSeal.textContent = 'SAH SECARA FORMAL';
    els.elStatusSeal.className = 'seal-tag sah';
    els.elStatusSummary.textContent = `0 cacat logika ditemukan pada "${kontrak.judul}". Seluruh ${laporan.keadaanTerjangkau.length} keadaan terjangkau.`;

    els.elVerdictBanner.className = 'verdict-banner sah';
    els.elVerdictBanner.innerHTML = `
      <h2 class="verdict-title">Perjanjian Lulus Verifikasi Model Logika Deontik</h2>
      <p class="verdict-desc">
        Tidak terdapat kontradiksi antar-pasal, kebuntuan prasyarat, kewajiban menggantung, denda tak terbatas, maupun ketidakseimbangan bagi hasil.
        ${laporan.jumlahPeringatanNorma > 0 ? `Terdapat ${laporan.jumlahPeringatanNorma} catatan peringatan norma untuk ditinjau.` : ''}
      </p>
    `;
  } else {
    els.elStatusSeal.textContent = `DITEMUKAN ${laporan.jumlahCacatLogika + laporan.jumlahGalatSintaks} CACAT`;
    els.elStatusSeal.className = 'seal-tag cacat';
    els.elStatusSummary.textContent = `${laporan.jumlahCacatLogika} cacat logika, ${laporan.jumlahGalatSintaks} galat sintaks, ${laporan.jumlahPeringatanNorma} peringatan norma.`;

    els.elVerdictBanner.className = 'verdict-banner cacat';
    els.elVerdictBanner.innerHTML = `
      <h2 class="verdict-title">Peringatan Formal: Perjanjian Mengandung Celah Logika atau Norma</h2>
      <p class="verdict-desc">
        Penandatanganan naskah ini berisiko menimbulkan sengketa karena pasal-pasal berikut gagal memenuhi pemeriksaan model formal.
      </p>
    `;
  }

  if (laporan.diagnostik.length === 0) {
    els.elDiagnosticsList.innerHTML =
      '<p style="color: var(--ink-secondary); margin: 0;">Seluruh pemeriksaan UDG-V001 hingga UDG-V007 lulus tanpa catatan pelanggaran.</p>';
  } else {
    els.elDiagnosticsList.innerHTML = laporan.diagnostik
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

    els.elDiagnosticsList.querySelectorAll<HTMLButtonElement>('button[data-line]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const line = Number(btn.dataset.line ?? '1');
        onJumpToLine(line);
        els.elWorkbench.setAttribute('data-mobile-pane', 'editor');
      });
    });
  }

  if (laporan.ringkasanPihak.length === 0) {
    els.elPartyMatrix.innerHTML = '<p>Belum ada pihak yang dideklarasikan.</p>';
  } else {
    els.elPartyMatrix.innerHTML = `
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

  if (kontrak.bagiHasil.length > 0) {
    els.elProfitAuditSection.classList.remove('hidden');
    els.elProfitAudit.innerHTML = kontrak.bagiHasil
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
    els.elProfitAuditSection.classList.add('hidden');
  }
}

/** Merender pratinjau Akta Perjanjian siap cetak beserta akar cetak A4. */
export function renderAkta(els: PanelElements, hasil: HasilKompilasi): void {
  const fragment = bangunAktaFragmentHtml(hasil.kontrak, hasil.laporan, hasil.sha256);
  els.elAktaPreview.innerHTML = fragment;
  els.elPrintRoot.innerHTML = fragment;
}
