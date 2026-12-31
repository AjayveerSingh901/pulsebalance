import { create } from 'zustand';

import {
  clearActiveDraft,
  getPreviousExerciseSets,
  saveActiveDraft,
  saveCompletedSession,
  type PrHighlight,
} from '@/db/sessionRepo';
import { cancelAllTimerAlerts } from '@/services/timerService';
import { formatClockSec, formatDurationLabel } from '@/services/unitConverter';
import {
  CATEGORY_TO_PILLAR,
  type ActiveDraft,
  type Category9,
  type EffortLevel,
  type EngineType,
  type Exercise,
  type Pillar4,
  type ProgramWithItems,
  type SetLog,
  type WorkoutSession,
  type WorkoutSessionWithSets,
} from '@/types/workout';
import { createId } from '@/utils/id';

export interface WorkoutSetEntry {
  id: string;
  setNumber: number;
  weightKg: number | null;
  reps: number | null;
  durationSec: number | null;
  isCompleted: boolean;
  isWarmup?: boolean;
  prevWeightKg: number | null;
  prevReps: number | null;
}

export interface WorkoutExerciseBlock {
  id: string;
  exerciseId: string | null;
  name: string;
  equipment: string;
  formCue: string;
  note?: string;
  workSec: number;
  restSec: number;
  sets: WorkoutSetEntry[];
}

export interface RestTimerState {
  targetEndMs: number | null;
  pausedRemainingMs: number | null;
  totalDurationSec: number;
}

export interface GuidedCursorState {
  exerciseIndex: number;
  phase: 'work' | 'rest';
  targetEndMs: number | null;
  pausedRemainingMs: number | null;
}

export interface StopwatchState {
  startedAtMs: number | null;
  accumulatedMs: number;
  lapsMs: number[];
  manualDurationSec: number | null;
}

export interface ActiveWorkoutDraft {
  version: 1;
  draftId: string;
  programId: string | null;
  title: string;
  category9: Category9;
  pillar4: Pillar4;
  engineType: EngineType;
  startedAtMs: number;
  defaultRestSec: number;
  notes: string;
  distanceMeters: number | null;
  effort: EffortLevel | null;
  exercises: WorkoutExerciseBlock[];
  restTimer: RestTimerState;
  guidedCursor: GuidedCursorState;
  stopwatch: StopwatchState;
}

export interface StartBlankWorkoutInput {
  title: string;
  category9: Category9;
  engineType: EngineType;
  defaultRestSec?: number;
  exercises?: {
    exercise: Exercise;
    targetSets?: number;
    targetReps?: number;
    workSec?: number;
    restSec?: number;
  }[];
}

export interface PreviousSetHint {
  setNumber: number;
  weightKg: number | null;
  reps: number | null;
}

export interface FinishWorkoutResult {
  session: WorkoutSession;
  sets: SetLog[];
  newPrCount: number;
  prHighlights: PrHighlight[];
}

export interface StartFromSessionResult {
  skippedCount: number;
}

interface WorkoutStoreState {
  draft: ActiveWorkoutDraft | null;
  saving: boolean;
  lastError: string | null;
  lastCompletedSummary: FinishWorkoutResult | null;

  startFromProgram: (program: ProgramWithItems, defaultRestSec?: number) => Promise<void>;
  startBlankWorkout: (input: StartBlankWorkoutInput) => Promise<void>;
  startFromSession: (
    session: WorkoutSessionWithSets,
    options: {
      validExercises: Map<string, Exercise>;
      defaultRestSec?: number;
      programRestByExerciseId?: Map<string, number>;
    }
  ) => Promise<StartFromSessionResult>;
  hydrateFromDraft: (row: ActiveDraft) => ActiveWorkoutDraft | null;
  clearLastCompletedSummary: () => void;

  toggleSetComplete: (exerciseIndex: number, setIndex: number) => void;
  toggleSetWarmup: (exerciseIndex: number, setIndex: number) => void;
  updateExerciseNote: (exerciseIndex: number, note: string) => void;
  updateSetInput: (
    exerciseIndex: number,
    setIndex: number,
    patch: { weightKg?: number | null; reps?: number | null; durationSec?: number | null }
  ) => void;
  addSet: (exerciseIndex: number) => void;
  removeSet: (exerciseIndex: number, setIndex: number) => void;
  addExercise: (
    exercise: Exercise,
    options?: { targetSets?: number; targetReps?: number; workSec?: number; restSec?: number }
  ) => void;
  swapExercise: (exerciseIndex: number, newExercise: Exercise) => Promise<void>;

  startRestTimer: (durationSec?: number) => void;
  adjustRestTimer: (deltaSec: number) => void;
  skipRestTimer: () => void;

  pauseGuidedTimer: () => void;
  resumeGuidedTimer: () => void;
  advanceGuidedStep: (options?: { markDone?: boolean; skipRest?: boolean }) => boolean;
  prevGuidedStep: () => void;

  updateSessionMeta: (
    patch: Partial<
      Pick<ActiveWorkoutDraft, 'title' | 'notes' | 'distanceMeters' | 'effort' | 'stopwatch'>
    >,
    immediate?: boolean
  ) => void;

  flushDraftPersistence: () => Promise<void>;
  discardDraft: () => Promise<void>;
  finishWorkout: () => Promise<FinishWorkoutResult>;
}

const INPUT_DEBOUNCE_MS = 400;

let persistQueue: Promise<void> = Promise.resolve();
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let startGeneration = 0;
const swapGenerations = new Map<string, number>();

function clearDebounceTimer(): void {
  if (debounceTimer !== null) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
}

function enqueueDbTask(task: () => Promise<void>): Promise<void> {
  persistQueue = persistQueue.then(task).catch(() => {
    // Keep queue alive if an individual draft write fails
  });
  return persistQueue;
}

function persistDraftSnapshot(
  draft: ActiveWorkoutDraft | null,
  setError: (msg: string | null) => void
): Promise<void> {
  if (!draft) {
    return Promise.resolve();
  }
  const serialized = JSON.stringify(draft);
  const engine = draft.engineType;
  return enqueueDbTask(async () => {
    try {
      await saveActiveDraft(engine, serialized);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save workout draft.');
    }
  });
}

function buildSetsFromPrev(
  targetSets: number,
  targetReps: number,
  prevSets: PreviousSetHint[],
  leaveRepsNullWhenUnset = false
): WorkoutSetEntry[] {
  const count = Math.max(1, targetSets);
  const entries: WorkoutSetEntry[] = [];
  for (let i = 0; i < count; i += 1) {
    const setNumber = i + 1;
    // Match non-warmup previous sets sequentially so prior warm-ups never shift or duplicate hints.
    const prev = prevSets[i];
    entries.push({
      id: createId(),
      setNumber,
      weightKg: prev?.weightKg ?? null,
      reps:
        prev?.reps ??
        (leaveRepsNullWhenUnset ? null : targetReps > 0 ? targetReps : null),
      durationSec: null,
      isCompleted: false,
      prevWeightKg: prev?.weightKg ?? null,
      prevReps: prev?.reps ?? null,
    });
  }
  return entries;
}

async function fetchPreviousSetsMap(
  exerciseIds: string[]
): Promise<Map<string, PreviousSetHint[]>> {
  const uniqueIds = Array.from(new Set(exerciseIds));
  const pairs = await Promise.all(
    uniqueIds.map(async (id): Promise<[string, PreviousSetHint[]]> => {
      try {
        const rows = await getPreviousExerciseSets(id);
        return [id, rows];
      } catch {
        return [id, []];
      }
    })
  );
  return new Map<string, PreviousSetHint[]>(pairs);
}

function createInitialDraft(params: {
  programId: string | null;
  title: string;
  category9: Category9;
  pillar4: Pillar4;
  engineType: EngineType;
  defaultRestSec: number;
  exercises: WorkoutExerciseBlock[];
}): ActiveWorkoutDraft {
  const now = Date.now();
  const firstWorkSec =
    params.exercises[0]?.workSec && params.exercises[0].workSec > 0
      ? params.exercises[0].workSec
      : 30;
  const shouldAutoStartGuided =
    params.engineType === 'guided_timer' && params.exercises.length > 0;
  return {
    version: 1,
    draftId: createId(),
    programId: params.programId,
    title: params.title,
    category9: params.category9,
    pillar4: params.pillar4,
    engineType: params.engineType,
    startedAtMs: now,
    defaultRestSec: params.defaultRestSec,
    notes: '',
    distanceMeters: null,
    effort: null,
    exercises: params.exercises,
    restTimer: {
      targetEndMs: null,
      pausedRemainingMs: null,
      totalDurationSec: 0,
    },
    guidedCursor: {
      exerciseIndex: 0,
      phase: 'work',
      targetEndMs: shouldAutoStartGuided ? now + firstWorkSec * 1000 : null,
      pausedRemainingMs: null,
    },
    stopwatch: {
      startedAtMs: params.engineType === 'session_log' ? now : null,
      accumulatedMs: 0,
      lapsMs: [],
      manualDurationSec: null,
    },
  };
}

function clampRestSec(sec: number | undefined, fallback = 90): number {
  const raw = typeof sec === 'number' && Number.isFinite(sec) ? sec : fallback;
  return Math.min(600, Math.max(0, Math.round(raw)));
}

function sanitizeNullableNonNegative(
  value: number | null | undefined,
  roundInt = false
): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (!Number.isFinite(value) || value < 0) {
    return null;
  }
  return roundInt ? Math.round(value) : value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function normalizeEngine(raw: unknown, fallback: EngineType): EngineType {
  if (raw === 'set_rep' || raw === 'guided_timer' || raw === 'session_log') {
    return raw;
  }
  return fallback;
}

function normalizeCategory(raw: unknown): Category9 {
  if (typeof raw === 'string' && raw in CATEGORY_TO_PILLAR) {
    return raw as Category9;
  }
  return 'strength';
}

export function parseActiveDraftPayload(row: ActiveDraft): ActiveWorkoutDraft | null {
  try {
    const parsed: unknown = JSON.parse(row.payloadJson);
    if (!isRecord(parsed) || typeof parsed.title !== 'string' || !parsed.title.trim()) {
      return null;
    }

    const category9 = normalizeCategory(parsed.category9);
    const engineType = normalizeEngine(parsed.engineType, row.engineType);
    const pillar4: Pillar4 =
      parsed.pillar4 === 'strength' ||
      parsed.pillar4 === 'cardio' ||
      parsed.pillar4 === 'mobility' ||
      parsed.pillar4 === 'sports'
        ? parsed.pillar4
        : CATEGORY_TO_PILLAR[category9];

    const rawExercises = Array.isArray(parsed.exercises) ? parsed.exercises : [];
    const exercises: WorkoutExerciseBlock[] = rawExercises
      .filter((item): item is Record<string, unknown> => isRecord(item) && typeof item.name === 'string')
      .map((ex) => {
        const rawSets = Array.isArray(ex.sets) ? ex.sets : [];
        const sets: WorkoutSetEntry[] = rawSets
          .filter((s): s is Record<string, unknown> => isRecord(s))
          .map((s, idx) => ({
            id: typeof s.id === 'string' ? s.id : createId(),
            setNumber: typeof s.setNumber === 'number' && Number.isFinite(s.setNumber) ? s.setNumber : idx + 1,
            weightKg: typeof s.weightKg === 'number' && Number.isFinite(s.weightKg) ? s.weightKg : null,
            reps: typeof s.reps === 'number' && Number.isFinite(s.reps) ? s.reps : null,
            durationSec:
              typeof s.durationSec === 'number' && Number.isFinite(s.durationSec)
                ? s.durationSec
                : null,
            isCompleted: Boolean(s.isCompleted),
            isWarmup: Boolean(s.isWarmup),
            prevWeightKg:
              typeof s.prevWeightKg === 'number' && Number.isFinite(s.prevWeightKg)
                ? s.prevWeightKg
                : null,
            prevReps:
              typeof s.prevReps === 'number' && Number.isFinite(s.prevReps) ? s.prevReps : null,
          }));

        return {
          id: typeof ex.id === 'string' ? ex.id : createId(),
          exerciseId: typeof ex.exerciseId === 'string' ? ex.exerciseId : null,
          name: String(ex.name),
          equipment: typeof ex.equipment === 'string' ? ex.equipment : 'None',
          formCue: typeof ex.formCue === 'string' ? ex.formCue : '',
          note: typeof ex.note === 'string' ? ex.note : '',
          workSec: typeof ex.workSec === 'number' && Number.isFinite(ex.workSec) ? ex.workSec : 0,
          restSec: typeof ex.restSec === 'number' && Number.isFinite(ex.restSec) ? ex.restSec : 90,
          sets,
        };
      });

    const rt = isRecord(parsed.restTimer) ? parsed.restTimer : {};
    const gc = isRecord(parsed.guidedCursor) ? parsed.guidedCursor : {};
    const sw = isRecord(parsed.stopwatch) ? parsed.stopwatch : {};

    return {
      version: 1,
      draftId: typeof parsed.draftId === 'string' ? parsed.draftId : createId(),
      programId: typeof parsed.programId === 'string' ? parsed.programId : null,
      title: parsed.title.trim(),
      category9,
      pillar4,
      engineType,
      startedAtMs:
        typeof parsed.startedAtMs === 'number' && Number.isFinite(parsed.startedAtMs)
          ? parsed.startedAtMs
          : row.updatedAt,
      defaultRestSec:
        typeof parsed.defaultRestSec === 'number' && Number.isFinite(parsed.defaultRestSec)
          ? parsed.defaultRestSec
          : 90,
      notes: typeof parsed.notes === 'string' ? parsed.notes : '',
      distanceMeters:
        typeof parsed.distanceMeters === 'number' && Number.isFinite(parsed.distanceMeters)
          ? parsed.distanceMeters
          : null,
      effort:
        parsed.effort === 'easy' || parsed.effort === 'moderate' || parsed.effort === 'hard'
          ? parsed.effort
          : null,
      exercises,
      restTimer: {
        targetEndMs:
          typeof rt.targetEndMs === 'number' && Number.isFinite(rt.targetEndMs)
            ? rt.targetEndMs
            : null,
        pausedRemainingMs:
          typeof rt.pausedRemainingMs === 'number' && Number.isFinite(rt.pausedRemainingMs)
            ? rt.pausedRemainingMs
            : null,
        totalDurationSec:
          typeof rt.totalDurationSec === 'number' && Number.isFinite(rt.totalDurationSec)
            ? rt.totalDurationSec
            : 0,
      },
      guidedCursor: {
        exerciseIndex:
          typeof gc.exerciseIndex === 'number' && Number.isFinite(gc.exerciseIndex)
            ? gc.exerciseIndex
            : 0,
        phase: gc.phase === 'rest' ? 'rest' : 'work',
        targetEndMs:
          typeof gc.targetEndMs === 'number' && Number.isFinite(gc.targetEndMs)
            ? gc.targetEndMs
            : null,
        pausedRemainingMs:
          typeof gc.pausedRemainingMs === 'number' && Number.isFinite(gc.pausedRemainingMs)
            ? gc.pausedRemainingMs
            : null,
      },
      stopwatch: {
        startedAtMs:
          typeof sw.startedAtMs === 'number' && Number.isFinite(sw.startedAtMs)
            ? sw.startedAtMs
            : null,
        accumulatedMs:
          typeof sw.accumulatedMs === 'number' && Number.isFinite(sw.accumulatedMs)
            ? sw.accumulatedMs
            : 0,
        lapsMs: Array.isArray(sw.lapsMs)
          ? sw.lapsMs.filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
          : [],
        manualDurationSec:
          typeof sw.manualDurationSec === 'number' && Number.isFinite(sw.manualDurationSec)
            ? sw.manualDurationSec
            : null,
      },
    };
  } catch {
    return null;
  }
}

export function formatActiveDraftSummary(row: ActiveDraft): {
  title: string;
  progressLabel: string;
} {
  const parsed = parseActiveDraftPayload(row);
  if (!parsed) {
    const fallbackTitle =
      row.engineType === 'set_rep'
        ? 'Set & Rep Workout'
        : row.engineType === 'guided_timer'
          ? 'Guided Timer Routine'
          : 'Activity Session';
    return { title: fallbackTitle, progressLabel: 'Saved unfinished draft' };
  }

  if (parsed.engineType === 'set_rep') {
    let totalSets = 0;
    let completedSets = 0;
    for (const ex of parsed.exercises) {
      totalSets += ex.sets.length;
      completedSets += ex.sets.filter((s) => s.isCompleted).length;
    }
    const progressLabel =
      totalSets > 0
        ? `${completedSets}/${totalSets} sets done`
        : `${parsed.exercises.length} exercises`;
    return { title: parsed.title, progressLabel };
  }

  if (parsed.engineType === 'guided_timer') {
    const total = parsed.exercises.length;
    const step =
      total > 0 ? Math.min(total, Math.max(0, parsed.guidedCursor.exerciseIndex) + 1) : 0;
    const progressLabel = total > 0 ? `Step ${step} of ${total}` : 'Guided interval draft';
    return { title: parsed.title, progressLabel };
  }

  const liveRunningMs =
    parsed.stopwatch.startedAtMs !== null
      ? Math.max(0, Date.now() - parsed.stopwatch.startedAtMs)
      : 0;
  const elapsedSec =
    parsed.stopwatch.manualDurationSec ??
    Math.max(0, Math.round((parsed.stopwatch.accumulatedMs + liveRunningMs) / 1000));
  const progressLabel =
    elapsedSec > 0 ? `${formatDurationLabel(elapsedSec)} logged` : 'Session draft saved';
  return { title: parsed.title, progressLabel };
}

export const useWorkoutStore = create<WorkoutStoreState>((set, get) => {
  const setError = (lastError: string | null) => set({ lastError });

  const schedulePersist = (delayMs: number) => {
    clearDebounceTimer();
    if (delayMs <= 0) {
      void persistDraftSnapshot(get().draft, setError);
      return;
    }
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      void persistDraftSnapshot(get().draft, setError);
    }, delayMs);
  };

  return {
    draft: null,
    saving: false,
    lastError: null,
    lastCompletedSummary: null,

    clearLastCompletedSummary: () => {
      set({ lastCompletedSummary: null });
    },

    startFromProgram: async (program, defaultRestSec = 90) => {
      if (get().saving) {
        return;
      }
      const startGen = ++startGeneration;
      const restDefault = clampRestSec(defaultRestSec);
      const prevMap = await fetchPreviousSetsMap(program.items.map((item) => item.exerciseId));
      if (startGen !== startGeneration || get().saving) {
        return;
      }

      const exercises: WorkoutExerciseBlock[] = program.items.map((item) => {
        const prev = prevMap.get(item.exerciseId) ?? [];
        const isGuided = program.engineType === 'guided_timer';
        const effectiveWorkSec = isGuided && item.workSec <= 0 ? 30 : item.workSec;
        const baseSets = buildSetsFromPrev(item.targetSets, item.targetReps, prev);
        return {
          id: createId(),
          exerciseId: item.exerciseId,
          name: item.exerciseName,
          equipment: item.equipment,
          formCue: item.formCue,
          note: (item.notes ?? '').trim().slice(0, 240),
          workSec: effectiveWorkSec,
          restSec: isGuided
            ? clampRestSec(item.restSec, 0)
            : item.restSec > 0
              ? item.restSec
              : restDefault,
          sets: isGuided
            ? baseSets.map((s) => ({ ...s, durationSec: effectiveWorkSec }))
            : baseSets,
        };
      });

      const draft = createInitialDraft({
        programId: program.id,
        title: program.title,
        category9: program.category9,
        pillar4: program.pillar4,
        engineType: program.engineType,
        defaultRestSec: restDefault,
        exercises,
      });

      clearDebounceTimer();
      void cancelAllTimerAlerts();
      set({ draft, lastError: null });
      await persistDraftSnapshot(draft, setError);
    },

    startBlankWorkout: async (input) => {
      if (get().saving) {
        return;
      }
      const startGen = ++startGeneration;
      const restDefault = clampRestSec(input.defaultRestSec);
      const rawExercises = input.exercises ?? [];
      const prevMap = await fetchPreviousSetsMap(rawExercises.map((item) => item.exercise.id));
      if (startGen !== startGeneration || get().saving) {
        return;
      }

      const isGuided = input.engineType === 'guided_timer';
      const exercises: WorkoutExerciseBlock[] = rawExercises.map((item) => {
        const prev = prevMap.get(item.exercise.id) ?? [];
        const rawWorkSec = item.workSec ?? 45;
        const effectiveWorkSec = isGuided && rawWorkSec <= 0 ? 30 : rawWorkSec;
        const baseSets = buildSetsFromPrev(
          item.targetSets ?? (isGuided ? 1 : 3),
          item.targetReps ?? (isGuided ? 1 : 10),
          prev
        );
        return {
          id: createId(),
          exerciseId: item.exercise.id,
          name: item.exercise.name,
          equipment: item.exercise.equipment,
          formCue: item.exercise.formCue,
          workSec: effectiveWorkSec,
          restSec: isGuided
            ? clampRestSec(item.restSec, 0)
            : clampRestSec(item.restSec, restDefault),
          sets: isGuided
            ? baseSets.map((s) => ({ ...s, durationSec: effectiveWorkSec }))
            : baseSets,
        };
      });

      const draft = createInitialDraft({
        programId: null,
        title: input.title.trim() || 'Quick Workout',
        category9: input.category9,
        pillar4: CATEGORY_TO_PILLAR[input.category9],
        engineType: input.engineType,
        defaultRestSec: restDefault,
        exercises,
      });

      clearDebounceTimer();
      void cancelAllTimerAlerts();
      set({ draft, lastError: null });
      await persistDraftSnapshot(draft, setError);
    },

    startFromSession: async (session, options) => {
      if (get().saving) {
        return { skippedCount: 0 };
      }
      const startGen = ++startGeneration;
      const restDefault = clampRestSec(options.defaultRestSec);

      if (session.engineType === 'session_log') {
        const draft = createInitialDraft({
          programId: session.programId,
          title: session.title.trim() || 'Quick Session',
          category9: session.category9,
          pillar4: session.pillar4,
          engineType: 'session_log',
          defaultRestSec: restDefault,
          exercises: [],
        });
        clearDebounceTimer();
        void cancelAllTimerAlerts();
        set({ draft, lastError: null });
        await persistDraftSnapshot(draft, setError);
        return { skippedCount: 0 };
      }

      const isGuided = session.engineType === 'guided_timer';
      const groups: {
        exerciseId: string | null;
        name: string;
        sets: SetLog[];
      }[] = [];
      for (const s of session.sets) {
        const last = groups[groups.length - 1];
        if (
          !isGuided &&
          last &&
          last.exerciseId === s.exerciseId &&
          last.name === s.exerciseNameSnap
        ) {
          last.sets.push(s);
        } else {
          groups.push({
            exerciseId: s.exerciseId,
            name: s.exerciseNameSnap,
            sets: [s],
          });
        }
      }

      const validGroups: { exercise: Exercise; sets: SetLog[] }[] = [];
      let skippedCount = 0;
      for (const g of groups) {
        const ex = g.exerciseId ? options.validExercises.get(g.exerciseId) : undefined;
        if (!ex) {
          skippedCount += 1;
          continue;
        }
        validGroups.push({ exercise: ex, sets: g.sets });
      }

      if (validGroups.length === 0) {
        throw new Error(
          'None of the exercises from this workout exist in your library anymore.'
        );
      }

      const prevMap = isGuided
        ? new Map<string, PreviousSetHint[]>()
        : await fetchPreviousSetsMap(validGroups.map((g) => g.exercise.id));
      if (startGen !== startGeneration || get().saving) {
        return { skippedCount };
      }

      const exercises: WorkoutExerciseBlock[] = validGroups.map(({ exercise, sets }) => {
        const restFromProg = options.programRestByExerciseId?.get(exercise.id);
        const carriedNote =
          sets
            .map((s) => (s.note ?? '').trim())
            .find((n) => n.length > 0)
            ?.slice(0, 240) ?? '';

        if (isGuided) {
          const rawWorkSec = sets[0]?.durationSec ?? 30;
          const workSec = rawWorkSec > 0 ? rawWorkSec : 30;
          return {
            id: createId(),
            exerciseId: exercise.id,
            name: exercise.name,
            equipment: exercise.equipment,
            formCue: exercise.formCue,
            note: carriedNote,
            workSec,
            restSec: clampRestSec(restFromProg, 0),
            sets: [
              {
                id: createId(),
                setNumber: 1,
                weightKg: null,
                reps: 1,
                durationSec: workSec,
                isCompleted: false,
                isWarmup: false,
                prevWeightKg: null,
                prevReps: null,
              },
            ],
          };
        }

        const prev = prevMap.get(exercise.id) ?? [];
        let workingIdx = 0;
        const nextSets: WorkoutSetEntry[] = sets.map((s, sIdx) => {
          const isWarmup = Boolean(s.isWarmup);
          const hint = isWarmup ? undefined : prev[workingIdx++];
          return {
            id: createId(),
            setNumber: sIdx + 1,
            weightKg: s.weightKg,
            reps: s.reps,
            durationSec: s.durationSec,
            isCompleted: false,
            isWarmup,
            prevWeightKg: hint?.weightKg ?? null,
            prevReps: hint?.reps ?? null,
          };
        });

        return {
          id: createId(),
          exerciseId: exercise.id,
          name: exercise.name,
          equipment: exercise.equipment,
          formCue: exercise.formCue,
          note: carriedNote,
          workSec: 0,
          restSec:
            typeof restFromProg === 'number' && restFromProg > 0
              ? restFromProg
              : restDefault,
          sets: nextSets,
        };
      });

      const draft = createInitialDraft({
        programId: session.programId,
        title: session.title.trim() || 'Repeated Workout',
        category9: session.category9,
        pillar4: session.pillar4,
        engineType: session.engineType,
        defaultRestSec: restDefault,
        exercises,
      });

      clearDebounceTimer();
      void cancelAllTimerAlerts();
      set({ draft, lastError: null });
      await persistDraftSnapshot(draft, setError);
      return { skippedCount };
    },

    hydrateFromDraft: (row) => {
      clearDebounceTimer();
      const parsed = parseActiveDraftPayload(row);
      if (!parsed) {
        return null;
      }
      set({ draft: parsed, lastError: null });
      return parsed;
    },

    toggleSetComplete: (exerciseIndex, setIndex) => {
      if (get().saving) {
        return;
      }
      const current = get().draft;
      if (!current || !current.exercises[exerciseIndex]?.sets[setIndex]) {
        return;
      }

      const targetExercise = current.exercises[exerciseIndex];
      const targetSet = targetExercise.sets[setIndex];
      const nextCompleted = !targetSet.isCompleted;

      const nextExercises = current.exercises.map((ex, eIdx) => {
        if (eIdx !== exerciseIndex) {
          return ex;
        }
        return {
          ...ex,
          sets: ex.sets.map((s, sIdx) =>
            sIdx === setIndex ? { ...s, isCompleted: nextCompleted } : s
          ),
        };
      });

      let nextRestTimer = current.restTimer;
      if (nextCompleted) {
        const restSec = clampRestSec(targetExercise.restSec, current.defaultRestSec);
        if (restSec > 0) {
          nextRestTimer = {
            targetEndMs: Date.now() + restSec * 1000,
            pausedRemainingMs: null,
            totalDurationSec: restSec,
          };
        }
      }

      set({
        draft: {
          ...current,
          exercises: nextExercises,
          restTimer: nextRestTimer,
        },
      });
      schedulePersist(0);
    },

    toggleSetWarmup: (exerciseIndex, setIndex) => {
      if (get().saving) {
        return;
      }
      const current = get().draft;
      if (!current || !current.exercises[exerciseIndex]?.sets[setIndex]) {
        return;
      }

      const nextExercises = current.exercises.map((ex, eIdx) => {
        if (eIdx !== exerciseIndex) {
          return ex;
        }
        return {
          ...ex,
          sets: ex.sets.map((s, sIdx) =>
            sIdx === setIndex ? { ...s, isWarmup: !s.isWarmup } : s
          ),
        };
      });

      set({ draft: { ...current, exercises: nextExercises } });
      schedulePersist(0);
    },

    updateExerciseNote: (exerciseIndex, note) => {
      if (get().saving) {
        return;
      }
      const current = get().draft;
      if (!current || !current.exercises[exerciseIndex]) {
        return;
      }

      const nextExercises = current.exercises.map((ex, eIdx) =>
        eIdx === exerciseIndex ? { ...ex, note: note.slice(0, 240) } : ex
      );

      set({ draft: { ...current, exercises: nextExercises } });
      schedulePersist(400);
    },

    updateSetInput: (exerciseIndex, setIndex, patch) => {
      if (get().saving) {
        return;
      }
      const current = get().draft;
      if (!current || !current.exercises[exerciseIndex]?.sets[setIndex]) {
        return;
      }

      const nextExercises = current.exercises.map((ex, eIdx) => {
        if (eIdx !== exerciseIndex) {
          return ex;
        }
        return {
          ...ex,
          sets: ex.sets.map((s, sIdx) =>
            sIdx === setIndex
              ? {
                  ...s,
                  weightKg:
                    patch.weightKg !== undefined
                      ? sanitizeNullableNonNegative(patch.weightKg)
                      : s.weightKg,
                  reps:
                    patch.reps !== undefined
                      ? sanitizeNullableNonNegative(patch.reps, true)
                      : s.reps,
                  durationSec:
                    patch.durationSec !== undefined
                      ? sanitizeNullableNonNegative(patch.durationSec, true)
                      : s.durationSec,
                }
              : s
          ),
        };
      });

      set({ draft: { ...current, exercises: nextExercises } });
      schedulePersist(INPUT_DEBOUNCE_MS);
    },

    addSet: (exerciseIndex) => {
      if (get().saving) {
        return;
      }
      const current = get().draft;
      const target = current?.exercises[exerciseIndex];
      if (!current || !target) {
        return;
      }

      const lastSet = target.sets[target.sets.length - 1];
      const nextSet: WorkoutSetEntry = {
        id: createId(),
        setNumber: target.sets.length + 1,
        weightKg: lastSet?.weightKg ?? null,
        reps: lastSet?.reps ?? 10,
        durationSec: null,
        isCompleted: false,
        prevWeightKg: null,
        prevReps: null,
      };

      const nextExercises = current.exercises.map((ex, idx) =>
        idx === exerciseIndex ? { ...ex, sets: [...ex.sets, nextSet] } : ex
      );

      set({ draft: { ...current, exercises: nextExercises } });
      schedulePersist(0);
    },

    removeSet: (exerciseIndex, setIndex) => {
      if (get().saving) {
        return;
      }
      const current = get().draft;
      const target = current?.exercises[exerciseIndex];
      if (!current || !target || !target.sets[setIndex]) {
        return;
      }

      const remaining = target.sets
        .filter((_, idx) => idx !== setIndex)
        .map((s, idx) => ({ ...s, setNumber: idx + 1 }));

      const nextExercises = current.exercises.map((ex, idx) =>
        idx === exerciseIndex ? { ...ex, sets: remaining } : ex
      );

      set({ draft: { ...current, exercises: nextExercises } });
      schedulePersist(0);
    },

    addExercise: (exercise, options) => {
      if (get().saving) {
        return;
      }
      const current = get().draft;
      if (!current) {
        return;
      }

      const defaultReps = options?.targetReps ?? 10;
      const activeDraftId = current.draftId;
      const block: WorkoutExerciseBlock = {
        id: createId(),
        exerciseId: exercise.id,
        name: exercise.name,
        equipment: exercise.equipment,
        formCue: exercise.formCue,
        workSec: options?.workSec ?? 45,
        restSec: clampRestSec(options?.restSec, current.defaultRestSec),
        sets: buildSetsFromPrev(options?.targetSets ?? 3, defaultReps, [], true),
      };

      set({
        draft: {
          ...current,
          exercises: [...current.exercises, block],
        },
      });
      schedulePersist(0);

      void getPreviousExerciseSets(exercise.id)
        .then((prevSets) => {
          const latest = get().draft;
          if (!latest || latest.draftId !== activeDraftId || get().saving) {
            return;
          }
          const updatedExercises = latest.exercises.map((ex) => {
            if (
              ex.id !== block.id ||
              (swapGenerations.get(block.id) ?? 0) !== 0 ||
              ex.exerciseId !== exercise.id
            ) {
              return ex;
            }
            let workingIdx = 0;
            return {
              ...ex,
              sets: ex.sets.map((s) => {
                if (s.isCompleted) {
                  return s;
                }
                const match = s.isWarmup ? undefined : prevSets[workingIdx++];
                return {
                  ...s,
                  prevWeightKg: match?.weightKg ?? null,
                  prevReps: match?.reps ?? null,
                  weightKg: s.weightKg ?? match?.weightKg ?? null,
                  reps: s.reps ?? match?.reps ?? (defaultReps > 0 ? defaultReps : null),
                };
              }),
            };
          });
          set({ draft: { ...latest, exercises: updatedExercises } });
          schedulePersist(0);
        })
        .catch(() => {
          const latest = get().draft;
          if (!latest || latest.draftId !== activeDraftId || get().saving) {
            return;
          }
          const updatedExercises = latest.exercises.map((ex) => {
            if (
              ex.id !== block.id ||
              (swapGenerations.get(block.id) ?? 0) !== 0 ||
              ex.exerciseId !== exercise.id
            ) {
              return ex;
            }
            return {
              ...ex,
              sets: ex.sets.map((s) =>
                s.isCompleted || s.reps !== null
                  ? s
                  : { ...s, reps: defaultReps > 0 ? defaultReps : null }
              ),
            };
          });
          set({ draft: { ...latest, exercises: updatedExercises } });
          schedulePersist(0);
        });
    },

    swapExercise: async (exerciseIndex, newExercise) => {
      if (get().saving) {
        return;
      }
      const current = get().draft;
      const originalBlock = current?.exercises[exerciseIndex];
      if (!current || !originalBlock) {
        return;
      }

      const activeDraftId = current.draftId;
      const targetBlockId = originalBlock.id;
      const swapGen = (swapGenerations.get(targetBlockId) ?? 0) + 1;
      swapGenerations.set(targetBlockId, swapGen);

      let prevSets: PreviousSetHint[] = [];
      try {
        prevSets = await getPreviousExerciseSets(newExercise.id);
      } catch {
        prevSets = [];
      }

      if (swapGenerations.get(targetBlockId) !== swapGen) {
        return;
      }
      const latest = get().draft;
      if (!latest || latest.draftId !== activeDraftId || get().saving) {
        return;
      }
      const hasTarget = latest.exercises.some((ex) => ex.id === targetBlockId);
      if (!hasTarget) {
        return;
      }

      const nextExercises = latest.exercises.map((ex) => {
        if (ex.id !== targetBlockId) {
          return ex;
        }
        return {
          ...ex,
          exerciseId: newExercise.id,
          name: newExercise.name,
          equipment: newExercise.equipment,
          formCue: newExercise.formCue,
          note: '',
          sets: (() => {
            let workingIdx = 0;
            return ex.sets.map((s) => {
              const isWarmup = Boolean(s.isWarmup);
              const match = isWarmup ? undefined : prevSets[workingIdx++];
              return {
                ...s,
                id: createId(),
                isCompleted: false,
                prevWeightKg: match?.weightKg ?? null,
                prevReps: match?.reps ?? null,
                weightKg: match?.weightKg ?? null,
                reps: match?.reps ?? s.reps,
              };
            });
          })(),
        };
      });

      set({ draft: { ...latest, exercises: nextExercises } });
      schedulePersist(0);
    },

    startRestTimer: (durationSec) => {
      if (get().saving) {
        return;
      }
      const current = get().draft;
      if (!current) {
        return;
      }
      const sec = clampRestSec(durationSec, current.defaultRestSec);
      const nextRestTimer: RestTimerState =
        sec > 0
          ? {
              targetEndMs: Date.now() + sec * 1000,
              pausedRemainingMs: null,
              totalDurationSec: sec,
            }
          : {
              targetEndMs: null,
              pausedRemainingMs: null,
              totalDurationSec: 0,
            };

      set({ draft: { ...current, restTimer: nextRestTimer } });
      schedulePersist(0);
    },

    adjustRestTimer: (deltaSec) => {
      if (get().saving) {
        return;
      }
      const current = get().draft;
      if (!current) {
        return;
      }
      const { targetEndMs, pausedRemainingMs, totalDurationSec } = current.restTimer;
      const now = Date.now();

      if (targetEndMs !== null) {
        const nextEndMs = Math.max(now, targetEndMs + deltaSec * 1000);
        const remainingSec = Math.round((nextEndMs - now) / 1000);
        set({
          draft: {
            ...current,
            restTimer: {
              targetEndMs: remainingSec > 0 ? nextEndMs : null,
              pausedRemainingMs: null,
              totalDurationSec:
                remainingSec > 0 ? Math.max(totalDurationSec, remainingSec) : 0,
            },
          },
        });
        schedulePersist(0);
        return;
      }

      if (pausedRemainingMs !== null) {
        const nextRemainingMs = Math.max(0, pausedRemainingMs + deltaSec * 1000);
        set({
          draft: {
            ...current,
            restTimer: {
              targetEndMs: null,
              pausedRemainingMs: nextRemainingMs > 0 ? nextRemainingMs : null,
              totalDurationSec:
                nextRemainingMs > 0
                  ? Math.max(totalDurationSec, Math.round(nextRemainingMs / 1000))
                  : 0,
            },
          },
        });
        schedulePersist(0);
      }
    },

    skipRestTimer: () => {
      if (get().saving) {
        return;
      }
      const current = get().draft;
      if (!current) {
        return;
      }
      set({
        draft: {
          ...current,
          restTimer: {
            targetEndMs: null,
            pausedRemainingMs: null,
            totalDurationSec: 0,
          },
        },
      });
      schedulePersist(0);
    },

    pauseGuidedTimer: () => {
      if (get().saving) {
        return;
      }
      const current = get().draft;
      if (!current || current.engineType !== 'guided_timer') {
        return;
      }
      const { targetEndMs, pausedRemainingMs } = current.guidedCursor;
      if (targetEndMs === null) {
        if (pausedRemainingMs !== null) {
          return;
        }
        const ex = current.exercises[current.guidedCursor.exerciseIndex];
        const fallbackSec =
          current.guidedCursor.phase === 'rest'
            ? clampRestSec(ex?.restSec, 0)
            : ex && ex.workSec > 0
              ? ex.workSec
              : 30;
        set({
          draft: {
            ...current,
            guidedCursor: {
              ...current.guidedCursor,
              targetEndMs: null,
              pausedRemainingMs: fallbackSec * 1000,
            },
          },
        });
        schedulePersist(0);
        return;
      }
      const remainingMs = Math.max(0, targetEndMs - Date.now());
      set({
        draft: {
          ...current,
          guidedCursor: {
            ...current.guidedCursor,
            targetEndMs: null,
            pausedRemainingMs: remainingMs,
          },
        },
      });
      schedulePersist(0);
    },

    resumeGuidedTimer: () => {
      if (get().saving) {
        return;
      }
      const current = get().draft;
      if (!current || current.engineType !== 'guided_timer') {
        return;
      }
      const { exerciseIndex, phase, targetEndMs, pausedRemainingMs } =
        current.guidedCursor;
      if (targetEndMs !== null) {
        return;
      }
      const ex = current.exercises[exerciseIndex];
      const fallbackSec =
        phase === 'rest'
          ? clampRestSec(ex?.restSec, 0)
          : ex && ex.workSec > 0
            ? ex.workSec
            : 30;
      const resumeMs =
        typeof pausedRemainingMs === 'number' &&
        Number.isFinite(pausedRemainingMs) &&
        pausedRemainingMs > 0
          ? pausedRemainingMs
          : fallbackSec * 1000;
      set({
        draft: {
          ...current,
          guidedCursor: {
            exerciseIndex,
            phase,
            targetEndMs: Date.now() + resumeMs,
            pausedRemainingMs: null,
          },
        },
      });
      schedulePersist(0);
    },

    advanceGuidedStep: (options) => {
      if (get().saving) {
        return false;
      }
      const markDone = options?.markDone ?? true;
      const skipRest = options?.skipRest ?? false;
      const current = get().draft;
      if (
        !current ||
        current.engineType !== 'guided_timer' ||
        current.exercises.length === 0
      ) {
        return true;
      }
      const now = Date.now();
      const idx = Math.min(
        current.exercises.length - 1,
        Math.max(0, current.guidedCursor.exerciseIndex)
      );
      const activeEx = current.exercises[idx];
      const isLast = idx >= current.exercises.length - 1;

      const markCompleted = (exercises: WorkoutExerciseBlock[], targetIdx: number) =>
        exercises.map((ex, eIdx) => {
          if (eIdx !== targetIdx) {
            return ex;
          }
          const durationSec = ex.workSec > 0 ? ex.workSec : 30;
          return {
            ...ex,
            sets: ex.sets.map((s, sIdx) =>
              sIdx === 0 ? { ...s, isCompleted: true, durationSec } : s
            ),
          };
        });

      if (current.guidedCursor.phase === 'work') {
        const updatedExercises = markDone
          ? markCompleted(current.exercises, idx)
          : current.exercises;
        if (!skipRest && !isLast && activeEx.restSec > 0) {
          set({
            draft: {
              ...current,
              exercises: updatedExercises,
              guidedCursor: {
                exerciseIndex: idx,
                phase: 'rest',
                targetEndMs: now + activeEx.restSec * 1000,
                pausedRemainingMs: null,
              },
            },
          });
          schedulePersist(0);
          return false;
        }
        if (!isLast) {
          const nextIdx = idx + 1;
          const nextWorkSec =
            updatedExercises[nextIdx].workSec > 0
              ? updatedExercises[nextIdx].workSec
              : 30;
          set({
            draft: {
              ...current,
              exercises: updatedExercises,
              guidedCursor: {
                exerciseIndex: nextIdx,
                phase: 'work',
                targetEndMs: now + nextWorkSec * 1000,
                pausedRemainingMs: null,
              },
            },
          });
          schedulePersist(0);
          return false;
        }
        set({
          draft: {
            ...current,
            exercises: updatedExercises,
            guidedCursor: {
              exerciseIndex: idx,
              phase: 'work',
              targetEndMs: null,
              pausedRemainingMs: 0,
            },
          },
        });
        schedulePersist(0);
        return true;
      }

      // Currently in 'rest' -> advance to next movement's 'work' phase
      if (!isLast) {
        const nextIdx = idx + 1;
        const nextWorkSec =
          current.exercises[nextIdx].workSec > 0
            ? current.exercises[nextIdx].workSec
            : 30;
        set({
          draft: {
            ...current,
            guidedCursor: {
              exerciseIndex: nextIdx,
              phase: 'work',
              targetEndMs: now + nextWorkSec * 1000,
              pausedRemainingMs: null,
            },
          },
        });
        schedulePersist(0);
        return false;
      }

      set({
        draft: {
          ...current,
          guidedCursor: {
            exerciseIndex: idx,
            phase: 'work',
            targetEndMs: null,
            pausedRemainingMs: 0,
          },
        },
      });
      schedulePersist(0);
      return true;
    },

    prevGuidedStep: () => {
      if (get().saving) {
        return;
      }
      const current = get().draft;
      if (
        !current ||
        current.engineType !== 'guided_timer' ||
        current.exercises.length === 0
      ) {
        return;
      }
      const now = Date.now();
      const idx = Math.min(
        current.exercises.length - 1,
        Math.max(0, current.guidedCursor.exerciseIndex)
      );
      const targetIdx =
        current.guidedCursor.phase === 'rest' ? idx : Math.max(0, idx - 1);
      const targetWorkSec =
        current.exercises[targetIdx].workSec > 0
          ? current.exercises[targetIdx].workSec
          : 30;
      set({
        draft: {
          ...current,
          guidedCursor: {
            exerciseIndex: targetIdx,
            phase: 'work',
            targetEndMs: now + targetWorkSec * 1000,
            pausedRemainingMs: null,
          },
        },
      });
      schedulePersist(0);
    },

    updateSessionMeta: (patch, immediate = false) => {
      if (get().saving) {
        return;
      }
      const current = get().draft;
      if (!current) {
        return;
      }
      set({
        draft: {
          ...current,
          ...patch,
        },
      });
      schedulePersist(immediate ? 0 : INPUT_DEBOUNCE_MS);
    },

    flushDraftPersistence: async () => {
      if (debounceTimer !== null) {
        clearDebounceTimer();
        await persistDraftSnapshot(get().draft, setError);
        return;
      }
      await persistQueue;
    },

    discardDraft: async () => {
      if (get().saving) {
        return;
      }
      startGeneration += 1;
      clearDebounceTimer();
      void cancelAllTimerAlerts();
      set({ draft: null, saving: false, lastError: null });
      const next = persistQueue.then(() => clearActiveDraft());
      persistQueue = next.catch(() => {});
      await next;
    },

    finishWorkout: async () => {
      if (get().saving) {
        throw new Error('Workout save already in progress.');
      }
      clearDebounceTimer();
      const current = get().draft;
      if (!current) {
        throw new Error('No active workout to finish.');
      }

      set({ saving: true, lastError: null });
      await persistQueue;

      const endedAt = Date.now();
      const manualSec = current.stopwatch.manualDurationSec;
      const computedElapsedSec =
        typeof manualSec === 'number' && Number.isFinite(manualSec) && manualSec > 0
          ? Math.max(1, Math.round(manualSec))
          : current.engineType === 'session_log' &&
              (current.stopwatch.accumulatedMs > 0 || current.stopwatch.startedAtMs !== null)
            ? Math.max(
                1,
                Math.round(
                  (current.stopwatch.accumulatedMs +
                    (current.stopwatch.startedAtMs !== null
                      ? Math.max(0, endedAt - current.stopwatch.startedAtMs)
                      : 0)) /
                    1000
                )
              )
            : Math.max(1, Math.round((endedAt - current.startedAtMs) / 1000));

      const flatSets =
        current.engineType === 'session_log'
          ? []
          : current.exercises.flatMap((ex) =>
              ex.sets.map((s, sIdx) => ({
                exerciseId: ex.exerciseId,
                exerciseNameSnap: ex.name,
                setNumber: s.setNumber,
                weightKg: s.weightKg,
                reps: s.reps,
                durationSec: s.durationSec,
                isCompleted: s.isCompleted,
                isWarmup: Boolean(s.isWarmup),
                note: sIdx === 0 ? (ex.note ?? '').trim() : '',
              }))
            );

      const shouldIncludeLaps =
        current.engineType === 'session_log' &&
        (manualSec === null || manualSec <= 0) &&
        current.stopwatch.lapsMs.length > 0;
      const lapsSummary = shouldIncludeLaps
        ? current.stopwatch.lapsMs
            .map((totalMs, idx) => {
              const prevMs = idx > 0 ? current.stopwatch.lapsMs[idx - 1] : 0;
              const totalSec = Math.floor(Math.max(0, totalMs) / 1000);
              const split = formatClockSec(Math.floor(Math.max(0, totalMs - prevMs) / 1000));
              const total = formatClockSec(totalSec);
              return `Lap ${idx + 1}: +${split} (${total})`;
            })
            .join('\n')
        : '';
      const trimmedNotes = current.notes.trim();
      const finalNotes = lapsSummary
        ? trimmedNotes
          ? `${trimmedNotes}\n\nLaps:\n${lapsSummary}`
          : `Laps:\n${lapsSummary}`
        : current.notes;

      try {
        let result: Awaited<ReturnType<typeof saveCompletedSession>> | undefined;
        const saveTask = persistQueue.then(async () => {
          result = await saveCompletedSession({
            programId: current.programId,
            title: current.title,
            category9: current.category9,
            pillar4: current.pillar4,
            engineType: current.engineType,
            startedAt: current.startedAtMs,
            endedAt,
            durationSec: computedElapsedSec,
            distanceMeters: current.distanceMeters,
            effort: current.effort,
            notes: finalNotes,
            sets: flatSets,
          });
        });
        persistQueue = saveTask.catch(() => {});
        await saveTask;
        if (!result) {
          throw new Error('Failed to save workout session.');
        }
        startGeneration += 1;
        set({
          draft: null,
          saving: false,
          lastError: null,
          lastCompletedSummary: result,
        });
        void cancelAllTimerAlerts();
        return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to save workout session.';
        set({ saving: false, lastError: msg });
        throw err;
      }
    },
  };
});
