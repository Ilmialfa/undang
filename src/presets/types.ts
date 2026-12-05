export interface PresetKontrak {
  readonly id: string;
  readonly namaBerkas: string;
  readonly judulSingkat: string;
  readonly ringkasan: string;
  readonly statusHarapan: 'BERCACAT' | 'SAH';
  readonly kode: string;
  readonly kodePerbaikan?: string;
}
