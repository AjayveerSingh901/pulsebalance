import { getMondayStartDate, toLocalDateKey } from '@/services/streakService';
import type { WorkoutSession } from '@/types/workout';

export interface WeeklyMinutesPoint {
  weekStartKey: string;
  label: string;
  rangeLabel: string;
  totalMinutes: number;
  sessionCount: number;
  isCurrentWeek: boolean;
}

export interface RawExerciseHistorySet {
  sessionId: string;
  startedAt: number;
  weightKg: number | null;
  reps: number | null;
  durationSec: number | null;
  isCompleted: boolean;
  isWarmup?: boolean;
}

export type ExerciseTrendMetric = 'weight' | 'reps';

export interface ExerciseTrendPoint {
  sessionId: string;
  startedAt: number;
  label: string;
  bestWeightKg: number;
  bestReps: number;
  value: number;
}

export interface ExerciseTrendSeries {
  metric: ExerciseTrendMetric;
  points: ExerciseTrendPoint[];
  latestValue: number | null;
  bestValue: number | null;
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatShortMonthDay(d: Date): string {
  return `${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}`;
}

function formatAxisWeekLabel(d: Date): string {
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

/**
 * Aggregates completed workouts into DST-safe Monday–Sunday weekly minute buckets
 * ending on the current week.
 */
export function buildWeeklyMinutesSeries(
  sessions: WorkoutSession[],
  weeks = 8,
  nowMs: number = Date.now()
): WeeklyMinutesPoint[] {
  const safeWeeks = Math.min(16, Math.max(4, Math.round(Number.isFinite(weeks) ? weeks : 8)));
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const currentMonday = getMondayStartDate(safeNow);
  const currentWeekKey = toLocalDateKey(currentMonday.getTime());

  const buckets = new Map<string, { totalSec: number; count: number }>();
  for (const s of sessions) {
    if (!s.isCompleted || !Number.isFinite(s.startedAt)) {
      continue;
    }
    const wk = toLocalDateKey(getMondayStartDate(s.startedAt).getTime());
    const sec =
      typeof s.durationSec === 'number' && Number.isFinite(s.durationSec) && s.durationSec > 0
        ? s.durationSec
        : 0;
    const prev = buckets.get(wk) ?? { totalSec: 0, count: 0 };
    buckets.set(wk, { totalSec: prev.totalSec + sec, count: prev.count + 1 });
  }

  const points: WeeklyMinutesPoint[] = [];
  for (let i = safeWeeks - 1; i >= 0; i -= 1) {
    const mon = new Date(
      currentMonday.getFullYear(),
      currentMonday.getMonth(),
      currentMonday.getDate() - i * 7
    );
    const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
    const key = toLocalDateKey(mon.getTime());
    const data = buckets.get(key);
    points.push({
      weekStartKey: key,
      label: i === 0 ? 'Now' : formatAxisWeekLabel(mon),
      rangeLabel: `${formatShortMonthDay(mon)}–${formatShortMonthDay(sun)}`,
      totalMinutes: data ? Math.round(data.totalSec / 60) : 0,
      sessionCount: data ? data.count : 0,
      isCurrentWeek: key === currentWeekKey,
    });
  }

  return points;
}

/**
 * Turns chronological completed Strength sets into one best point per session.
 * Automatically picks 'weight' when any completed set has weightKg > 0, else 'reps'.
 */
export function buildExerciseTrendSeries(
  rows: RawExerciseHistorySet[],
  maxPoints = 12
): ExerciseTrendSeries {
  const safeMax = Math.min(30, Math.max(2, Math.round(Number.isFinite(maxPoints) ? maxPoints : 12)));

  const bySession = new Map<
    string,
    {
      sessionId: string;
      startedAt: number;
      bestWeightKg: number;
      bestReps: number;
    }
  >();

  let hasWeight = false;

  for (const r of rows) {
    if (!r.isCompleted || r.isWarmup || !Number.isFinite(r.startedAt)) {
      continue;
    }
    const w =
      typeof r.weightKg === 'number' && Number.isFinite(r.weightKg) && r.weightKg > 0
        ? r.weightKg
        : 0;
    const reps =
      typeof r.reps === 'number' && Number.isFinite(r.reps) && r.reps > 0
        ? Math.round(r.reps)
        : 0;
    const dur =
      typeof r.durationSec === 'number' && Number.isFinite(r.durationSec) && r.durationSec > 0
        ? Math.round(r.durationSec)
        : 0;

    if (w <= 0 && reps <= 0) {
      continue;
    }
    if (w > 0 && reps <= 0 && dur <= 0) {
      continue;
    }

    if (w > 0) {
      hasWeight = true;
    }

    const existing = bySession.get(r.sessionId);
    if (!existing) {
      bySession.set(r.sessionId, {
        sessionId: r.sessionId,
        startedAt: r.startedAt,
        bestWeightKg: w,
        bestReps: reps,
      });
    } else {
      if (w > existing.bestWeightKg) {
        existing.bestWeightKg = w;
      }
      if (reps > existing.bestReps) {
        existing.bestReps = reps;
      }
      if (r.startedAt < existing.startedAt) {
        existing.startedAt = r.startedAt;
      }
    }
  }

  const metric: ExerciseTrendMetric = hasWeight ? 'weight' : 'reps';
  const ordered = Array.from(bySession.values())
    .sort((a, b) => a.startedAt - b.startedAt || a.sessionId.localeCompare(b.sessionId))
    .slice(-safeMax);

  const points: ExerciseTrendPoint[] = ordered.map((item) => {
    const d = new Date(item.startedAt);
    return {
      sessionId: item.sessionId,
      startedAt: item.startedAt,
      label: formatAxisWeekLabel(d),
      bestWeightKg: item.bestWeightKg,
      bestReps: item.bestReps,
      value: metric === 'weight' ? item.bestWeightKg : item.bestReps,
    };
  });

  if (points.length === 0) {
    return { metric, points: [], latestValue: null, bestValue: null };
  }

  const latestValue = points[points.length - 1].value;
  let bestValue = points[0].value;
  for (const p of points) {
    if (p.value > bestValue) {
      bestValue = p.value;
    }
  }

  return { metric, points, latestValue, bestValue };
}
