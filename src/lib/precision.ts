import type { RoundingIncrement } from './types';

export const EPS = 1e-9;

/** Eliminate binary floating-point noise (e.g. 0.1 + 0.2 -> 0.3) without truncating meaningful decimals. */
export function cleanFloat(value: number): number {
  if (!Number.isFinite(value)) return value;
  const cleaned = Number(value.toFixed(10));
  return Object.is(cleaned, -0) ? 0 : cleaned;
}

export function incrementDecimals(increment: RoundingIncrement): number {
  if (increment === 0.01) return 2;
  if (increment === 0.1 || increment === 0.5) return 1;
  return 0;
}

/**
 * Round a required mark UP to the next permitted marking increment.
 * Exact multiples (within EPS) are preserved so e.g. 10.0000000001 stays 10.
 */
export function roundUpToIncrement(value: number, increment: RoundingIncrement): number {
  if (!Number.isFinite(value)) return value;
  if (value <= EPS) return 0;
  const factor = Math.round(1 / increment);
  const scaled = value * factor;
  const nearestInt = Math.round(scaled);
  const ceiled = Math.abs(scaled - nearestInt) <= 1e-8 ? nearestInt : Math.ceil(scaled - 1e-8);
  return cleanFloat(ceiled / factor);
}

/**
 * Round a mark DOWN to the previous permitted marking increment (for optional upper bounds).
 */
export function roundDownToIncrement(value: number, increment: RoundingIncrement): number {
  if (!Number.isFinite(value)) return value;
  if (value <= EPS) return 0;
  const factor = Math.round(1 / increment);
  const scaled = value * factor;
  const nearestInt = Math.round(scaled);
  const floored = Math.abs(scaled - nearestInt) <= 1e-8 ? nearestInt : Math.floor(scaled + 1e-8);
  return cleanFloat(floored / factor);
}

/**
 * Round to the nearest valid increment.
 */
export function roundNearestToIncrement(value: number, increment: RoundingIncrement): number {
  if (!Number.isFinite(value)) return value;
  const factor = Math.round(1 / increment);
  return cleanFloat(Math.round(value * factor) / factor);
}

/** Format a number cleanly without trailing zeros (e.g., 10 -> "10", 6.70 -> "6.7", 6.67 -> "6.67"). */
export function formatClean(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '—';
  const cleaned = cleanFloat(value);
  if (Math.abs(cleaned - Math.round(cleaned)) <= 1e-8) {
    return String(Math.round(cleaned));
  }
  return cleaned.toFixed(maxDecimals).replace(/\.?0+$/, '');
}

/**
 * Format a required mark matching the active increment presentation:
 * - Integer 10 with 0.1 -> "10" (clean)
 * - 7 with 0.5 when rounded up from e.g. 6.67 -> "7.0"
 * - 6.7 with 0.1 -> "6.7"
 * - 6.67 with 0.01 -> "6.67"
 */
export function formatRequiredMark(
  value: number,
  increment: RoundingIncrement,
  preserveHalfDecimal = false
): string {
  if (!Number.isFinite(value)) return '—';
  const cleaned = cleanFloat(value);
  if (preserveHalfDecimal && increment === 0.5) {
    return cleaned.toFixed(1);
  }
  return formatClean(cleaned, incrementDecimals(increment));
}

export function formatPercent(value: number, maxDecimals = 1): string {
  if (!Number.isFinite(value)) return '—';
  return `${formatClean(value, maxDecimals)}%`;
}

/** Pad module numbers 01..09 while keeping 10+ natural. */
export function formatModuleNumber(num: number): string {
  return num < 10 ? `0${num}` : String(num);
}

/**
 * Substitute a rounded paper mark back into F = I + (E * 3).
 * Guarantees we never display a score that falls short of the aggregate target due to rounding.
 */
export function verifyMinimumForTarget(
  internalContribution: number,
  roundedPaper: number,
  targetAggregate: number | null,
  increment: RoundingIncrement
): number {
  if (targetAggregate === null) return roundedPaper;
  let candidate = roundedPaper;
  let guard = 0;
  while (internalContribution + candidate * 3 < targetAggregate - EPS && guard < 5) {
    candidate = cleanFloat(candidate + increment);
    guard += 1;
  }
  return candidate;
}
