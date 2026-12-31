import type { Pillar4, WorkoutSession } from '@/types/workout';

const PILLAR_ORDER: Pillar4[] = ['strength', 'cardio', 'mobility', 'sports'];

export interface WeeklyStreakSummary {
  activeDaysThisWeek: number;
  weeklyGoal: number;
  goalHitThisWeek: boolean;
  streakWeeks: number;
  /** Monday (index 0) through Sunday (index 6) completion flags for the current week. */
  weekDayCompleted: boolean[];
}

export interface PillarBalanceItem {
  pillar: Pillar4;
  sessionCount: number;
  totalMinutes: number;
  fillRatio: number;
}

export interface WeeklyBalanceSummary {
  weekStartKey: string;
  targetPerPillar: number;
  totalSessionsThisWeek: number;
  totalMinutesThisWeek: number;
  pillars: Record<Pillar4, PillarBalanceItem>;
  neededPillar: Pillar4;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toLocalDateKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function getMondayStartDate(ms: number): Date {
  const d = new Date(ms);
  const day = d.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMonday = day === 0 ? 6 : day - 1;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - diffToMonday);
}

export function getWeekStartKey(ms: number): string {
  return toLocalDateKey(getMondayStartDate(ms).getTime());
}

function resolveNowMs(nowMs: number): number {
  return Number.isFinite(nowMs) ? nowMs : Date.now();
}

function shiftDate(date: Date, deltaDays: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + deltaDays);
}

function clampGoal(weeklyGoal: number): number {
  return Math.min(7, Math.max(1, Math.round(Number.isFinite(weeklyGoal) ? weeklyGoal : 4)));
}

/**
 * Calculates Zero-Guilt Weekly Streaks (Monday-Sunday local weeks).
 * Current week adds to the streak as soon as weeklyGoal is hit, without breaking mid-week.
 */
export function calculateWeeklyStreak(
  sessions: WorkoutSession[],
  weeklyGoal: number,
  nowMs: number = Date.now()
): WeeklyStreakSummary {
  const goal = clampGoal(weeklyGoal);
  const currentMonday = getMondayStartDate(resolveNowMs(nowMs));
  const currentWeekKey = toLocalDateKey(currentMonday.getTime());

  const activeDaysByWeek = new Map<string, Set<string>>();
  let earliestMondayMs = currentMonday.getTime();

  for (const s of sessions) {
    if (!s.isCompleted || !Number.isFinite(s.startedAt)) {
      continue;
    }
    const monday = getMondayStartDate(s.startedAt);
    const mondayMs = monday.getTime();
    if (mondayMs < earliestMondayMs) {
      earliestMondayMs = mondayMs;
    }
    const wk = toLocalDateKey(mondayMs);
    let set = activeDaysByWeek.get(wk);
    if (!set) {
      set = new Set<string>();
      activeDaysByWeek.set(wk, set);
    }
    set.add(toLocalDateKey(s.startedAt));
  }

  const currentDays = activeDaysByWeek.get(currentWeekKey) ?? new Set<string>();
  const weekDayCompleted: boolean[] = [];
  for (let i = 0; i < 7; i += 1) {
    const dayKey = toLocalDateKey(shiftDate(currentMonday, i).getTime());
    weekDayCompleted.push(currentDays.has(dayKey));
  }

  const activeDaysThisWeek = currentDays.size;
  const goalHitThisWeek = activeDaysThisWeek >= goal;

  let streakWeeks = 0;
  let cursor = goalHitThisWeek ? currentMonday : shiftDate(currentMonday, -7);

  while (cursor.getTime() >= earliestMondayMs) {
    const wk = toLocalDateKey(cursor.getTime());
    const count = activeDaysByWeek.get(wk)?.size ?? 0;
    if (count < goal) {
      break;
    }
    streakWeeks += 1;
    cursor = shiftDate(cursor, -7);
  }

  return {
    activeDaysThisWeek,
    weeklyGoal: goal,
    goalHitThisWeek,
    streakWeeks,
    weekDayCompleted,
  };
}

/**
 * Aggregates this week's completed workouts into the 4 PulseBalance pillars.
 */
export function calculateWeeklyBalance(
  sessions: WorkoutSession[],
  weeklyGoal: number,
  nowMs: number = Date.now()
): WeeklyBalanceSummary {
  const goal = clampGoal(weeklyGoal);
  const targetPerPillar = Math.max(1, Math.ceil(goal / 4));
  const weekStartKey = getWeekStartKey(resolveNowMs(nowMs));

  const counts: Record<Pillar4, number> = {
    strength: 0,
    cardio: 0,
    mobility: 0,
    sports: 0,
  };
  const seconds: Record<Pillar4, number> = {
    strength: 0,
    cardio: 0,
    mobility: 0,
    sports: 0,
  };

  let totalSessionsThisWeek = 0;
  let totalSecThisWeek = 0;

  for (const s of sessions) {
    if (!s.isCompleted || !Number.isFinite(s.startedAt) || getWeekStartKey(s.startedAt) !== weekStartKey) {
      continue;
    }
    if (!Object.prototype.hasOwnProperty.call(counts, s.pillar4)) {
      continue;
    }
    const safeDuration = Number.isFinite(s.durationSec) && s.durationSec > 0 ? s.durationSec : 0;
    counts[s.pillar4] += 1;
    seconds[s.pillar4] += safeDuration;
    totalSessionsThisWeek += 1;
    totalSecThisWeek += safeDuration;
  }

  const pillars = {} as Record<Pillar4, PillarBalanceItem>;
  for (const p of PILLAR_ORDER) {
    pillars[p] = {
      pillar: p,
      sessionCount: counts[p],
      totalMinutes: Math.round(seconds[p] / 60),
      fillRatio: Math.min(1, counts[p] / targetPerPillar),
    };
  }

  let neededPillar: Pillar4 = PILLAR_ORDER[0];
  for (const p of PILLAR_ORDER.slice(1)) {
    const cur = pillars[p];
    const best = pillars[neededPillar];
    if (
      cur.sessionCount < best.sessionCount ||
      (cur.sessionCount === best.sessionCount && cur.totalMinutes < best.totalMinutes)
    ) {
      neededPillar = p;
    }
  }

  return {
    weekStartKey,
    targetPerPillar,
    totalSessionsThisWeek,
    totalMinutesThisWeek: Math.round(totalSecThisWeek / 60),
    pillars,
    neededPillar,
  };
}
