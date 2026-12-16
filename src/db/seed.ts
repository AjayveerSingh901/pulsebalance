import type * as SQLite from 'expo-sqlite';

import type { Category9, DifficultyLevel, EngineType, Pillar4 } from '@/types/workout';

interface SeedExercise {
  id: string;
  name: string;
  category9: Category9;
  pillar4: Pillar4;
  engineType: EngineType;
  equipment: string;
  formCue: string;
}

interface SeedProgramItem {
  id: string;
  exerciseId: string;
  targetSets: number;
  targetReps: number;
  workSec: number;
  restSec: number;
  notes?: string;
}

interface SeedProgram {
  id: string;
  title: string;
  description: string;
  category9: Category9;
  pillar4: Pillar4;
  engineType: EngineType;
  durationMin: number;
  difficulty: DifficultyLevel;
  equipment: string;
  items: SeedProgramItem[];
}

const SEED_EXERCISES: SeedExercise[] = [
  // Gym & Strength
  {
    id: 'seed-ex-incline-db-press',
    name: 'Incline Dumbbell Press',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Keep elbows at 45°, lower for 2 seconds with shoulder blades tucked.',
  },
  {
    id: 'seed-ex-ohp',
    name: 'Dumbbell Overhead Press',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Dumbbells',
    formCue: 'Brace core and glutes; press straight up without arching your lower back.',
  },
  {
    id: 'seed-ex-cable-fly',
    name: 'Cable Chest Fly',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Maintain a soft elbow bend and squeeze chest at the center.',
  },
  {
    id: 'seed-ex-tricep-pushdown',
    name: 'Tricep Rope Pushdown',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Pin elbows to your ribs and split the rope cleanly at full extension.',
  },
  {
    id: 'seed-ex-goblet-squat',
    name: 'Goblet Squat',
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Dumbbells',
    formCue: 'Hold dumbbell at chest, track knees over toes, keep chest tall.',
  },
  {
    id: 'seed-ex-lat-pulldown',
    name: 'Lat Pulldown',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Drive elbows down toward your hips; avoid swinging backward.',
  },
  {
    id: 'seed-ex-seated-row',
    name: 'Seated Cable Row',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Pull handle toward lower ribs and pause 1 second with shoulder blades back.',
  },
  {
    id: 'seed-ex-db-row',
    name: 'Dumbbell Bent-Over Row',
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Dumbbells',
    formCue: 'Hinge at hips with a flat back; pull elbows up past your torso.',
  },
  {
    id: 'seed-ex-db-floor-press',
    name: 'Dumbbell Floor Press',
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Dumbbells',
    formCue: 'Touch triceps lightly to the floor each rep, then press powerfully.',
  },
  {
    id: 'seed-ex-db-rdl',
    name: 'Dumbbell Romanian Deadlift',
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Dumbbells',
    formCue: 'Push hips straight back while keeping dumbbells close to your shins.',
  },
  {
    id: 'seed-ex-split-squat',
    name: 'Bulgarian Split Squat',
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Dumbbells',
    formCue: 'Keep front shin steady and lower back knee smoothly toward the floor.',
  },
  {
    id: 'seed-ex-reverse-lunge',
    name: 'Dumbbell Reverse Lunge',
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Dumbbells',
    formCue: 'Step back softly and drive through your front heel to stand.',
  },
  {
    id: 'seed-ex-glute-bridge',
    name: 'Weighted Glute Bridge',
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Dumbbells',
    formCue: 'Tuck ribs down and squeeze glutes at the top for a 1-second hold.',
  },

  // Bodyweight
  {
    id: 'seed-ex-pushup',
    name: 'Push-Up',
    category9: 'bodyweight',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'None',
    formCue: 'Body in one straight line; lower chest near floor with 45° elbows.',
  },
  {
    id: 'seed-ex-bw-squat',
    name: 'Bodyweight Squat',
    category9: 'bodyweight',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'None',
    formCue: 'Sit hips back and down; keep heels planted flat on the floor.',
  },
  {
    id: 'seed-ex-shoulder-taps',
    name: 'Plank Shoulder Taps',
    category9: 'bodyweight',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'None',
    formCue: 'Widen feet slightly and resist hip sway while tapping opposite shoulder.',
  },
  {
    id: 'seed-ex-walking-lunge',
    name: 'Bodyweight Walking Lunge',
    category9: 'bodyweight',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'None',
    formCue: 'Keep torso upright and take controlled, balanced strides.',
  },
  {
    id: 'seed-ex-hollow-hold',
    name: 'Hollow Body Hold',
    category9: 'bodyweight',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'None',
    formCue: 'Press lower back firmly into the floor throughout the hold.',
  },

  // Home Workout
  {
    id: 'seed-ex-jumping-jacks',
    name: 'Jumping Jacks',
    category9: 'home',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Land softly on the balls of your feet with relaxed shoulders.',
  },
  {
    id: 'seed-ex-worlds-greatest',
    name: "World's Greatest Stretch",
    category9: 'home',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Step into deep lunge and rotate upper chest toward your front knee.',
  },
  {
    id: 'seed-ex-inchworm',
    name: 'Inchworm Walkout',
    category9: 'home',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'Mat',
    formCue: 'Walk hands out to plank, pause briefly, and walk back slowly.',
  },
  {
    id: 'seed-ex-mountain-climbers',
    name: 'Controlled Mountain Climbers',
    category9: 'home',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'Mat',
    formCue: 'Keep shoulders stacked over wrists and drive knees smoothly.',
  },
  {
    id: 'seed-ex-plank-hold',
    name: 'Forearm Plank Hold',
    category9: 'home',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'Mat',
    formCue: 'Brace abs, squeeze glutes, and breathe steadily without holding breath.',
  },

  // Cardio & Running
  {
    id: 'seed-ex-marching-knees',
    name: 'Brisk High-Knee March',
    category9: 'cardio',
    pillar4: 'cardio',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Pump arms rhythmically and lift knees to hip height.',
  },
  {
    id: 'seed-ex-shadow-boxing',
    name: 'Shadow Boxing',
    category9: 'cardio',
    pillar4: 'cardio',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Stay light on your feet and snap punches smoothly without locking elbows.',
  },
  {
    id: 'seed-ex-skater-steps',
    name: 'Lateral Skater Steps',
    category9: 'cardio',
    pillar4: 'cardio',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Push side to side cleanly and absorb each landing softly.',
  },
  {
    id: 'seed-ex-zone2-cardio',
    name: 'Zone 2 Steady Cardio',
    category9: 'cardio',
    pillar4: 'cardio',
    engineType: 'session_log',
    equipment: 'None',
    formCue: 'Keep a conversational pace where you can speak in short sentences.',
  },
  {
    id: 'seed-ex-walk-interval',
    name: 'Brisk Recovery Walk',
    category9: 'running',
    pillar4: 'cardio',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Relax shoulders, swing arms naturally, and steady your breathing.',
  },
  {
    id: 'seed-ex-easy-jog',
    name: 'Easy Jog Interval',
    category9: 'running',
    pillar4: 'cardio',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Short, light steps directly beneath your hips—never overstride.',
  },
  {
    id: 'seed-ex-steady-run',
    name: 'Steady Outdoor or Treadmill Run',
    category9: 'running',
    pillar4: 'cardio',
    engineType: 'session_log',
    equipment: 'None',
    formCue: 'Tall posture, relaxed jaw and hands, rhythmic nasal/mouth breathing.',
  },

  // Yoga & Stretching
  {
    id: 'seed-ex-childs-pose',
    name: "Child's Pose",
    category9: 'yoga',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'Mat',
    formCue: 'Sink hips toward heels and breathe slowly into your lower back.',
  },
  {
    id: 'seed-ex-cat-cow',
    name: 'Cat-Cow Flow',
    category9: 'yoga',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'Mat',
    formCue: 'Inhale to drop belly and lift chest; exhale to round spine gently.',
  },
  {
    id: 'seed-ex-downward-dog',
    name: 'Downward Dog Hold',
    category9: 'yoga',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'Mat',
    formCue: 'Press palms firmly into mat and lengthen spine; bend knees slightly if tight.',
  },
  {
    id: 'seed-ex-cobra-stretch',
    name: 'Cobra Stretch',
    category9: 'yoga',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'Mat',
    formCue: 'Keep shoulders away from ears and lift chest softly with glutes relaxed.',
  },
  {
    id: 'seed-ex-low-lunge',
    name: 'Hip Flexor Low Lunge',
    category9: 'yoga',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'Mat',
    formCue: 'Tuck tailbone slightly to feel a smooth stretch across front of hip.',
  },
  {
    id: 'seed-ex-supine-twist',
    name: 'Supine Spinal Twist',
    category9: 'yoga',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'Mat',
    formCue: 'Keep both shoulders resting flat as knees drape gently to one side.',
  },
  {
    id: 'seed-ex-thread-needle',
    name: 'Thread the Needle',
    category9: 'yoga',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'Mat',
    formCue: 'Slide arm gently under torso and rest outer shoulder on mat.',
  },
  {
    id: 'seed-ex-neck-release',
    name: 'Neck Side Release',
    category9: 'stretching',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Tilt ear softly toward shoulder without forcing with your hand.',
  },
  {
    id: 'seed-ex-thoracic-open',
    name: 'Thoracic Open Book',
    category9: 'stretching',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Rotate upper back smoothly while keeping knees stacked.',
  },
  {
    id: 'seed-ex-hamstring-stretch',
    name: 'Standing Hamstring Stretch',
    category9: 'stretching',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Hinge at hips with a long spine until you feel a mild stretch behind thigh.',
  },
  {
    id: 'seed-ex-figure-four',
    name: 'Figure-Four Glute Stretch',
    category9: 'stretching',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'Mat',
    formCue: 'Cross ankle over opposite knee and draw leg gently toward chest.',
  },

  // Sports
  {
    id: 'seed-ex-sport-match',
    name: 'Court or Field Sport Match',
    category9: 'sports',
    pillar4: 'sports',
    engineType: 'session_log',
    equipment: 'None',
    formCue: 'Warm up ankles and hips for 5 minutes before full-speed play.',
  },
  {
    id: 'seed-ex-sport-agility',
    name: 'Agility & Footwork Drills',
    category9: 'sports',
    pillar4: 'sports',
    engineType: 'session_log',
    equipment: 'None',
    formCue: 'Stay low in an athletic stance with crisp, controlled cuts.',
  },
];

const SEED_PROGRAMS: SeedProgram[] = [
  // 1. Gym (2)
  {
    id: 'seed-prog-gym-push',
    title: 'Upper Body Push',
    description: 'Focused chest, shoulder, and tricep strength session with controlled rests.',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    durationMin: 35,
    difficulty: 'intermediate',
    equipment: 'Full Gym',
    items: [
      { id: 'seed-pi-gp-1', exerciseId: 'seed-ex-incline-db-press', targetSets: 3, targetReps: 10, workSec: 0, restSec: 90 },
      { id: 'seed-pi-gp-2', exerciseId: 'seed-ex-ohp', targetSets: 3, targetReps: 10, workSec: 0, restSec: 90 },
      { id: 'seed-pi-gp-3', exerciseId: 'seed-ex-cable-fly', targetSets: 3, targetReps: 12, workSec: 0, restSec: 60 },
      { id: 'seed-pi-gp-4', exerciseId: 'seed-ex-tricep-pushdown', targetSets: 3, targetReps: 12, workSec: 0, restSec: 60 },
    ],
  },
  {
    id: 'seed-prog-gym-full',
    title: 'Full Body Gym Starter',
    description: 'Balanced 4-move gym circuit hitting legs, back, and chest.',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    durationMin: 25,
    difficulty: 'beginner',
    equipment: 'Full Gym',
    items: [
      { id: 'seed-pi-gf-1', exerciseId: 'seed-ex-goblet-squat', targetSets: 3, targetReps: 10, workSec: 0, restSec: 90 },
      { id: 'seed-pi-gf-2', exerciseId: 'seed-ex-lat-pulldown', targetSets: 3, targetReps: 10, workSec: 0, restSec: 75 },
      { id: 'seed-pi-gf-3', exerciseId: 'seed-ex-incline-db-press', targetSets: 3, targetReps: 10, workSec: 0, restSec: 75 },
      { id: 'seed-pi-gf-4', exerciseId: 'seed-ex-seated-row', targetSets: 3, targetReps: 12, workSec: 0, restSec: 60 },
    ],
  },

  // 2. Strength (2)
  {
    id: 'seed-prog-str-db',
    title: 'Full Body Dumbbell Starter',
    description: 'Simple, effective dumbbell-only routine for home or gym.',
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    durationMin: 25,
    difficulty: 'beginner',
    equipment: 'Dumbbells',
    items: [
      { id: 'seed-pi-sd-1', exerciseId: 'seed-ex-goblet-squat', targetSets: 3, targetReps: 10, workSec: 0, restSec: 90 },
      { id: 'seed-pi-sd-2', exerciseId: 'seed-ex-db-row', targetSets: 3, targetReps: 10, workSec: 0, restSec: 75 },
      { id: 'seed-pi-sd-3', exerciseId: 'seed-ex-db-floor-press', targetSets: 3, targetReps: 10, workSec: 0, restSec: 75 },
      { id: 'seed-pi-sd-4', exerciseId: 'seed-ex-db-rdl', targetSets: 3, targetReps: 10, workSec: 0, restSec: 90 },
    ],
  },
  {
    id: 'seed-prog-str-lower',
    title: 'Lower Body Power',
    description: 'Single-leg stability and posterior chain strength with dumbbells.',
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    durationMin: 40,
    difficulty: 'intermediate',
    equipment: 'Dumbbells',
    items: [
      { id: 'seed-pi-sl-1', exerciseId: 'seed-ex-goblet-squat', targetSets: 4, targetReps: 8, workSec: 0, restSec: 90 },
      { id: 'seed-pi-sl-2', exerciseId: 'seed-ex-db-rdl', targetSets: 3, targetReps: 10, workSec: 0, restSec: 90 },
      { id: 'seed-pi-sl-3', exerciseId: 'seed-ex-split-squat', targetSets: 3, targetReps: 8, workSec: 0, restSec: 90 },
      { id: 'seed-pi-sl-4', exerciseId: 'seed-ex-glute-bridge', targetSets: 3, targetReps: 12, workSec: 0, restSec: 60 },
    ],
  },

  // 3. Bodyweight (2)
  {
    id: 'seed-prog-bw-express',
    title: '10-Min Bodyweight Express',
    description: 'Zero-equipment strength circuit when short on time.',
    category9: 'bodyweight',
    pillar4: 'strength',
    engineType: 'set_rep',
    durationMin: 10,
    difficulty: 'beginner',
    equipment: 'None',
    items: [
      { id: 'seed-pi-be-1', exerciseId: 'seed-ex-pushup', targetSets: 3, targetReps: 10, workSec: 0, restSec: 45 },
      { id: 'seed-pi-be-2', exerciseId: 'seed-ex-bw-squat', targetSets: 3, targetReps: 15, workSec: 0, restSec: 45 },
      { id: 'seed-pi-be-3', exerciseId: 'seed-ex-shoulder-taps', targetSets: 3, targetReps: 12, workSec: 0, restSec: 45 },
    ],
  },
  {
    id: 'seed-prog-bw-calisthenics',
    title: 'Core & Calisthenics Builder',
    description: 'Build upper, lower, and core endurance anywhere without weights.',
    category9: 'bodyweight',
    pillar4: 'strength',
    engineType: 'set_rep',
    durationMin: 25,
    difficulty: 'intermediate',
    equipment: 'None',
    items: [
      { id: 'seed-pi-bc-1', exerciseId: 'seed-ex-pushup', targetSets: 4, targetReps: 12, workSec: 0, restSec: 60 },
      { id: 'seed-pi-bc-2', exerciseId: 'seed-ex-walking-lunge', targetSets: 3, targetReps: 16, workSec: 0, restSec: 60 },
      { id: 'seed-pi-bc-3', exerciseId: 'seed-ex-shoulder-taps', targetSets: 3, targetReps: 16, workSec: 0, restSec: 45 },
      { id: 'seed-pi-bc-4', exerciseId: 'seed-ex-hollow-hold', targetSets: 3, targetReps: 1, workSec: 30, restSec: 45 },
    ],
  },

  // 4. Home Workout (2)
  {
    id: 'seed-prog-home-morning',
    title: '10-Min Living Room Wake-Up',
    description: 'Quick guided interval burst to wake up joints and heart rate.',
    category9: 'home',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    durationMin: 10,
    difficulty: 'beginner',
    equipment: 'None',
    items: [
      { id: 'seed-pi-hm-1', exerciseId: 'seed-ex-jumping-jacks', targetSets: 1, targetReps: 1, workSec: 40, restSec: 20 },
      { id: 'seed-pi-hm-2', exerciseId: 'seed-ex-bw-squat', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15 },
      { id: 'seed-pi-hm-3', exerciseId: 'seed-ex-worlds-greatest', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15 },
      { id: 'seed-pi-hm-4', exerciseId: 'seed-ex-plank-hold', targetSets: 1, targetReps: 1, workSec: 40, restSec: 20 },
    ],
  },
  {
    id: 'seed-prog-home-flow',
    title: '25-Min Home Sweat & Mobility',
    description: 'Alternates dynamic bodyweight intervals with active spine mobility.',
    category9: 'home',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    durationMin: 25,
    difficulty: 'intermediate',
    equipment: 'Mat',
    items: [
      { id: 'seed-pi-hf-1', exerciseId: 'seed-ex-inchworm', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15 },
      { id: 'seed-pi-hf-2', exerciseId: 'seed-ex-mountain-climbers', targetSets: 1, targetReps: 1, workSec: 40, restSec: 20 },
      { id: 'seed-pi-hf-3', exerciseId: 'seed-ex-cat-cow', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15 },
      { id: 'seed-pi-hf-4', exerciseId: 'seed-ex-plank-hold', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15 },
      { id: 'seed-pi-hf-5', exerciseId: 'seed-ex-worlds-greatest', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15 },
    ],
  },

  // 5. Cardio (2)
  {
    id: 'seed-prog-cardio-hiit',
    title: '15-Min Low-Impact Cardio',
    description: 'Apartment-friendly standing cardio intervals with zero jumping required.',
    category9: 'cardio',
    pillar4: 'cardio',
    engineType: 'guided_timer',
    durationMin: 15,
    difficulty: 'beginner',
    equipment: 'None',
    items: [
      { id: 'seed-pi-ch-1', exerciseId: 'seed-ex-marching-knees', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15 },
      { id: 'seed-pi-ch-2', exerciseId: 'seed-ex-shadow-boxing', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15 },
      { id: 'seed-pi-ch-3', exerciseId: 'seed-ex-skater-steps', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15 },
      { id: 'seed-pi-ch-4', exerciseId: 'seed-ex-marching-knees', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15 },
    ],
  },
  {
    id: 'seed-prog-cardio-zone2',
    title: '30-Min Zone 2 Cardio Session',
    description: 'Steady aerobic base building on bike, rower, incline walk, or elliptical.',
    category9: 'cardio',
    pillar4: 'cardio',
    engineType: 'session_log',
    durationMin: 30,
    difficulty: 'all',
    equipment: 'None',
    items: [
      { id: 'seed-pi-cz-1', exerciseId: 'seed-ex-zone2-cardio', targetSets: 1, targetReps: 1, workSec: 1800, restSec: 0 },
    ],
  },

  // 6. Running (2)
  {
    id: 'seed-prog-run-5k-int',
    title: 'Beginner 5K Walk-Run Interval',
    description: 'Guided walk/jog intervals to build running stamina safely.',
    category9: 'running',
    pillar4: 'cardio',
    engineType: 'guided_timer',
    durationMin: 25,
    difficulty: 'beginner',
    equipment: 'None',
    items: [
      { id: 'seed-pi-ri-1', exerciseId: 'seed-ex-walk-interval', targetSets: 1, targetReps: 1, workSec: 180, restSec: 0, notes: 'Warm-up walk' },
      { id: 'seed-pi-ri-2', exerciseId: 'seed-ex-easy-jog', targetSets: 1, targetReps: 1, workSec: 120, restSec: 60 },
      { id: 'seed-pi-ri-3', exerciseId: 'seed-ex-easy-jog', targetSets: 1, targetReps: 1, workSec: 150, restSec: 60 },
      { id: 'seed-pi-ri-4', exerciseId: 'seed-ex-easy-jog', targetSets: 1, targetReps: 1, workSec: 150, restSec: 60 },
      { id: 'seed-pi-ri-5', exerciseId: 'seed-ex-walk-interval', targetSets: 1, targetReps: 1, workSec: 180, restSec: 0, notes: 'Cool-down walk' },
    ],
  },
  {
    id: 'seed-prog-run-steady',
    title: '35-Min Steady Outdoor Run',
    description: 'Smooth aerobic run tracked with live stopwatch, laps, and effort.',
    category9: 'running',
    pillar4: 'cardio',
    engineType: 'session_log',
    durationMin: 35,
    difficulty: 'intermediate',
    equipment: 'None',
    items: [
      { id: 'seed-pi-rs-1', exerciseId: 'seed-ex-steady-run', targetSets: 1, targetReps: 1, workSec: 2100, restSec: 0 },
    ],
  },

  // 7. Yoga (2)
  {
    id: 'seed-prog-hip-recovery',
    title: '15-Min Hip & Back Recovery Flow',
    description: 'Great after yesterday’s leg session — eases tight hips, hamstrings, and lower back.',
    category9: 'yoga',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    durationMin: 15,
    difficulty: 'beginner',
    equipment: 'Mat',
    items: [
      { id: 'seed-pi-hr-1', exerciseId: 'seed-ex-childs-pose', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10 },
      { id: 'seed-pi-hr-2', exerciseId: 'seed-ex-cat-cow', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10 },
      { id: 'seed-pi-hr-3', exerciseId: 'seed-ex-downward-dog', targetSets: 1, targetReps: 1, workSec: 45, restSec: 10 },
      { id: 'seed-pi-hr-4', exerciseId: 'seed-ex-low-lunge', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Left side then right' },
      { id: 'seed-pi-hr-5', exerciseId: 'seed-ex-cobra-stretch', targetSets: 1, targetReps: 1, workSec: 40, restSec: 10 },
      { id: 'seed-pi-hr-6', exerciseId: 'seed-ex-supine-twist', targetSets: 1, targetReps: 1, workSec: 60, restSec: 0 },
    ],
  },
  {
    id: 'seed-prog-yoga-spine',
    title: '25-Min Morning Spine Mobility',
    description: 'Full-body gentle yoga flow to unlock shoulders, spine, and hips.',
    category9: 'yoga',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    durationMin: 25,
    difficulty: 'all',
    equipment: 'Mat',
    items: [
      { id: 'seed-pi-ys-1', exerciseId: 'seed-ex-cat-cow', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10 },
      { id: 'seed-pi-ys-2', exerciseId: 'seed-ex-thread-needle', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10 },
      { id: 'seed-pi-ys-3', exerciseId: 'seed-ex-downward-dog', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15 },
      { id: 'seed-pi-ys-4', exerciseId: 'seed-ex-low-lunge', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15 },
      { id: 'seed-pi-ys-5', exerciseId: 'seed-ex-supine-twist', targetSets: 1, targetReps: 1, workSec: 60, restSec: 0 },
    ],
  },

  // 8. Stretching (2)
  {
    id: 'seed-prog-stretch-desk',
    title: '10-Min Desk & Neck Reset',
    description: 'Relieves stiff neck, shoulders, and tight hamstrings after long sitting.',
    category9: 'stretching',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    durationMin: 10,
    difficulty: 'beginner',
    equipment: 'None',
    items: [
      { id: 'seed-pi-sdsk-1', exerciseId: 'seed-ex-neck-release', targetSets: 1, targetReps: 1, workSec: 45, restSec: 10 },
      { id: 'seed-pi-sdsk-2', exerciseId: 'seed-ex-thoracic-open', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10 },
      { id: 'seed-pi-sdsk-3', exerciseId: 'seed-ex-hamstring-stretch', targetSets: 1, targetReps: 1, workSec: 45, restSec: 10 },
    ],
  },
  {
    id: 'seed-prog-stretch-post',
    title: '20-Min Post-Workout Deep Stretch',
    description: 'Slow cool-down holds for glutes, hips, hamstrings, and back.',
    category9: 'stretching',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    durationMin: 20,
    difficulty: 'all',
    equipment: 'Mat',
    items: [
      { id: 'seed-pi-sp-1', exerciseId: 'seed-ex-hamstring-stretch', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10 },
      { id: 'seed-pi-sp-2', exerciseId: 'seed-ex-figure-four', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10 },
      { id: 'seed-pi-sp-3', exerciseId: 'seed-ex-low-lunge', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10 },
      { id: 'seed-pi-sp-4', exerciseId: 'seed-ex-childs-pose', targetSets: 1, targetReps: 1, workSec: 60, restSec: 0 },
    ],
  },

  // 9. Sports (2)
  {
    id: 'seed-prog-sports-court',
    title: '45-Min Court or Field Match',
    description: 'Track football, basketball, badminton, cricket, or tennis sessions.',
    category9: 'sports',
    pillar4: 'sports',
    engineType: 'session_log',
    durationMin: 45,
    difficulty: 'all',
    equipment: 'None',
    items: [
      { id: 'seed-pi-spc-1', exerciseId: 'seed-ex-sport-match', targetSets: 1, targetReps: 1, workSec: 2700, restSec: 0 },
    ],
  },
  {
    id: 'seed-prog-sports-drills',
    title: '25-Min Agility & Footwork Drills',
    description: 'Quick-feet sport conditioning and reaction drills.',
    category9: 'sports',
    pillar4: 'sports',
    engineType: 'session_log',
    durationMin: 25,
    difficulty: 'intermediate',
    equipment: 'None',
    items: [
      { id: 'seed-pi-spd-1', exerciseId: 'seed-ex-sport-agility', targetSets: 1, targetReps: 1, workSec: 1500, restSec: 0 },
    ],
  },
];

/**
 * Idempotently seeds starter exercises and 18 guided programs across all 9 categories.
 * Uses deterministic IDs + INSERT OR IGNORE so user-created custom data is never overwritten.
 */
export async function seedStarterCatalog(db: SQLite.SQLiteDatabase): Promise<void> {
  const [exCountRow, progCountRow] = await Promise.all([
    db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM exercises WHERE is_custom = 0'),
    db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM programs WHERE is_seed = 1'),
  ]);

  if (
    (exCountRow?.cnt ?? 0) >= SEED_EXERCISES.length &&
    (progCountRow?.cnt ?? 0) >= SEED_PROGRAMS.length
  ) {
    return;
  }

  const now = Date.now();

  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const ex of SEED_EXERCISES) {
      await txn.runAsync(
        `INSERT OR IGNORE INTO exercises (
          id, name, category_9, pillar_4, engine_type, equipment, form_cue, is_custom, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
        [ex.id, ex.name, ex.category9, ex.pillar4, ex.engineType, ex.equipment, ex.formCue, now]
      );
    }

    for (const prog of SEED_PROGRAMS) {
      await txn.runAsync(
        `INSERT OR IGNORE INTO programs (
          id, title, description, category_9, pillar_4, engine_type,
          duration_min, difficulty, equipment, is_custom, is_seed, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?)`,
        [
          prog.id,
          prog.title,
          prog.description,
          prog.category9,
          prog.pillar4,
          prog.engineType,
          prog.durationMin,
          prog.difficulty,
          prog.equipment,
          now,
          now,
        ]
      );

      for (let idx = 0; idx < prog.items.length; idx += 1) {
        const item = prog.items[idx];
        await txn.runAsync(
          `INSERT OR IGNORE INTO program_items (
            id, program_id, exercise_id, order_index, target_sets, target_reps, work_sec, rest_sec, notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            item.id,
            prog.id,
            item.exerciseId,
            idx,
            item.targetSets,
            item.targetReps,
            item.workSec,
            item.restSec,
            item.notes ?? '',
          ]
        );
      }
    }
  });
}
