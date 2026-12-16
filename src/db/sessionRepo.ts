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
  }[];
}

/**
 * Atomically saves a completed workout session, detects weight PRs, and clears active_draft.
 */
export async function saveCompletedSession(
  input: SaveSessionInput
): Promise<{ session: WorkoutSession; sets: SetLog[]; newPrCount: number }> {
  const trimmedTitle = input.title.trim();
  if (!trimmedTitle) {
    throw new Error('Workout session title cannot be empty.');
  }

  const db = await getDb();
  const sessionId = createId();
  const now = Date.now();
  const savedSets: SetLog[] = [];
  let newPrCount = 0;

  const session: WorkoutSession = {
    id: sessionId,
    programId: input.programId ?? null,
    title: trimmedTitle,
    category9: input.category9,
    pillar4: input.pillar4,
    engineType: input.engineType,
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    durationSec: Math.max(0, Math.round(input.durationSec)),
    distanceMeters:
      typeof input.distanceMeters === 'number' ? Math.max(0, input.distanceMeters) : null,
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

    const inputSets = input.sets ?? [];
    const priorBestByExercise = new Map<string, number>();
    const peakIndexByExercise = new Map<string, number>();
    const peakWeightByExercise = new Map<string, number>();

    for (let idx = 0; idx < inputSets.length; idx += 1) {
      const s = inputSets[idx];
      if (!s.isCompleted || !s.exerciseId || typeof s.weightKg !== 'number' || s.weightKg <= 0) {
        continue;
      }

      let priorBest = priorBestByExercise.get(s.exerciseId);
      if (priorBest === undefined) {
        const row = await txn.getFirstAsync<{ best_weight: number | null }>(
          `SELECT MAX(weight_kg) AS best_weight
           FROM set_logs
           WHERE exercise_id = ? AND is_completed = 1 AND weight_kg IS NOT NULL`,
          [s.exerciseId]
        );
        priorBest = row?.best_weight ?? 0;
        priorBestByExercise.set(s.exerciseId, priorBest);
      }

      if (priorBest > 0 && s.weightKg > priorBest) {
        const currentPeak = peakWeightByExercise.get(s.exerciseId) ?? 0;
        if (s.weightKg > currentPeak) {
          peakWeightByExercise.set(s.exerciseId, s.weightKg);
          peakIndexByExercise.set(s.exerciseId, idx);
        }
      }
    }

    for (let idx = 0; idx < inputSets.length; idx += 1) {
      const s = inputSets[idx];
      const isPr = Boolean(s.exerciseId && peakIndexByExercise.get(s.exerciseId) === idx);
      if (isPr) {
        newPrCount += 1;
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
      };

      await txn.runAsync(
        `INSERT INTO set_logs (
          id, session_id, exercise_id, exercise_name_snap, set_number,
          weight_kg, reps, duration_sec, is_completed, is_pr
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
        ]
      );

      savedSets.push(setLog);
    }

    await txn.runAsync('DELETE FROM active_draft WHERE id = 1');
  });

  return { session, sets: savedSets, newPrCount };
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

  if (typeof filter.startMs === 'number') {
    clauses.push('started_at >= ?');
    params.push(filter.startMs);
  }
  if (typeof filter.endMs === 'number') {
    clauses.push('started_at <= ?');
    params.push(filter.endMs);
  }

  const limitClause = typeof filter.limit === 'number' ? 'LIMIT ?' : '';
  if (typeof filter.limit === 'number') {
    params.push(filter.limit);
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
  const db = await getDb();
  const existing = await db.getFirstAsync<SessionRow>(
    'SELECT * FROM workout_sessions WHERE id = ?',
    [sessionId]
  );
  if (!existing) {
    return;
  }

  await db.runAsync(
    `UPDATE workout_sessions SET
      title = ?,
      notes = ?,
      effort = ?,
      duration_sec = ?,
      distance_meters = ?,
      updated_at = ?
    WHERE id = ?`,
    [
      patch.title !== undefined ? patch.title.trim() : existing.title,
      patch.notes !== undefined ? patch.notes.trim() : existing.notes,
      patch.effort !== undefined ? patch.effort : existing.effort,
      patch.durationSec !== undefined ? patch.durationSec : existing.duration_sec,
      patch.distanceMeters !== undefined ? patch.distanceMeters : existing.distance_meters,
      Date.now(),
      sessionId,
    ]
  );
}

export async function deleteSession(sessionId: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM workout_sessions WHERE id = ?', [sessionId]);
}

export async function getPreviousExerciseSets(
  exerciseId: string
): Promise<{ setNumber: number; weightKg: number | null; reps: number | null }[]> {
  const db = await getDb();
  const latestSession = await db.getFirstAsync<{ session_id: string }>(
    `SELECT sl.session_id
     FROM set_logs sl
     INNER JOIN workout_sessions ws ON ws.id = sl.session_id
     WHERE sl.exercise_id = ? AND sl.is_completed = 1 AND ws.is_completed = 1
     ORDER BY ws.started_at DESC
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
     WHERE session_id = ? AND exercise_id = ? AND is_completed = 1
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
