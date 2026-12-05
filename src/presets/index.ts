import type { PresetKontrak } from './types.js';
import { PRESET_P1 } from './p1.js';
import { PRESET_P2 } from './p2.js';
import { PRESET_P3 } from './p3.js';
import { PRESET_P4 } from './p4.js';

export type { PresetKontrak } from './types.js';

export const PRESET_KONTRAK: readonly PresetKontrak[] = [
  ...PRESET_P1,
  ...PRESET_P2,
  ...PRESET_P3,
  ...PRESET_P4
];
