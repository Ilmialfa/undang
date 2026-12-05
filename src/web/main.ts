import {
  bangunAktaDokumenHtmlUtuh,
  bangunAktaMarkdown,
  bangunGrafSVG,
  bangunKalenderICS,
  formatKodeUndang,
  kompilasiDanPeriksa,
  type HasilKompilasi,
  type KejadianSimulasi
} from '../core/index.js';
import { PRESET_KONTRAK, type PresetKontrak } from '../presets/index.js';
import {
  renderAkta,
  renderPutusan,
  type PanelElements
} from './render-panels.js';
import { renderSimulator } from './render-sim.js';
import { pasangTabSpesifikasi } from './spec-tab.js';
import { decodeKodeDariHash, encodeKodeKeHash } from './url-state.js';

const STORAGE_KEY = 'undang_draft_sumber_v1';

const elPresetSelect = document.getElementById('preset-select') as HTMLSelectElement;
const elEditor = document.getElementById('code-editor') as HTMLTextAreaElement;
const elLineNumbers = document.getElementById('line-numbers') as HTMLPreElement;
const elCursorMeta = document.getElementById('cursor-meta') as HTMLSpanElement;
const elCompileMetrics = document.getElementById('compile-metrics') as HTMLSpanElement;
const elPresetNote = document.getElementById('preset-note') as HTMLSpanElement;
const elBtnFormat = document.getElementById('btn-format') as HTMLButtonElement;
const elBtnFix = document.getElementById('btn-fix') as HTMLButtonElement;
const elBtnShare = document.getElementById('btn-share') as HTMLButtonElement;
const elBtnPrintAkta = document.getElementById('btn-print-akta') as HTMLButtonElement;
const elBtnDownloadHtml = document.getElementById('btn-download-html') as HTMLButtonElement;
const elBtnDownloadMd = document.getElementById('btn-download-md') as HTMLButtonElement;
const elBtnSimReset = document.getElementById('btn-sim-reset') as HTMLButtonElement;
const elBtnDownloadIcs = document.getElementById('btn-download-ics') as HTMLButtonElement;
const elBtnDownloadSvg = document.getElementById('btn-download-svg') as HTMLButtonElement;

const panelEls: PanelElements = {
  elStatusSeal: document.getElementById('status-seal') as HTMLSpanElement,
  elStatusSummary: document.getElementById('status-summary') as HTMLSpanElement,
  elVerdictBanner: document.getElementById('verdict-banner') as HTMLDivElement,
  elDiagnosticsList: document.getElementById('diagnostics-list') as HTMLDivElement,
  elPartyMatrix: document.getElementById('party-matrix') as HTMLDivElement,
  elProfitAuditSection: document.getElementById('profit-audit-section') as HTMLElement,
  elProfitAudit: document.getElementById('profit-audit') as HTMLDivElement,
  elAktaPreview: document.getElementById('akta-preview') as HTMLDivElement,
  elPrintRoot: document.getElementById('print-root') as HTMLDivElement,
  elSimCurrentState: document.getElementById('sim-current-state') as HTMLElement,
  elSvgGraphHost: document.getElementById('svg-graph-host') as HTMLDivElement,
  elSimAvailableActions: document.getElementById('sim-available-actions') as HTMLDivElement,
  elSimProfitSection: document.getElementById('sim-profit-section') as HTMLElement,
  elSimProfitCond: document.getElementById('sim-profit-cond') as HTMLSelectElement,
  elSimProfitAmount: document.getElementById('sim-profit-amount') as HTMLInputElement,
  elSimProfitResult: document.getElementById('sim-profit-result') as HTMLDivElement,
  elSimLedgerSummary: document.getElementById('sim-ledger-summary') as HTMLDivElement,
  elSimLogList: document.getElementById('sim-log-list') as HTMLOListElement,
  elWorkbench: document.querySelector('.workbench') as HTMLElement
};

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

  renderPutusan(panelEls, hasil, lompatKeBaris);
  renderAkta(panelEls, hasil);
  renderSimulator(panelEls, hasil, simEvents);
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

  document.querySelectorAll<HTMLButtonElement>('.pane-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pane = btn.dataset.pane ?? 'editor';
      panelEls.elWorkbench.setAttribute('data-mobile-pane', pane);
      document.querySelectorAll('.pane-btn').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
    });
  });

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

  elBtnSimReset.addEventListener('click', () => {
    simEvents = [];
    if (lastCompilation) renderSimulator(panelEls, lastCompilation, simEvents);
  });

  panelEls.elSimProfitCond.addEventListener('change', () => {
    if (lastCompilation) renderSimulator(panelEls, lastCompilation, simEvents);
  });
  panelEls.elSimProfitAmount.addEventListener('input', () => {
    if (lastCompilation) renderSimulator(panelEls, lastCompilation, simEvents);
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
  pasangTabSpesifikasi();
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
