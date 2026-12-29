import { CONFIGURABLE_MAX_MODULES_LIMIT } from './rules';
import { cleanFloat } from './precision';

export const MIN_MARK = 0;
export const MAX_COMPONENT_MARK = 10;
export const MAX_MODULE_TOTAL = 20;

export interface ParsedMark {
  empty: boolean;
  value: number | null;
  error: string | null;
}

/** Parse a component mark (0..10, decimals allowed). Distinguishes empty string from 0. */
export function parseComponentMark(raw: string): ParsedMark {
  return parseBoundedMark(raw, MAX_COMPONENT_MARK, '10');
}

/** Parse a direct module aggregate input (0..maxWeight, e.g. 0..40). Distinguishes empty from 0. */
export function parseDirectAggregate(raw: string, maxWeight: number): ParsedMark {
  return parseBoundedMark(raw, maxWeight, String(maxWeight));
}

function parseBoundedMark(raw: string, max: number, maxLabel: string): ParsedMark {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { empty: true, value: null, error: null };
  }
  if (!/^-?\d*(\.\d*)?$/.test(trimmed) || trimmed === '-' || trimmed === '.' || trimmed === '-.') {
    return { empty: false, value: null, error: `Enter a valid number between 0 and ${maxLabel}` };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    return { empty: false, value: null, error: `Enter a valid number between 0 and ${maxLabel}` };
  }
  if (num < MIN_MARK) {
    return { empty: false, value: null, error: 'Marks cannot be negative' };
  }
  if (num > max) {
    return { empty: false, value: null, error: `Marks cannot exceed ${maxLabel}` };
  }
  return { empty: false, value: cleanFloat(num), error: null };
}

/** Allow natural typing of decimals while permitting leading minus so validation reports negative input. */
export function sanitizeDecimalInput(raw: string): string | null {
  if (raw === '') return '';
  if (/^-?\d*\.?\d{0,2}$/.test(raw)) {
    return raw;
  }
  return null;
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function clampPercent(value: number): number {
  return cleanFloat(clamp(value, 0, 100));
}

export function clampComponentMark(value: number): number {
  return cleanFloat(clamp(value, 0, MAX_COMPONENT_MARK));
}

export function clampTotalMark(value: number): number {
  return cleanFloat(clamp(value, 0, MAX_MODULE_TOTAL));
}

export function clampModuleCount(value: number, maxModules: number): number {
  const safeMax = Math.max(1, Math.min(CONFIGURABLE_MAX_MODULES_LIMIT, Math.round(maxModules)));
  if (!Number.isFinite(value)) return Math.min(5, safeMax);
  return Math.min(safeMax, Math.max(1, Math.round(value)));
}

export function clampStartModuleNumber(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(999, Math.round(value)));
}

export function createId(prefix = 'id', seed?: number): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${seed ?? Math.random().toString(36).slice(2, 8)}`;
}
