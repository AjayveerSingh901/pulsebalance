import { getDb } from '@/db/client';
import type {
  Category9,
  DifficultyLevel,
  EngineType,
  Exercise,
  Pillar4,
  Program,
  ProgramItemWithExercise,
  ProgramWithItems,
} from '@/types/workout';
import { createId } from '@/utils/id';

interface ExerciseRow {
  id: string;
  name: string;
  category_9: Category9;
  pillar_4: Pillar4;
  engine_type: EngineType;
  equipment: string;
  form_cue: string;
  is_custom: number;
  updated_at: number;
}

interface ProgramRow {
  id: string;
  title: string;
  description: string;
  category_9: Category9;
  pillar_4: Pillar4;
  engine_type: EngineType;
  duration_min: number;
  difficulty: DifficultyLevel;
  equipment: string;
  is_custom: number;
  is_seed: number;
  created_at: number;
  updated_at: number;
}

interface ProgramItemJoinedRow {
  id: string;
  program_id: string;
  exercise_id: string;
  order_index: number;
  target_sets: number;
  target_reps: number;
  work_sec: number;
  rest_sec: number;
  notes: string;
  exercise_name: string;
  equipment: string;
  form_cue: string;
}

function mapExercise(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    name: row.name,
    category9: row.category_9,
    pillar4: row.pillar_4,
    engineType: row.engine_type,
    equipment: row.equipment,
    formCue: row.form_cue,
    isCustom: row.is_custom === 1,
    updatedAt: row.updated_at,
  };
}

function mapProgram(row: ProgramRow): Program {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category9: row.category_9,
    pillar4: row.pillar_4,
    engineType: row.engine_type,
    durationMin: row.duration_min,
    difficulty: row.difficulty,
    equipment: row.equipment,
    isCustom: row.is_custom === 1,
    isSeed: row.is_seed === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapProgramItem(row: ProgramItemJoinedRow): ProgramItemWithExercise {
  return {
    id: row.id,
    programId: row.program_id,
    exerciseId: row.exercise_id,
    orderIndex: row.order_index,
    targetSets: row.target_sets,
    targetReps: row.target_reps,
    workSec: row.work_sec,
    restSec: row.rest_sec,
    notes: row.notes,
    exerciseName: row.exercise_name,
    equipment: row.equipment,
    formCue: row.form_cue,
  };
}

export interface ExerciseFilter {
  category9?: Category9;
  pillar4?: Pillar4;
  search?: string;
}

export async function listExercises(filter: ExerciseFilter = {}): Promise<Exercise[]> {
  const db = await getDb();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (filter.category9) {
    clauses.push('category_9 = ?');
    params.push(filter.category9);
  }
  if (filter.pillar4) {
    clauses.push('pillar_4 = ?');
    params.push(filter.pillar4);
  }
  if (filter.search?.trim()) {
    clauses.push('LOWER(name) LIKE ?');
    params.push(`%${filter.search.trim().toLowerCase()}%`);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = await db.getAllAsync<ExerciseRow>(
    `SELECT * FROM exercises ${where} ORDER BY is_custom DESC, name ASC`,
    params
  );
  return rows.map(mapExercise);
}

export async function createCustomExercise(
  input: Omit<Exercise, 'id' | 'isCustom' | 'updatedAt'>
): Promise<Exercise> {
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    throw new Error('Exercise name cannot be empty.');
  }

  const db = await getDb();
  const exercise: Exercise = {
    ...input,
    name: trimmedName,
    id: createId(),
    isCustom: true,
    updatedAt: Date.now(),
  };

  await db.runAsync(
    `INSERT INTO exercises (
      id, name, category_9, pillar_4, engine_type, equipment, form_cue, is_custom, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      exercise.id,
      exercise.name.trim(),
      exercise.category9,
      exercise.pillar4,
      exercise.engineType,
      exercise.equipment,
      exercise.formCue,
      exercise.updatedAt,
    ]
  );

  return exercise;
}

export interface ProgramFilter {
  category9?: Category9;
  pillar4?: Pillar4;
  maxDurationMin?: number;
  customOnly?: boolean;
  search?: string;
}

export async function listPrograms(filter: ProgramFilter = {}): Promise<Program[]> {
  const db = await getDb();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (filter.category9) {
    clauses.push('category_9 = ?');
    params.push(filter.category9);
  }
  if (filter.pillar4) {
    clauses.push('pillar_4 = ?');
    params.push(filter.pillar4);
  }
  if (typeof filter.maxDurationMin === 'number' && Number.isFinite(filter.maxDurationMin)) {
    clauses.push('duration_min <= ?');
    params.push(Math.max(0, filter.maxDurationMin));
  }
  if (filter.customOnly) {
    clauses.push('is_custom = 1');
  }
  if (filter.search?.trim()) {
    const q = `%${filter.search.trim().toLowerCase()}%`;
    clauses.push('(LOWER(title) LIKE ? OR LOWER(description) LIKE ?)');
    params.push(q, q);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = await db.getAllAsync<ProgramRow>(
    `SELECT * FROM programs ${where} ORDER BY is_custom DESC, duration_min ASC, title ASC`,
    params
  );
  return rows.map(mapProgram);
}

export async function getProgramWithItems(programId: string): Promise<ProgramWithItems | null> {
  const db = await getDb();
  const programRow = await db.getFirstAsync<ProgramRow>('SELECT * FROM programs WHERE id = ?', [
    programId,
  ]);
  if (!programRow) {
    return null;
  }

  const itemRows = await db.getAllAsync<ProgramItemJoinedRow>(
    `SELECT
      pi.*,
      e.name AS exercise_name,
      e.equipment AS equipment,
      e.form_cue AS form_cue
    FROM program_items pi
    INNER JOIN exercises e ON e.id = pi.exercise_id
    WHERE pi.program_id = ?
    ORDER BY pi.order_index ASC`,
    [programId]
  );

  return {
    ...mapProgram(programRow),
    items: itemRows.map(mapProgramItem),
  };
}

export interface CreateCustomProgramInput {
  title: string;
  description?: string;
  category9: Category9;
  pillar4: Pillar4;
  engineType: EngineType;
  durationMin: number;
  difficulty?: DifficultyLevel;
  equipment?: string;
  items: {
    exerciseId: string;
    targetSets?: number;
    targetReps?: number;
    workSec?: number;
    restSec?: number;
    notes?: string;
  }[];
}

export async function createCustomProgram(
  input: CreateCustomProgramInput
): Promise<ProgramWithItems> {
  const trimmedTitle = input.title.trim();
  if (!trimmedTitle) {
    throw new Error('Program title cannot be empty.');
  }
  if (input.items.length === 0) {
    throw new Error('Program must contain at least one exercise or step.');
  }

  const db = await getDb();
  const programId = createId();
  const now = Date.now();

  const safeDurationMin =
    typeof input.durationMin === 'number' && Number.isFinite(input.durationMin)
      ? Math.max(1, Math.min(1440, Math.round(input.durationMin)))
      : 20;

  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(
      `INSERT INTO programs (
        id, title, description, category_9, pillar_4, engine_type,
        duration_min, difficulty, equipment, is_custom, is_seed, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)`,
      [
        programId,
        trimmedTitle,
        input.description?.trim() ?? '',
        input.category9,
        input.pillar4,
        input.engineType,
        safeDurationMin,
        input.difficulty ?? 'all',
        input.equipment ?? 'Custom',
        now,
        now,
      ]
    );

    const uniqueExIds = Array.from(new Set(input.items.map((item) => item.exerciseId)));
    const placeholders = uniqueExIds.map(() => '?').join(', ');
    const foundExRows = await txn.getAllAsync<{ id: string }>(
      `SELECT id FROM exercises WHERE id IN (${placeholders})`,
      uniqueExIds
    );
    const validExIds = new Set(foundExRows.map((r) => r.id));
    for (const id of uniqueExIds) {
      if (!validExIds.has(id)) {
        throw new Error('One or more selected exercises are no longer in your library.');
      }
    }

    for (let idx = 0; idx < input.items.length; idx += 1) {
      const item = input.items[idx];
      const safeSets =
        typeof item.targetSets === 'number' && Number.isFinite(item.targetSets)
          ? Math.max(1, Math.min(99, Math.round(item.targetSets)))
          : 3;
      const safeReps =
        typeof item.targetReps === 'number' && Number.isFinite(item.targetReps)
          ? Math.max(1, Math.min(999, Math.round(item.targetReps)))
          : 10;
      const safeWorkSec =
        typeof item.workSec === 'number' && Number.isFinite(item.workSec)
          ? Math.max(0, Math.min(7200, Math.round(item.workSec)))
          : 45;
      const safeRestSec =
        typeof item.restSec === 'number' && Number.isFinite(item.restSec)
          ? Math.max(0, Math.min(600, Math.round(item.restSec)))
          : 60;
      await txn.runAsync(
        `INSERT INTO program_items (
          id, program_id, exercise_id, order_index, target_sets, target_reps, work_sec, rest_sec, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          createId(),
          programId,
          item.exerciseId,
          idx,
          safeSets,
          safeReps,
          safeWorkSec,
          safeRestSec,
          item.notes ?? '',
        ]
      );
    }
  });

  const created = await getProgramWithItems(programId);
  if (!created) {
    throw new Error('Failed to load newly created custom program.');
  }
  return created;
}

export interface UpdateCustomProgramInput {
  title: string;
  description?: string;
  category9: Category9;
  pillar4: Pillar4;
  durationMin: number;
  difficulty?: DifficultyLevel;
  equipment?: string;
  items: {
    exerciseId: string;
    targetSets?: number;
    targetReps?: number;
    workSec?: number;
    restSec?: number;
    notes?: string;
  }[];
}

/**
 * Updates an existing custom template atomically in place.
 * Built-in seed programs (is_custom = 0) are never modified, and workout history stays intact.
 */
export async function updateCustomProgram(
  programId: string,
  input: UpdateCustomProgramInput
): Promise<ProgramWithItems> {
  const trimmedTitle = input.title.trim();
  if (!trimmedTitle) {
    throw new Error('Program title cannot be empty.');
  }
  if (input.items.length === 0) {
    throw new Error('Program must contain at least one exercise or step.');
  }

  const db = await getDb();
  const now = Date.now();
  const safeDurationMin =
    typeof input.durationMin === 'number' && Number.isFinite(input.durationMin)
      ? Math.max(1, Math.min(1440, Math.round(input.durationMin)))
      : 20;

  await db.withExclusiveTransactionAsync(async (txn) => {
    const existing = await txn.getFirstAsync<{ id: string; is_custom: number }>(
      'SELECT id, is_custom FROM programs WHERE id = ?',
      [programId]
    );
    if (!existing || existing.is_custom !== 1) {
      throw new Error('Only custom templates can be edited.');
    }
    const uniqueExIds = Array.from(new Set(input.items.map((item) => item.exerciseId)));
    const placeholders = uniqueExIds.map(() => '?').join(', ');
    const foundExRows = await txn.getAllAsync<{ id: string }>(
      `SELECT id FROM exercises WHERE id IN (${placeholders})`,
      uniqueExIds
    );
    const validExIds = new Set(foundExRows.map((r) => r.id));
    for (const id of uniqueExIds) {
      if (!validExIds.has(id)) {
        throw new Error('One or more selected exercises are no longer in your library.');
      }
    }

    await txn.runAsync(
      `UPDATE programs
       SET title = ?,
           description = ?,
           category_9 = ?,
           pillar_4 = ?,
           duration_min = ?,
           difficulty = ?,
           equipment = ?,
           updated_at = ?
       WHERE id = ? AND is_custom = 1`,
      [
        trimmedTitle,
        input.description?.trim() ?? '',
        input.category9,
        input.pillar4,
        safeDurationMin,
        input.difficulty ?? 'all',
        input.equipment ?? 'Custom',
        now,
        programId,
      ]
    );

    await txn.runAsync('DELETE FROM program_items WHERE program_id = ?', [programId]);

    for (let idx = 0; idx < input.items.length; idx += 1) {
      const item = input.items[idx];
      const safeSets =
        typeof item.targetSets === 'number' && Number.isFinite(item.targetSets)
          ? Math.max(1, Math.min(99, Math.round(item.targetSets)))
          : 3;
      const safeReps =
        typeof item.targetReps === 'number' && Number.isFinite(item.targetReps)
          ? Math.max(1, Math.min(999, Math.round(item.targetReps)))
          : 10;
      const safeWorkSec =
        typeof item.workSec === 'number' && Number.isFinite(item.workSec)
          ? Math.max(0, Math.min(7200, Math.round(item.workSec)))
          : 45;
      const safeRestSec =
        typeof item.restSec === 'number' && Number.isFinite(item.restSec)
          ? Math.max(0, Math.min(600, Math.round(item.restSec)))
          : 60;
      await txn.runAsync(
        `INSERT INTO program_items (
          id, program_id, exercise_id, order_index, target_sets, target_reps, work_sec, rest_sec, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          createId(),
          programId,
          item.exerciseId,
          idx,
          safeSets,
          safeReps,
          safeWorkSec,
          safeRestSec,
          item.notes ?? '',
        ]
      );
    }
  });

  const updated = await getProgramWithItems(programId);
  if (!updated) {
    throw new Error('Failed to load updated custom program.');
  }
  return updated;
}

export async function deleteCustomProgram(programId: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM programs WHERE id = ? AND is_custom = 1', [programId]);
}
