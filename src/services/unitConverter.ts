import type { DistanceUnit, WeightUnit } from '@/types/workout';

const KG_TO_LBS = 2.20462;
const METERS_PER_KM = 1000;
const METERS_PER_MILE = 1609.344;

function sanitizeNonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function roundToHalf(value: number): number {
  return Math.round(sanitizeNonNegative(value) * 2) / 2;
}

export function toDisplayWeight(weightKg: number, unit: WeightUnit): number {
  const safeKg = sanitizeNonNegative(weightKg);
  if (unit === 'lbs') {
    return roundToHalf(safeKg * KG_TO_LBS);
  }
  return Math.round(safeKg * 4) / 4;
}

export function toCanonicalKg(displayWeight: number, unit: WeightUnit): number {
  const safeWeight = sanitizeNonNegative(displayWeight);
  if (unit === 'kg') {
    return safeWeight;
  }
  return Number((safeWeight / KG_TO_LBS).toFixed(4));
}

export function formatWeight(weightKg: number, unit: WeightUnit): string {
  const val = toDisplayWeight(weightKg, unit);
  return `${val} ${unit}`;
}

export function toDisplayDistance(distanceMeters: number, unit: DistanceUnit): number {
  const safeMeters = sanitizeNonNegative(distanceMeters);
  const divisor = unit === 'miles' ? METERS_PER_MILE : METERS_PER_KM;
  return Number((safeMeters / divisor).toFixed(2));
}

export function toCanonicalMeters(displayDistance: number, unit: DistanceUnit): number {
  const safeDistance = sanitizeNonNegative(displayDistance);
  const multiplier = unit === 'miles' ? METERS_PER_MILE : METERS_PER_KM;
  return Math.round(safeDistance * multiplier);
}

export function formatDistance(distanceMeters: number, unit: DistanceUnit): string {
  const val = toDisplayDistance(distanceMeters, unit);
  const label = unit === 'miles' ? 'mi' : 'km';
  return `${val} ${label}`;
}

export function formatClockSec(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(Number.isFinite(totalSec) ? totalSec : 0));
  const hours = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatDurationLabel(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(Number.isFinite(totalSec) ? totalSec : 0));
  if (clamped === 0) {
    return '0m';
  }
  if (clamped < 60) {
    return `${clamped}s`;
  }
  const totalMins = Math.round(clamped / 60);
  if (totalMins < 60) {
    return `${totalMins}m`;
  }
  const hours = Math.floor(totalMins / 60);
  const remMins = totalMins % 60;
  return remMins === 0 ? `${hours}h` : `${hours}h ${remMins}m`;
}

/**
 * Preserves exact MM:SS timing for mixed-minute intervals (e.g. 150s -> 02:30).
 */
export function formatWorkDuration(workSec: number): string {
  const safe = Number.isFinite(workSec) && workSec > 0 ? Math.floor(workSec) : 0;
  if (safe === 0) {
    return '0s';
  }
  if (safe > 60 && safe % 60 !== 0) {
    return formatClockSec(safe);
  }
  return formatDurationLabel(safe);
}
