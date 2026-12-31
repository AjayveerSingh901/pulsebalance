import type { Category9, Pillar4, Program, WorkoutSession } from '@/types/workout';

export type SuggestionTimeTarget = 10 | 25 | 45;
export type EnergyLevel = 'high' | 'normal' | 'tired';

export interface SuggestionOptions {
  favoriteCategories?: Category9[];
  timeTargetMin?: SuggestionTimeTarget;
  energy?: EnergyLevel;
  nowMs?: number;
}

export interface RankedSuggestion {
  program: Program;
  score: number;
  reason: string;
}

export interface SuggestionResult {
  primary: RankedSuggestion | null;
  alternatives: RankedSuggestion[];
  windowCounts: Record<Pillar4, number>;
  focusPillar: Pillar4;
}

const PILLAR_ORDER: Pillar4[] = ['strength', 'cardio', 'mobility', 'sports'];
const PILLAR_LABELS: Record<Pillar4, string> = {
  strength: 'Strength',
  cardio: 'Cardio',
  mobility: 'Mobility',
  sports: 'Sports',
};
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

interface RecentSummary {
  windowCounts: Record<Pillar4, number>;
  totalRecent: number;
  dominantPillar: Pillar4;
  dominantCount: number;
  lowestPillar: Pillar4;
  latestProgramId: string | null;
}

function summarizeRecentSessions(sessions: WorkoutSession[], nowMs: number): RecentSummary {
  const windowCounts: Record<Pillar4, number> = {
    strength: 0,
    cardio: 0,
    mobility: 0,
    sports: 0,
  };
  const windowStartMs = nowMs - SEVEN_DAYS_MS;

  let totalRecent = 0;
  let latestProgramId: string | null = null;
  let latestStartedAt = Number.NEGATIVE_INFINITY;

  for (const s of sessions) {
    if (!s.isCompleted || !Number.isFinite(s.startedAt) || s.startedAt > nowMs) {
      continue;
    }
    if (
      s.programId &&
      s.startedAt >= windowStartMs &&
      s.startedAt >= latestStartedAt
    ) {
      latestStartedAt = s.startedAt;
      latestProgramId = s.programId;
    }
    if (
      s.startedAt >= windowStartMs &&
      Object.prototype.hasOwnProperty.call(windowCounts, s.pillar4)
    ) {
      windowCounts[s.pillar4] += 1;
      totalRecent += 1;
    }
  }

  let dominantPillar: Pillar4 = PILLAR_ORDER[0];
  let lowestPillar: Pillar4 = PILLAR_ORDER[0];
  for (const p of PILLAR_ORDER.slice(1)) {
    if (windowCounts[p] > windowCounts[dominantPillar]) {
      dominantPillar = p;
    }
    if (windowCounts[p] < windowCounts[lowestPillar]) {
      lowestPillar = p;
    }
  }

  return {
    windowCounts,
    totalRecent,
    dominantPillar,
    dominantCount: windowCounts[dominantPillar],
    lowestPillar,
    latestProgramId,
  };
}

function getSafeDurationMin(program: Program): number {
  return Number.isFinite(program.durationMin) && program.durationMin > 0
    ? Math.round(program.durationMin)
    : 20;
}

function scoreEnergyAlignment(
  program: Program,
  durationMin: number,
  energy: EnergyLevel,
  timeTargetMin: SuggestionTimeTarget
): number {
  if (energy === 'tired') {
    let pts = program.pillar4 === 'mobility' ? 28 : -12;
    if (program.category9 === 'yoga' || program.category9 === 'stretching') {
      pts += 6;
    } else if (program.category9 === 'home') {
      pts += 3;
    }
    if (durationMin <= 15) {
      pts += 10;
    } else {
      pts += Math.max(-18, 10 - (durationMin - 15) * 0.8);
    }
    if (program.difficulty === 'beginner') {
      pts += 6;
    } else if (program.difficulty === 'all') {
      pts += 4;
    } else {
      pts -= 4;
    }
    return pts;
  }

  if (energy === 'high') {
    let pts = program.pillar4 === 'mobility' ? -6 : 16;
    if (program.difficulty === 'intermediate') {
      pts += 6;
    } else if (program.difficulty === 'all') {
      pts += 3;
    }
    if (durationMin >= 25 && timeTargetMin >= 25) {
      pts += 6;
    }
    return pts;
  }

  return program.difficulty === 'intermediate' ? 1 : 3;
}

function scoreTimeFit(durationMin: number, timeTargetMin: SuggestionTimeTarget): number {
  if (durationMin > timeTargetMin + 5) {
    return Math.max(-60, 12 - (durationMin - timeTargetMin) * 2.4);
  }
  const penalty =
    durationMin > timeTargetMin
      ? (durationMin - timeTargetMin) * 1.4
      : (timeTargetMin - durationMin) * 0.9;
  return Math.max(-30, 26 - penalty);
}

function buildReason(
  program: Program,
  durationMin: number,
  summary: RecentSummary,
  timeTargetMin: SuggestionTimeTarget,
  energy: EnergyLevel
): string {
  const pillarName = PILLAR_LABELS[program.pillar4] ?? 'Workout';
  const programCount = summary.windowCounts[program.pillar4] ?? 0;
  const fitsWindow = durationMin <= timeTargetMin + 5;

  if (energy === 'tired') {
    if (summary.dominantCount > 0 && summary.dominantPillar !== program.pillar4) {
      const domName = PILLAR_LABELS[summary.dominantPillar];
      const unit = summary.dominantCount === 1 ? 'session' : 'sessions';
      return `${summary.dominantCount} ${domName} ${unit} logged + Tired — ${durationMin}m ${pillarName} keeps you balanced`;
    }
    return `Low energy day — ${durationMin}m ${pillarName} keeps your streak moving gently`;
  }

  if (programCount === 0 && summary.totalRecent > 0) {
    return fitsWindow
      ? `No ${pillarName} in 7 days — ${durationMin}m fits your ${timeTargetMin}m window`
      : `No ${pillarName} in 7 days — closest match is ${durationMin}m`;
  }

  if (energy === 'high') {
    return `High energy + ${timeTargetMin}m target — ${durationMin}m ${pillarName} boosts your week`;
  }

  if (summary.totalRecent === 0) {
    return fitsWindow
      ? `Fresh start — ${durationMin}m ${pillarName} fits your ${timeTargetMin}m schedule`
      : `Fresh start — ${durationMin}m ${pillarName} is the closest available option`;
  }

  const unit = programCount === 1 ? 'session' : 'sessions';
  return `${programCount} ${pillarName} ${unit} in the last 7 days — ${durationMin}m fits today`;
}

/**
 * Ranks available programs completely offline using 7-day 4-pillar deficit,
 * Time (10m/25m/45m) and Energy (High/Normal/Tired) preferences, and onboarding favorites.
 */
export function suggestWorkout(
  programs: Program[],
  recentSessions: WorkoutSession[],
  options: SuggestionOptions = {}
): SuggestionResult {
  const nowMs = Number.isFinite(options.nowMs) ? (options.nowMs as number) : Date.now();
  const timeTargetMin: SuggestionTimeTarget = options.timeTargetMin ?? 25;
  const energy: EnergyLevel = options.energy ?? 'normal';
  const favoriteSet = new Set<Category9>(options.favoriteCategories ?? []);

  const summary = summarizeRecentSessions(recentSessions, nowMs);
  const focusPillar: Pillar4 = energy === 'tired' ? 'mobility' : summary.lowestPillar;

  if (programs.length === 0) {
    return {
      primary: null,
      alternatives: [],
      windowCounts: summary.windowCounts,
      focusPillar,
    };
  }

  const ranked: RankedSuggestion[] = programs.map((program) => {
    const durationMin = getSafeDurationMin(program);
    const pillarCount = summary.windowCounts[program.pillar4] ?? 0;
    const deficit = summary.dominantCount - pillarCount;

    let score = deficit * 14;
    if (pillarCount === 0) {
      score += 8;
    }
    score += scoreEnergyAlignment(program, durationMin, energy, timeTargetMin);
    score += scoreTimeFit(durationMin, timeTargetMin);
    if (favoriteSet.has(program.category9)) {
      score += 5;
    }
    if (programs.length > 1 && summary.latestProgramId === program.id) {
      score -= 45;
    }

    return {
      program,
      score: Number(score.toFixed(2)),
      reason: buildReason(program, durationMin, summary, timeTargetMin, energy),
    };
  });

  ranked.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    const diffA = Math.abs(getSafeDurationMin(a.program) - timeTargetMin);
    const diffB = Math.abs(getSafeDurationMin(b.program) - timeTargetMin);
    if (diffA !== diffB) {
      return diffA - diffB;
    }
    return a.program.title.localeCompare(b.program.title);
  });

  return {
    primary: ranked[0] ?? null,
    alternatives: ranked.slice(1, 4),
    windowCounts: summary.windowCounts,
    focusPillar,
  };
}
