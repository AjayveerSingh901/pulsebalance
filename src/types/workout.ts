export type Category9 =
  | 'gym'
  | 'strength'
  | 'bodyweight'
  | 'home'
  | 'cardio'
  | 'running'
  | 'yoga'
  | 'stretching'
  | 'sports';

export type Pillar4 = 'strength' | 'cardio' | 'mobility' | 'sports';

export type EngineType = 'set_rep' | 'guided_timer' | 'session_log';

export type WeightUnit = 'kg' | 'lbs';
export type DistanceUnit = 'km' | 'miles';
export type AppThemeMode = 'dark' | 'light';
export type AthleteStyle = 'male' | 'female';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'all';
export type EffortLevel = 'easy' | 'moderate' | 'hard';

export const CATEGORY_TO_PILLAR: Record<Category9, Pillar4> = {
  gym: 'strength',
  strength: 'strength',
  bodyweight: 'strength',
  home: 'mobility',
  cardio: 'cardio',
  running: 'cardio',
  yoga: 'mobility',
  stretching: 'mobility',
  sports: 'sports',
};

export const CATEGORY_LABELS: Record<Category9, string> = {
  gym: 'Gym',
  strength: 'Strength',
  bodyweight: 'Bodyweight',
  home: 'Home Workout',
  cardio: 'Cardio',
  running: 'Running',
  yoga: 'Yoga',
  stretching: 'Stretching',
  sports: 'Sports',
};

export const DIFFICULTY_LABELS: Record<DifficultyLevel, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  all: 'All Levels',
};

export interface UserSettings {
  id: 1;
  weeklyGoal: number;
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
  defaultRestSec: number;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  keepAwakeEnabled: boolean;
  theme: AppThemeMode;
  athleteStyle: AthleteStyle;
  onboardingDone: boolean;
  favoriteCategories: Category9[];
  lastBackupAt: number | null;
  updatedAt: number;
}

export interface Exercise {
  id: string;
  name: string;
  category9: Category9;
  pillar4: Pillar4;
  engineType: EngineType;
  equipment: string;
  formCue: string;
  isCustom: boolean;
  updatedAt: number;
}

export interface Program {
  id: string;
  title: string;
  description: string;
  category9: Category9;
  pillar4: Pillar4;
  engineType: EngineType;
  durationMin: number;
  difficulty: DifficultyLevel;
  equipment: string;
  isCustom: boolean;
  isSeed: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface ProgramItem {
  id: string;
  programId: string;
  exerciseId: string;
  orderIndex: number;
  targetSets: number;
  targetReps: number;
  workSec: number;
  restSec: number;
  notes: string;
}

export interface ProgramItemWithExercise extends ProgramItem {
  exerciseName: string;
  equipment: string;
  formCue: string;
}

export interface ProgramWithItems extends Program {
  items: ProgramItemWithExercise[];
}

export interface WorkoutSession {
  id: string;
  programId: string | null;
  title: string;
  category9: Category9;
  pillar4: Pillar4;
  engineType: EngineType;
  startedAt: number;
  endedAt: number;
  durationSec: number;
  distanceMeters: number | null;
  effort: EffortLevel | null;
  notes: string;
  isCompleted: boolean;
  updatedAt: number;
}

export interface SetLog {
  id: string;
  sessionId: string;
  exerciseId: string | null;
  exerciseNameSnap: string;
  setNumber: number;
  weightKg: number | null;
  reps: number | null;
  durationSec: number | null;
  isCompleted: boolean;
  isPr: boolean;
  isWarmup?: boolean;
  note?: string;
}

export interface WorkoutSessionWithSets extends WorkoutSession {
  sets: SetLog[];
}

export interface ActiveDraft {
  id: 1;
  engineType: EngineType;
  payloadJson: string;
  updatedAt: number;
}
