import { toCanonicalKg, toDisplayWeight } from '@/services/unitConverter';
import type {
  DietType,
  GenderOption,
  HeightUnit,
  UserSettings,
  WeightUnit,
} from '@/types/workout';

export const MAX_DISPLAY_NAME_LEN = 40;
export const MIN_PROFILE_AGE = 13;
export const MAX_PROFILE_AGE = 100;
export const MIN_HEIGHT_CM = 100;
export const MAX_HEIGHT_CM = 250;
export const MIN_WEIGHT_KG = 25;
export const MAX_WEIGHT_KG = 350;

export const VALID_GENDERS: ReadonlySet<string> = new Set<GenderOption>([
  'male',
  'female',
  'prefer_not_to_say',
]);

export const VALID_HEIGHT_UNITS: ReadonlySet<string> = new Set<HeightUnit>([
  'cm',
  'ft_in',
]);

export const VALID_DIETS: ReadonlySet<string> = new Set<DietType>([
  'non_veg',
  'veg',
  'eggetarian',
  'vegan',
  'jain',
  'high_protein',
  'prefer_not_to_say',
]);

export function sanitizeDisplayName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_DISPLAY_NAME_LEN);
}

/**
 * Returns only the first word of a display name so Home headers stay single-line on 360dp phones.
 */
export function getFirstName(displayName: string): string {
  const cleaned = sanitizeDisplayName(displayName);
  if (!cleaned) {
    return '';
  }
  return cleaned.split(' ')[0] ?? '';
}

export function isValidGender(raw: unknown): raw is GenderOption {
  return typeof raw === 'string' && VALID_GENDERS.has(raw);
}

export function isValidDietType(raw: unknown): raw is DietType {
  return typeof raw === 'string' && VALID_DIETS.has(raw);
}

export function isValidHeightUnit(raw: unknown): raw is HeightUnit {
  return typeof raw === 'string' && VALID_HEIGHT_UNITS.has(raw);
}

export function cmToFtIn(cm: number): { feet: number; inches: number } {
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return { feet, inches };
}

export function ftInToCm(feet: number, inches: number): number {
  const safeFeet = Number.isFinite(feet) ? feet : 0;
  const safeInches = Number.isFinite(inches) ? inches : 0;
  const cm = (safeFeet * 12 + safeInches) * 2.54;
  return Math.round(cm * 10) / 10;
}

export function formatHeight(cm: number, unit: HeightUnit): string {
  if (!Number.isFinite(cm) || cm <= 0) {
    return '—';
  }
  if (unit === 'ft_in') {
    const { feet, inches } = cmToFtIn(cm);
    return `${feet}'${inches}"`;
  }
  const rounded = Math.round(cm * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded} cm` : `${rounded.toFixed(1)} cm`;
}

export function validateHeightCm(
  cm: number | null
): { valid: boolean; error?: string } {
  if (cm === null) {
    return { valid: true };
  }
  if (!Number.isFinite(cm) || cm < MIN_HEIGHT_CM || cm > MAX_HEIGHT_CM) {
    return {
      valid: false,
      error: `Enter a height between ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm (3'3"–8'2").`,
    };
  }
  return { valid: true };
}

export function validateWeightKg(
  kg: number | null,
  unit: WeightUnit,
  label = 'weight'
): { valid: boolean; error?: string } {
  if (kg === null) {
    return { valid: true };
  }
  if (!Number.isFinite(kg) || kg < MIN_WEIGHT_KG || kg > MAX_WEIGHT_KG) {
    const minDisp = unit === 'lbs' ? '55 lbs' : `${MIN_WEIGHT_KG} kg`;
    const maxDisp = unit === 'lbs' ? '770 lbs' : `${MAX_WEIGHT_KG} kg`;
    return {
      valid: false,
      error: `Enter a ${label} between ${minDisp} and ${maxDisp}.`,
    };
  }
  return { valid: true };
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) {
    return 30;
  }
  return 31;
}

export function calculateAge(
  isoDob: string,
  nowMs: number = Date.now()
): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDob);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    return null;
  }
  const today = new Date(nowMs);
  let age = today.getFullYear() - year;
  const monthDiff = today.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
    age -= 1;
  }
  return age;
}

export function validateDobIso(
  isoDob: string | null,
  nowMs: number = Date.now()
): { valid: boolean; error?: string; age?: number } {
  if (isoDob === null || isoDob === '') {
    return { valid: true };
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDob);
  if (!match) {
    return { valid: false, error: 'Use DD / MM / YYYY format.' };
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    return { valid: false, error: 'Enter a valid calendar date.' };
  }
  const age = calculateAge(isoDob, nowMs);
  if (age === null || age < MIN_PROFILE_AGE || age > MAX_PROFILE_AGE) {
    return {
      valid: false,
      error: `Age must be between ${MIN_PROFILE_AGE} and ${MAX_PROFILE_AGE} years.`,
    };
  }
  return { valid: true, age };
}

export function parseIsoDobToParts(isoDob: string | null): {
  day: string;
  month: string;
  year: string;
} {
  if (!isoDob) {
    return { day: '', month: '', year: '' };
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDob);
  if (!match) {
    return { day: '', month: '', year: '' };
  }
  return { day: match[3], month: match[2], year: match[1] };
}

export function formatDobPartsToIso(
  dayRaw: string,
  monthRaw: string,
  yearRaw: string,
  nowMs: number = Date.now()
): { iso: string | null; error?: string; age?: number } {
  const day = dayRaw.trim();
  const month = monthRaw.trim();
  const year = yearRaw.trim();
  if (!day && !month && !year) {
    return { iso: null };
  }
  if (!day || !month || year.length !== 4) {
    return { iso: null, error: 'Complete DD / MM / YYYY (or leave all blank).' };
  }
  const dNum = Number(day);
  const mNum = Number(month);
  const yNum = Number(year);
  if (!Number.isInteger(dNum) || !Number.isInteger(mNum) || !Number.isInteger(yNum)) {
    return { iso: null, error: 'Enter numeric day, month, and year.' };
  }
  const iso = `${String(yNum).padStart(4, '0')}-${String(mNum).padStart(2, '0')}-${String(dNum).padStart(2, '0')}`;
  const check = validateDobIso(iso, nowMs);
  if (!check.valid) {
    return { iso: null, error: check.error };
  }
  return { iso, age: check.age };
}

export function formatWeightShort(kg: number, unit: WeightUnit): string {
  const val =
    unit === 'kg'
      ? Math.round(kg * 10) / 10
      : toDisplayWeight(kg, unit);
  const text = Number.isInteger(val) ? String(val) : val.toFixed(1).replace(/\.0$/, '');
  return `${text} ${unit}`;
}

export function formatWeightGoalDelta(
  currentKg: number,
  targetKg: number,
  unit: WeightUnit
): string {
  const curDisp =
    unit === 'kg' ? Math.round(currentKg * 10) / 10 : toDisplayWeight(currentKg, unit);
  const tgtDisp =
    unit === 'kg' ? Math.round(targetKg * 10) / 10 : toDisplayWeight(targetKg, unit);
  const diffDisp = Math.round((tgtDisp - curDisp) * 10) / 10;
  if (Math.abs(diffDisp) < 0.15) {
    return 'At target weight';
  }
  const absText = Math.abs(diffDisp).toFixed(1).replace(/\.0$/, '');
  if (diffDisp < 0) {
    return `${absText} ${unit} to go`;
  }
  return `Gain ${absText} ${unit}`;
}

export { toCanonicalKg };

export function hasBodyGoalData(
  s: Pick<UserSettings, 'heightCm' | 'currentWeightKg' | 'targetWeightKg' | 'dietType'>
): boolean {
  return (
    s.heightCm !== null ||
    s.currentWeightKg !== null ||
    s.targetWeightKg !== null ||
    (s.dietType !== null && s.dietType !== 'prefer_not_to_say')
  );
}
