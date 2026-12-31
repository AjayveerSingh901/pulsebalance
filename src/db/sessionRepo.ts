import { getDb } from '@/db/client';
import type {
  ActiveDraft,
  Category9,
  EffortLevel,
  EngineType,
  Pillar4,
  SetLog,
  WorkoutSession,
  WorkoutSessionWithSets,
} from '@/types/workout';
import { createId } from '@/utils/id';

// Safely above max kg<->lbs rounding drift (±0.125 kg) and below real 0.25 kg / 0.5 lb increments
export const WEIGHT_PR_EPS_KG = 0.14;

interface SessionRow {
  id: string;
  program_id: string | null;
  title: string;
  category_9: Category9;
  pillar_4: Pillar4;
  engine_type: EngineType;
  started_at: number;
  ended_at: number;
  duration_sec: number;
  distance_meters: number | null;
  effort: EffortLevel | null;
  notes: string;
  is_completed: number;
  updated_at: number;
}

interface SetLogRow {
  id: string;
  session_id: string;
  exercise_id: string | null;
  exercise_name_snap: string;
  set_number: number;
  weight_kg: number | null;
  reps: number | null;
  duration_sec: number | null;
  is_completed: number;
  is_pr: number;
  is_warmup?: number;
  note?: string;
}

interface DraftRow {
  id: 1;
  engine_type: EngineType;
  payload_json: string;
  updated_at: number;
}

function mapSession(row: SessionRow): WorkoutSession {
  return {
    id: row.id,
    programId: row.program_id,
    title: row.title,
    category9: row.category_9,
    pillar4: row.pillar_4,
    engineType: row.engine_type,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    durationSec: row.duration_sec,
    distanceMeters: row.distance_meters,
    effort: row.effort,
    notes: row.notes,
    isCompleted: row.is_completed === 1,
    updatedAt: row.updated_at,
  };
}

function mapSetLog(row: SetLogRow): SetLog {
  return {
    id: row.id,
    sessionId: row.session_id,
    exerciseId: row.exercise_id,
    exerciseNameSnap: row.exercise_name_snap,
    setNumber: row.set_number,
    weightKg: row.weight_kg,
    reps: row.reps,
    durationSec: row.duration_sec,
    isCompleted: row.is_completed === 1,
    isPr: row.is_pr === 1,
    isWarmup: row.is_warmup === 1,
    note: typeof row.note === 'string' ? row.note : '',
  };
}

export interface SaveSessionInput {
  programId?: string | null;
  title: string;
  category9: Category9;
  pillar4: Pillar4;
  engineType: EngineType;
  startedAt: number;
  endedAt: number;
  durationSec: number;
  distanceMeters?: number | null;
  effort?: EffortLevel | null;
  notes?: string;
  sets?: {
    exerciseId: string | null;
    exerciseNameSnap: string;
    setNumber: number;
    weightKg: number | null;
    reps: number | null;
    durationSec: number | null;
    isCompleted: boolean;
    isWarmup?: boolean;
    note?: string;
  }[];
}

export interface PrHighlight {
  exerciseId: string;
  exerciseName: string;
  weightKg: number | null;
  reps: number | null;
  kind: 'weight' | 'reps';
}

export interface PriorExerciseBest {
  bestWeightKg: number;
  bestRepsAtTopWeight: number;
  bestBodyweightReps: number;
}

export interface SaveSessionResult {
  session: WorkoutSession;
  sets: SetLog[];
  newPrCount: number;
  prHighlights: PrHighlight[];
}

function safeNonNegative(value: number | null | undefined, roundInt = false): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return null;
  }
  return roundInt ? Math.round(value) : value;
}

/**
 * Picks at most one winning PR set for a single exercise within a session.
 * Never flags a first-ever session as a PR (requires prior completed history).
 */
export function selectBestPrSetForExercise(
  sets: {
    index: number;
    weightKg: number | null;
    reps: number | null;
    durationSec?: number | null;
    isCompleted: boolean;
    isWarmup?: boolean;
  }[],
  prior: PriorExerciseBest
): { index: number; kind: 'weight' | 'reps' } | null {
  const hasPriorHistory = prior.bestWeightKg > 0 || prior.bestBodyweightReps > 0;
  if (!hasPriorHistory) {
    return null;
  }

  let best: {
    index: number;
    kind: 'weight' | 'reps';
    weight: number;
    reps: number;
  } | null = null;

  for (const s of sets) {
    if (!s.isCompleted || s.isWarmup) {
      continue;
    }
    const w = typeof s.weightKg === 'number' && Number.isFinite(s.weightKg) && s.weightKg > 0 ? s.weightKg : 0;
    const r = typeof s.reps === 'number' && Number.isFinite(s.reps) && s.reps > 0 ? Math.round(s.reps) : 0;
    const dur =
      typeof s.durationSec === 'number' && Number.isFinite(s.durationSec) && s.durationSec > 0
        ? Math.round(s.durationSec)
        : 0;

    let candidateKind: 'weight' | 'reps' | null = null;
    if (w > 0 && (r > 0 || dur > 0) && w > prior.bestWeightKg + WEIGHT_PR_EPS_KG) {
      candidateKind = 'weight';
    } else if (
      prior.bestWeightKg > 0 &&
      Math.abs(w - prior.bestWeightKg) <= WEIGHT_PR_EPS_KG &&
      r > prior.bestRepsAtTopWeight
    ) {
      candidateKind = 'reps';
    } else if (
      prior.bestWeightKg === 0 &&
      w === 0 &&
      prior.bestBodyweightReps > 0 &&
      r > prior.bestBodyweightReps
    ) {
      candidateKind = 'reps';
    }

    if (!candidateKind) {
      continue;
    }

    if (
      !best ||
      (candidateKind === 'weight' && best.kind !== 'weight') ||
      (candidateKind === best.kind &&
        (w > best.weight + WEIGHT_PR_EPS_KG ||
          (Math.abs(w - best.weight) <= WEIGHT_PR_EPS_KG && r > best.reps)))
    ) {
      best = { index: s.index, kind: candidateKind, weight: w, reps: r };
    }
  }

  return best ? { index: best.index, kind: best.kind } : null;
}

/**
 * Atomically saves a completed workout session, detects weight & rep PRs, and clears active_draft.
 */
export async function saveCompletedSession(
  input: SaveSessionInput
): Promise<SaveSessionResult> {
  const trimmedTitle = input.title.trim();
  if (!trimmedTitle) {
    throw new Error('Workout session title cannot be empty.');
  }

  const db = await getDb();
  const sessionId = createId();
  const now = Date.now();
  const savedSets: SetLog[] = [];
  const prHighlights: PrHighlight[] = [];
  let newPrCount = 0;

  const safeDurationSec =
    Number.isFinite(input.durationSec) && input.durationSec > 0
      ? Math.round(input.durationSec)
      : 0;
  const safeDistanceMeters =
    typeof input.distanceMeters === 'number' &&
    Number.isFinite(input.distanceMeters) &&
    input.distanceMeters >= 0
      ? input.distanceMeters
      : null;

  const session: WorkoutSession = {
    id: sessionId,
    programId: input.programId ?? null,
    title: trimmedTitle,
    category9: input.category9,
    pillar4: input.pillar4,
    engineType: input.engineType,
    startedAt: Number.isFinite(input.startedAt) ? input.startedAt : now,
    endedAt: Number.isFinite(input.endedAt) ? input.endedAt : now,
    durationSec: safeDurationSec,
    distanceMeters: safeDistanceMeters,
    effort: input.effort ?? null,
    notes: input.notes?.trim() ?? '',
    isCompleted: true,
    updatedAt: now,
  };

  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(
      `INSERT INTO workout_sessions (
        id, program_id, title, category_9, pillar_4, engine_type,
        started_at, ended_at, duration_sec, distance_meters, effort,
        notes, is_completed, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        session.id,
        session.programId,
        session.title,
        session.category9,
        session.pillar4,
        session.engineType,
        session.startedAt,
        session.endedAt,
        session.durationSec,
        session.distanceMeters,
        session.effort,
        session.notes,
        session.updatedAt,
      ]
    );

    const sanitizedSets = (input.sets ?? []).map((s, idx) => ({
      index: idx,
      exerciseId: s.exerciseId,
      exerciseNameSnap: s.exerciseNameSnap.trim() || 'Exercise',
      setNumber:
        Number.isFinite(s.setNumber) && s.setNumber > 0
          ? Math.round(s.setNumber)
          : idx + 1,
      weightKg: safeNonNegative(s.weightKg),
      reps: safeNonNegative(s.reps, true),
      durationSec: safeNonNegative(s.durationSec, true),
      isCompleted: Boolean(s.isCompleted),
      isWarmup: Boolean(s.isWarmup),
      note: typeof s.note === 'string' ? s.note.trim() : '',
    }));

    const setsByExercise = new Map<string, typeof sanitizedSets>();
    for (const s of sanitizedSets) {
      if (!s.isCompleted || s.isWarmup || !s.exerciseId) {
        continue;
      }
      const list = setsByExercise.get(s.exerciseId) ?? [];
      list.push(s);
      setsByExercise.set(s.exerciseId, list);
    }

    const prKindByIndex = new Map<number, 'weight' | 'reps'>();

    for (const [exerciseId, exSets] of setsByExercise.entries()) {
      const priorRows = await txn.getAllAsync<{
        weight_kg: number | null;
        reps: number | null;
        duration_sec: number | null;
      }>(
        `SELECT sl.weight_kg, sl.reps, sl.duration_sec
         FROM set_logs sl
         INNER JOIN workout_sessions ws ON ws.id = sl.session_id
         WHERE sl.exercise_id = ?
           AND sl.is_completed = 1
           AND sl.is_warmup = 0
           AND ws.is_completed = 1
           AND ws.engine_type = 'set_rep'
           AND ws.id != ?`,
        [exerciseId, sessionId]
      );

      let bestWeightKg = 0;
      let bestRepsAtTopWeight = 0;
      let bestBodyweightReps = 0;

      for (const r of priorRows) {
        const w =
          typeof r.weight_kg === 'number' && Number.isFinite(r.weight_kg) && r.weight_kg > 0
            ? r.weight_kg
            : 0;
        const reps =
          typeof r.reps === 'number' && Number.isFinite(r.reps) && r.reps > 0
            ? Math.round(r.reps)
            : 0;
        const dur =
          typeof r.duration_sec === 'number' && Number.isFinite(r.duration_sec) && r.duration_sec > 0
            ? Math.round(r.duration_sec)
            : 0;
        if (w > 0 && (reps > 0 || dur > 0)) {
          if (w > bestWeightKg + WEIGHT_PR_EPS_KG) {
            bestWeightKg = w;
            bestRepsAtTopWeight = reps;
          } else if (
            Math.abs(w - bestWeightKg) <= WEIGHT_PR_EPS_KG &&
            reps > bestRepsAtTopWeight
          ) {
            bestRepsAtTopWeight = reps;
          }
        } else if (w === 0 && reps > bestBodyweightReps) {
          bestBodyweightReps = reps;
        }
      }

      const winner = selectBestPrSetForExercise(exSets, {
        bestWeightKg,
        bestRepsAtTopWeight,
        bestBodyweightReps,
      });

      if (winner) {
        prKindByIndex.set(winner.index, winner.kind);
      }
    }

    for (const s of sanitizedSets) {
      const prKind = prKindByIndex.get(s.index) ?? null;
      const isPr = prKind !== null;
      if (isPr && s.exerciseId) {
        newPrCount += 1;
        prHighlights.push({
          exerciseId: s.exerciseId,
          exerciseName: s.exerciseNameSnap,
          weightKg: s.weightKg,
          reps: s.reps,
          kind: prKind,
        });
      }

      const setLog: SetLog = {
        id: createId(),
        sessionId,
        exerciseId: s.exerciseId,
        exerciseNameSnap: s.exerciseNameSnap,
        setNumber: s.setNumber,
        weightKg: s.weightKg,
        reps: s.reps,
        durationSec: s.durationSec,
        isCompleted: s.isCompleted,
        isPr,
        isWarmup: s.isWarmup,
        note: s.note,
      };

      await txn.runAsync(
        `INSERT INTO set_logs (
          id, session_id, exercise_id, exercise_name_snap, set_number,
          weight_kg, reps, duration_sec, is_completed, is_pr, is_warmup, note
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          setLog.id,
          setLog.sessionId,
          setLog.exerciseId,
          setLog.exerciseNameSnap,
          setLog.setNumber,
          setLog.weightKg,
          setLog.reps,
          setLog.durationSec,
          setLog.isCompleted ? 1 : 0,
          setLog.isPr ? 1 : 0,
          setLog.isWarmup ? 1 : 0,
          setLog.note ?? '',
        ]
      );

      savedSets.push(setLog);
    }

    await txn.runAsync('DELETE FROM active_draft WHERE id = 1');
  });

  return { session, sets: savedSets, newPrCount, prHighlights };
}

export interface SessionFilter {
  startMs?: number;
  endMs?: number;
  limit?: number;
}

export async function listSessions(filter: SessionFilter = {}): Promise<WorkoutSession[]> {
  const db = await getDb();
  const clauses: string[] = ['is_completed = 1'];
  const params: number[] = [];

  if (typeof filter.startMs === 'number' && Number.isFinite(filter.startMs)) {
    clauses.push('started_at >= ?');
    params.push(filter.startMs);
  }
  if (typeof filter.endMs === 'number' && Number.isFinite(filter.endMs)) {
    clauses.push('started_at <= ?');
    params.push(filter.endMs);
  }

  if (typeof filter.limit === 'number' && Number.isFinite(filter.limit) && filter.limit <= 0) {
    return [];
  }
  const hasLimit =
    typeof filter.limit === 'number' && Number.isFinite(filter.limit) && filter.limit > 0;
  const limitClause = hasLimit ? 'LIMIT ?' : '';
  if (hasLimit && filter.limit !== undefined) {
    params.push(Math.max(1, Math.floor(filter.limit)));
  }

  const rows = await db.getAllAsync<SessionRow>(
    `SELECT * FROM workout_sessions
     WHERE ${clauses.join(' AND ')}
     ORDER BY started_at DESC
     ${limitClause}`,
    params
  );

  return rows.map(mapSession);
}

export async function getSessionWithSets(
  sessionId: string
): Promise<WorkoutSessionWithSets | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<SessionRow>('SELECT * FROM workout_sessions WHERE id = ?', [
    sessionId,
  ]);
  if (!row) {
    return null;
  }

  const setRows = await db.getAllAsync<SetLogRow>(
    'SELECT * FROM set_logs WHERE session_id = ? ORDER BY rowid ASC',
    [sessionId]
  );

  return {
    ...mapSession(row),
    sets: setRows.map(mapSetLog),
  };
}

export interface PrTimelineSession {
  sessionId: string;
  startedAt: number;
  sets: {
    id: string;
    weightKg: number | null;
    reps: number | null;
    durationSec?: number | null;
    isCompleted: boolean;
    isWarmup?: boolean;
  }[];
}

/**
 * Pure helper that replays an exercise's completed sessions chronologically
 * and returns the exact set_log IDs that should carry is_pr = 1.
 */
export function computePrFlagsForExerciseTimeline(
  sessions: PrTimelineSession[]
): Set<string> {
  const ordered = [...sessions].sort(
    (a, b) => a.startedAt - b.startedAt || a.sessionId.localeCompare(b.sessionId)
  );
  const winningIds = new Set<string>();

  let bestWeightKg = 0;
  let bestRepsAtTopWeight = 0;
  let bestBodyweightReps = 0;

  for (const sess of ordered) {
    const winner = selectBestPrSetForExercise(
      sess.sets.map((s, idx) => ({
        index: idx,
        weightKg: s.weightKg,
        reps: s.reps,
        durationSec: s.durationSec,
        isCompleted: s.isCompleted,
        isWarmup: s.isWarmup,
      })),
      { bestWeightKg, bestRepsAtTopWeight, bestBodyweightReps }
    );

    if (winner && sess.sets[winner.index]) {
      winningIds.add(sess.sets[winner.index].id);
    }

    for (const s of sess.sets) {
      if (!s.isCompleted || s.isWarmup) {
        continue;
      }
      const w =
        typeof s.weightKg === 'number' && Number.isFinite(s.weightKg) && s.weightKg > 0
          ? s.weightKg
          : 0;
      const r =
        typeof s.reps === 'number' && Number.isFinite(s.reps) && s.reps > 0
          ? Math.round(s.reps)
          : 0;
      const dur =
        typeof s.durationSec === 'number' && Number.isFinite(s.durationSec) && s.durationSec > 0
          ? Math.round(s.durationSec)
          : 0;

      if (w > 0 && (r > 0 || dur > 0)) {
        if (w > bestWeightKg + WEIGHT_PR_EPS_KG) {
          bestWeightKg = w;
          bestRepsAtTopWeight = r;
        } else if (
          Math.abs(w - bestWeightKg) <= WEIGHT_PR_EPS_KG &&
          r > bestRepsAtTopWeight
        ) {
          bestRepsAtTopWeight = r;
        }
      } else if (w === 0 && r > bestBodyweightReps) {
        bestBodyweightReps = r;
      }
    }
  }

  return winningIds;
}

export async function recomputePrsForExercisesInTxn(
  txn: {
    getAllAsync: <T>(sql: string, params: (string | number | null)[]) => Promise<T[]>;
    runAsync: (sql: string, params: (string | number | null)[]) => Promise<unknown>;
  },
  exerciseIds: string[]
): Promise<void> {
  const uniqueIds = Array.from(new Set(exerciseIds.filter(Boolean)));
  for (const exerciseId of uniqueIds) {
    const rows = await txn.getAllAsync<{
      id: string;
      session_id: string;
      started_at: number;
      weight_kg: number | null;
      reps: number | null;
      duration_sec: number | null;
      is_completed: number;
      is_warmup: number;
    }>(
      `SELECT
         sl.id,
         sl.session_id,
         ws.started_at,
         sl.weight_kg,
         sl.reps,
         sl.duration_sec,
         sl.is_completed,
         sl.is_warmup
       FROM set_logs sl
       INNER JOIN workout_sessions ws ON ws.id = sl.session_id
       WHERE sl.exercise_id = ?
         AND ws.is_completed = 1
         AND ws.engine_type = 'set_rep'
       ORDER BY ws.started_at ASC, ws.id ASC, sl.set_number ASC, sl.rowid ASC`,
      [exerciseId]
    );

    const bySession = new Map<string, PrTimelineSession>();
    for (const r of rows) {
      let bucket = bySession.get(r.session_id);
      if (!bucket) {
        bucket = { sessionId: r.session_id, startedAt: r.started_at, sets: [] };
        bySession.set(r.session_id, bucket);
      }
      bucket.sets.push({
        id: r.id,
        weightKg: r.weight_kg,
        reps: r.reps,
        durationSec: r.duration_sec,
        isCompleted: r.is_completed === 1,
        isWarmup: r.is_warmup === 1,
      });
    }

    const winningIds = computePrFlagsForExerciseTimeline(Array.from(bySession.values()));
    await txn.runAsync(
      `UPDATE set_logs
       SET is_pr = 0
       WHERE exercise_id = ?
         AND session_id IN (SELECT id FROM workout_sessions WHERE is_completed = 1 AND engine_type = 'set_rep')`,
      [exerciseId]
    );
    for (const winningId of winningIds) {
      await txn.runAsync('UPDATE set_logs SET is_pr = 1 WHERE id = ?', [winningId]);
    }
  }
}

export interface EditedSetLogPatch {
  id: string;
  weightKg: number | null;
  reps: number | null;
  isCompleted: boolean;
}

export async function updateSessionAndSets(
  sessionId: string,
  patch: {
    title?: string;
    notes?: string;
    effort?: EffortLevel | null;
    durationSec?: number;
    distanceMeters?: number | null;
  },
  editedSets: EditedSetLogPatch[] = []
): Promise<void> {
  const db = await getDb();

  await db.withExclusiveTransactionAsync(async (txn) => {
    const existing = await txn.getFirstAsync<SessionRow>(
      'SELECT * FROM workout_sessions WHERE id = ?',
      [sessionId]
    );
    if (!existing) {
      return;
    }

    const nextTitle =
      patch.title !== undefined ? patch.title.trim() : existing.title;
    if (!nextTitle) {
      throw new Error('Workout title cannot be empty.');
    }
    const nextDurationSec =
      patch.durationSec !== undefined
        ? Number.isFinite(patch.durationSec) && patch.durationSec > 0
          ? Math.round(patch.durationSec)
          : 0
        : existing.duration_sec;
    const nextDistanceMeters =
      patch.distanceMeters !== undefined
        ? safeNonNegative(patch.distanceMeters)
        : existing.distance_meters;

    await txn.runAsync(
      `UPDATE workout_sessions SET
        title = ?,
        notes = ?,
        effort = ?,
        duration_sec = ?,
        distance_meters = ?,
        updated_at = ?
      WHERE id = ?`,
      [
        nextTitle,
        patch.notes !== undefined ? patch.notes.trim() : existing.notes,
        patch.effort !== undefined ? patch.effort : existing.effort,
        nextDurationSec,
        nextDistanceMeters,
        Date.now(),
        sessionId,
      ]
    );

    if (editedSets.length === 0) {
      return;
    }

    const currentSets = await txn.getAllAsync<SetLogRow>(
      'SELECT * FROM set_logs WHERE session_id = ?',
      [sessionId]
    );
    const currentById = new Map(currentSets.map((s) => [s.id, s]));
    const affectedExerciseIds: string[] = [];

    for (const edit of editedSets) {
      const current = currentById.get(edit.id);
      if (!current) {
        continue;
      }
      const nextWeight = safeNonNegative(edit.weightKg);
      const nextReps = safeNonNegative(edit.reps, true);
      const nextCompleted = edit.isCompleted ? 1 : 0;

      const changed =
        nextWeight !== current.weight_kg ||
        nextReps !== current.reps ||
        nextCompleted !== current.is_completed;

      if (!changed) {
        continue;
      }

      const clearOrphanPr = current.exercise_id === null;
      await txn.runAsync(
        clearOrphanPr
          ? `UPDATE set_logs
             SET weight_kg = ?, reps = ?, is_completed = ?, is_pr = 0
             WHERE id = ? AND session_id = ?`
          : `UPDATE set_logs
             SET weight_kg = ?, reps = ?, is_completed = ?
             WHERE id = ? AND session_id = ?`,
        [nextWeight, nextReps, nextCompleted, edit.id, sessionId]
      );
      if (current.exercise_id) {
        affectedExerciseIds.push(current.exercise_id);
      }
    }

    if (affectedExerciseIds.length > 0) {
      await recomputePrsForExercisesInTxn(txn, affectedExerciseIds);
    }
  });
}

export async function updateSessionDetails(
  sessionId: string,
  patch: {
    title?: string;
    notes?: string;
    effort?: EffortLevel | null;
    durationSec?: number;
    distanceMeters?: number | null;
  }
): Promise<void> {
  await updateSessionAndSets(sessionId, patch, []);
}

export async function deleteSession(sessionId: string): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const affected = await txn.getAllAsync<{ exercise_id: string | null }>(
      'SELECT DISTINCT exercise_id FROM set_logs WHERE session_id = ? AND exercise_id IS NOT NULL',
      [sessionId]
    );
    // Delete child set_logs explicitly because expo-sqlite's exclusive transaction
    // uses a separate connection where PRAGMA foreign_keys may be OFF.
    await txn.runAsync('DELETE FROM set_logs WHERE session_id = ?', [sessionId]);
    await txn.runAsync('DELETE FROM workout_sessions WHERE id = ?', [sessionId]);
    const exerciseIds = affected
      .map((r) => r.exercise_id)
      .filter((id): id is string => typeof id === 'string' && id.length > 0);
    if (exerciseIds.length > 0) {
      await recomputePrsForExercisesInTxn(txn, exerciseIds);
    }
  });
}

export interface PersonalRecordItem {
  id: string;
  sessionId: string;
  exerciseName: string;
  weightKg: number | null;
  reps: number | null;
  achievedAt: number;
}

export async function listPersonalRecords(limit = 12): Promise<PersonalRecordItem[]> {
  const db = await getDb();
  const safeLimit =
    typeof limit === 'number' && Number.isFinite(limit) && limit > 0
      ? Math.min(100, Math.round(limit))
      : 12;

  const rows = await db.getAllAsync<{
    id: string;
    session_id: string;
    exercise_name_snap: string;
    weight_kg: number | null;
    reps: number | null;
    started_at: number;
  }>(
    `SELECT
       sl.id,
       sl.session_id,
       sl.exercise_name_snap,
       sl.weight_kg,
       sl.reps,
       ws.started_at
     FROM set_logs sl
     INNER JOIN workout_sessions ws ON ws.id = sl.session_id
     WHERE sl.is_pr = 1
       AND sl.is_warmup = 0
       AND sl.is_completed = 1
       AND ws.is_completed = 1
       AND ws.engine_type = 'set_rep'
     ORDER BY ws.started_at DESC, sl.rowid DESC
     LIMIT ?`,
    [safeLimit]
  );

  return rows.map((r) => ({
    id: r.id,
    sessionId: r.session_id,
    exerciseName: r.exercise_name_snap,
    weightKg: r.weight_kg,
    reps: r.reps,
    achievedAt: r.started_at,
  }));
}

export async function getPersonalRecordCount(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt
     FROM set_logs sl
     INNER JOIN workout_sessions ws ON ws.id = sl.session_id
     WHERE sl.is_pr = 1
       AND sl.is_warmup = 0
       AND sl.is_completed = 1
       AND ws.is_completed = 1
       AND ws.engine_type = 'set_rep'`
  );
  return row?.cnt ?? 0;
}

export interface TrackedExerciseOption {
  exerciseId: string;
  exerciseName: string;
  sessionCount: number;
  lastTrainedAt: number;
}

export async function listTrackedStrengthExercises(): Promise<TrackedExerciseOption[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    exercise_id: string;
    exercise_name_snap: string;
    session_count: number;
    last_trained_at: number;
  }>(
    `SELECT
       sl.exercise_id,
       MAX(sl.exercise_name_snap) AS exercise_name_snap,
       COUNT(DISTINCT sl.session_id) AS session_count,
       MAX(ws.started_at) AS last_trained_at
     FROM set_logs sl
     INNER JOIN workout_sessions ws ON ws.id = sl.session_id
     WHERE sl.exercise_id IS NOT NULL
       AND sl.is_completed = 1
       AND sl.is_warmup = 0
       AND ws.is_completed = 1
       AND ws.engine_type = 'set_rep'
     GROUP BY sl.exercise_id
     ORDER BY session_count DESC, last_trained_at DESC
     LIMIT 25`
  );

  return rows.map((r) => ({
    exerciseId: r.exercise_id,
    exerciseName: r.exercise_name_snap,
    sessionCount: r.session_count,
    lastTrainedAt: r.last_trained_at,
  }));
}

export interface ExerciseHistorySetRow {
  sessionId: string;
  startedAt: number;
  weightKg: number | null;
  reps: number | null;
  durationSec: number | null;
  isCompleted: boolean;
}

export async function getExerciseHistorySets(
  exerciseId: string
): Promise<ExerciseHistorySetRow[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    session_id: string;
    started_at: number;
    weight_kg: number | null;
    reps: number | null;
    duration_sec: number | null;
    is_completed: number;
  }>(
    `SELECT
       sl.session_id,
       ws.started_at,
       sl.weight_kg,
       sl.reps,
       sl.duration_sec,
       sl.is_completed
     FROM set_logs sl
     INNER JOIN workout_sessions ws ON ws.id = sl.session_id
     WHERE sl.exercise_id = ?
       AND sl.is_completed = 1
       AND sl.is_warmup = 0
       AND ws.is_completed = 1
       AND ws.engine_type = 'set_rep'
     ORDER BY ws.started_at ASC, sl.set_number ASC`,
    [exerciseId]
  );

  return rows.map((r) => ({
    sessionId: r.session_id,
    startedAt: r.started_at,
    weightKg: r.weight_kg,
    reps: r.reps,
    durationSec: r.duration_sec,
    isCompleted: r.is_completed === 1,
  }));
}

export async function getPreviousExerciseSets(
  exerciseId: string
): Promise<{ setNumber: number; weightKg: number | null; reps: number | null }[]> {
  const db = await getDb();
  const latestSession = await db.getFirstAsync<{ session_id: string }>(
    `SELECT sl.session_id
     FROM set_logs sl
     INNER JOIN workout_sessions ws ON ws.id = sl.session_id
     WHERE sl.exercise_id = ? AND sl.is_completed = 1 AND sl.is_warmup = 0 AND ws.is_completed = 1 AND ws.engine_type = 'set_rep'
     ORDER BY ws.started_at DESC, ws.id DESC
     LIMIT 1`,
    [exerciseId]
  );

  if (!latestSession) {
    return [];
  }

  const rows = await db.getAllAsync<{
    set_number: number;
    weight_kg: number | null;
    reps: number | null;
  }>(
    `SELECT set_number, weight_kg, reps
     FROM set_logs
     WHERE session_id = ? AND exercise_id = ? AND is_completed = 1 AND is_warmup = 0
     ORDER BY set_number ASC`,
    [latestSession.session_id, exerciseId]
  );

  return rows.map((r) => ({
    setNumber: r.set_number,
    weightKg: r.weight_kg,
    reps: r.reps,
  }));
}

export async function getActiveDraft(): Promise<ActiveDraft | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<DraftRow>('SELECT * FROM active_draft WHERE id = 1');
  if (!row) {
    return null;
  }
  return {
    id: 1,
    engineType: row.engine_type,
    payloadJson: row.payload_json,
    updatedAt: row.updated_at,
  };
}

export async function saveActiveDraft(engineType: EngineType, payloadJson: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO active_draft (id, engine_type, payload_json, updated_at)
     VALUES (1, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       engine_type = excluded.engine_type,
       payload_json = excluded.payload_json,
       updated_at = excluded.updated_at`,
    [engineType, payloadJson, Date.now()]
  );
}

export async function clearActiveDraft(): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM active_draft WHERE id = 1');
}
