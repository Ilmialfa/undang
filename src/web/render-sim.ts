import {
  bangunGrafSVG,
  escapeHtml,
  formatRupiah,
  simulasikanKontrak,
  type HasilKompilasi,
  type KejadianSimulasi
} from '../core/index.js';
import type { PanelElements } from './render-panels.js';

/** Merender simulator sengketa, graf SVG interaktif, dan kalkulasi denda/bagi hasil. */
export function renderSimulator(
  els: PanelElements,
  hasil: HasilKompilasi,
  simEvents: KejadianSimulasi[]
): void {
  const nominalRaw = BigInt(Math.max(0, Math.round(Number(els.elSimProfitAmount.value || '0'))));
  const kondisi = els.elSimProfitCond.value === 'RUGI' ? 'RUGI' : 'UNTUNG';

  const sim = simulasikanKontrak(
    hasil.kontrak,
    simEvents,
    hasil.kontrak.bagiHasil.length > 0 ? { kondisi, nominal: nominalRaw } : undefined
  );

  els.elSimCurrentState.textContent = sim.selesai
    ? `${sim.keadaanSekarang} (SELESAI)`
    : sim.keadaanSekarang;

  els.elSvgGraphHost.innerHTML = bangunGrafSVG(hasil.kontrak, hasil.laporan, sim.keadaanSekarang);

  if (sim.ayatTersedia.length === 0) {
    els.elSimAvailableActions.innerHTML =
      '<p style="margin:0; color:var(--ink-secondary);">Tidak ada transisi lanjutan dari keadaan ini. Kontrak mencapai titik akhir simulasi.</p>';
  } else {
    els.elSimAvailableActions.innerHTML = sim.ayatTersedia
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

    els.elSimAvailableActions.querySelectorAll<HTMLButtonElement>('.btn-sim-ok').forEach((btn) => {
      btn.addEventListener('click', () => {
        simEvents.push({
          pasalNomor: Number(btn.dataset.pasal),
          ayatNomor: Number(btn.dataset.ayat),
          jenis: 'PENUHI',
          hariPelaksanaan: Number(btn.dataset.hari)
        });
        renderSimulator(els, hasil, simEvents);
      });
    });

    els.elSimAvailableActions.querySelectorAll<HTMLButtonElement>('.btn-sim-fail').forEach((btn) => {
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
        renderSimulator(els, hasil, simEvents);
      });
    });
  }

  if (sim.pembagianHasil) {
    els.elSimProfitSection.classList.remove('hidden');
    els.elSimProfitResult.innerHTML = `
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
    els.elSimProfitSection.classList.add('hidden');
  }

  const entries = hasil.kontrak.pihak.map((p) => ({
    id: p.id,
    sebutan: p.sebutan,
    denda: sim.dendaPerPihak[p.id] ?? 0n,
    kompensasi: sim.kompensasiPerPihak[p.id] ?? 0n
  }));
  els.elSimLedgerSummary.innerHTML = `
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
    els.elSimLogList.innerHTML = '<li>Belum ada peristiwa simulasi. Klik salah satu aksi di atas.</li>';
  } else {
    els.elSimLogList.innerHTML = sim.log
      .map(
        (l) =>
          `<li><code>[${escapeHtml(l.keadaanSebelum)} → ${escapeHtml(l.keadaanSesudah)}]</code> ${escapeHtml(l.keterangan)}</li>`
      )
      .join('');
  }
}
