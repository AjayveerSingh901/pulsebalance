import type * as SQLite from 'expo-sqlite';

import type { Category9, DifficultyLevel, EngineType, Pillar4 } from '@/types/workout';

export interface SeedExercise {
  id: string;
  name: string;
  category9: Category9;
  pillar4: Pillar4;
  engineType: EngineType;
  equipment: string;
  formCue: string;
}

export interface SeedProgramItem {
  id: string;
  exerciseId: string;
  targetSets: number;
  targetReps: number;
  workSec: number;
  restSec: number;
  notes?: string;
}

export interface SeedProgram {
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

export const SEED_EXERCISES: SeedExercise[] = [
  // Gym & Strength
  {
    id: 'seed-ex-incline-db-press',
    name: 'Incline Dumbbell Press',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Dumbbells',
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

  // --- Step 7.4 Library Expansion (+41 exercises -> 84 total) ---

  // Gym: Barbell, Cable & Machines (+14)
  {
    id: 'seed-ex-bb-bench',
    name: 'Barbell Bench Press',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Retract shoulder blades, plant feet flat, lower bar smoothly to mid-chest.',
  },
  {
    id: 'seed-ex-bb-squat',
    name: 'Barbell Back Squat',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Brace core before descending; drive knees out and push up through mid-foot.',
  },
  {
    id: 'seed-ex-bb-deadlift',
    name: 'Barbell Deadlift',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Keep bar close to shins, spine neutral, and lock out with glutes.',
  },
  {
    id: 'seed-ex-bb-row',
    name: 'Barbell Bent-Over Row',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Hinge torso near 45° and pull bar cleanly toward lower ribs.',
  },
  {
    id: 'seed-ex-face-pull',
    name: 'Cable Face Pull',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Pull rope toward forehead with high elbows and externally rotated thumbs.',
  },
  {
    id: 'seed-ex-bicep-curl',
    name: 'Cable Bicep Curl',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Keep elbows tucked at sides and control the lowering phase.',
  },
  {
    id: 'seed-ex-leg-press',
    name: 'Leg Press Machine',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Lower until knees reach 90° while keeping hips glued to the pad.',
  },
  {
    id: 'seed-ex-leg-curl',
    name: 'Seated Leg Curl',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Squeeze hamstrings at full curl and avoid swinging your torso.',
  },
  {
    id: 'seed-ex-leg-extension',
    name: 'Leg Extension',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Pause briefly at the top for quad contraction, then lower slowly.',
  },
  {
    id: 'seed-ex-calf-raise',
    name: 'Standing Calf Raise',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Full stretch at the bottom and 1-second hold at peak height.',
  },
  {
    id: 'seed-ex-chest-press-machine',
    name: 'Machine Chest Press',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Keep chest lifted and stop just short of locking out elbows.',
  },
  {
    id: 'seed-ex-assisted-pullup',
    name: 'Assisted Pull-Up',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Full Gym',
    formCue: 'Lead with chest toward the bar and lower under full control.',
  },
  {
    id: 'seed-ex-hammer-curl',
    name: 'Dumbbell Hammer Curl',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Dumbbells',
    formCue: 'Keep palms facing inward and avoid rocking at the lower back.',
  },
  {
    id: 'seed-ex-lateral-raise',
    name: 'Dumbbell Lateral Raise',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Dumbbells',
    formCue: 'Raise arms softly to shoulder height leading slightly with elbows.',
  },

  // Strength: Kettlebell & Dumbbell (+6)
  {
    id: 'seed-ex-kb-swing',
    name: 'Kettlebell Swing',
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Kettlebell',
    formCue: 'Snap hips forward sharply; let arms stay relaxed like ropes.',
  },
  {
    id: 'seed-ex-kb-goblet-squat',
    name: 'Kettlebell Goblet Squat',
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Kettlebell',
    formCue: 'Grip bell by the horns close to chest and sit tall between hips.',
  },
  {
    id: 'seed-ex-kb-clean-press',
    name: 'Kettlebell Clean & Press',
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Kettlebell',
    formCue: 'Tuck elbow tight in the rack position, then press straight overhead.',
  },
  {
    id: 'seed-ex-kb-halo',
    name: 'Kettlebell Halo',
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Kettlebell',
    formCue: 'Circle bell closely around head while keeping ribs and neck still.',
  },
  {
    id: 'seed-ex-farmers-carry',
    name: "Dumbbell Farmer's Carry",
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Dumbbells',
    formCue: 'Stand tall, pack shoulders down, and walk with crisp even steps.',
  },
  {
    id: 'seed-ex-db-sumo-squat',
    name: 'Dumbbell Sumo Squat',
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Dumbbells',
    formCue: 'Wide stance with toes turned out; keep torso upright and squeeze glutes.',
  },

  // Bodyweight (+6)
  {
    id: 'seed-ex-pullup',
    name: 'Pull-Up',
    category9: 'bodyweight',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Pull-Up Bar',
    formCue: 'Start from a relaxed dead hang, pull elbows down toward pockets.',
  },
  {
    id: 'seed-ex-bench-dip',
    name: 'Bench or Chair Dip',
    category9: 'bodyweight',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Bench / Chair',
    formCue: 'Keep back close to the edge and elbows pointing straight behind.',
  },
  {
    id: 'seed-ex-diamond-pushup',
    name: 'Diamond Push-Up',
    category9: 'bodyweight',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'None',
    formCue: 'Form a loose diamond under chest and keep elbows grazing ribs.',
  },
  {
    id: 'seed-ex-pike-pushup',
    name: 'Pike Push-Up',
    category9: 'bodyweight',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'None',
    formCue: 'Lift hips high into an inverted V and lower crown of head forward.',
  },
  {
    id: 'seed-ex-wall-sit',
    name: 'Wall Sit',
    category9: 'bodyweight',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'None',
    formCue: 'Back flat against wall, thighs parallel to floor, steady breathing.',
  },
  {
    id: 'seed-ex-step-up',
    name: 'Bodyweight Step-Up',
    category9: 'bodyweight',
    pillar4: 'strength',
    engineType: 'set_rep',
    equipment: 'Bench / Step',
    formCue: 'Drive through the top heel without pushing off the trailing foot.',
  },

  // Home Workout (+4)
  {
    id: 'seed-ex-dead-bug',
    name: 'Dead Bug Core Control',
    category9: 'home',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'Mat',
    formCue: 'Extend opposite arm and leg slowly while lower back stays glued down.',
  },
  {
    id: 'seed-ex-bird-dog',
    name: 'Bird-Dog Balance Hold',
    category9: 'home',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'Mat',
    formCue: 'Reach long through fingertips and heel without twisting hips.',
  },
  {
    id: 'seed-ex-bear-crawl-hold',
    name: 'Bear Crawl Knee Hover',
    category9: 'home',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'Mat',
    formCue: 'Hover knees 1 inch off the mat with a flat tabletop spine.',
  },
  {
    id: 'seed-ex-wall-angels',
    name: 'Wall Angels',
    category9: 'home',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Slide wrists gently up the wall while keeping ribs tucked down.',
  },

  // Cardio & Running (+5)
  {
    id: 'seed-ex-burpee-stepback',
    name: 'Step-Back Burpee',
    category9: 'cardio',
    pillar4: 'cardio',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Hands down, step feet smoothly to plank, stand tall with overhead reach.',
  },
  {
    id: 'seed-ex-jump-rope',
    name: 'Jump Rope or Invisible Rope',
    category9: 'cardio',
    pillar4: 'cardio',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Small springy hops just clear of the floor with relaxed wrists.',
  },
  {
    id: 'seed-ex-boxing-combos',
    name: 'Jab-Cross-Hook Combo',
    category9: 'cardio',
    pillar4: 'cardio',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Rotate hips into each strike and keep guard hands up by cheekbones.',
  },
  {
    id: 'seed-ex-tempo-run',
    name: 'Tempo / Progression Run',
    category9: 'running',
    pillar4: 'cardio',
    engineType: 'session_log',
    equipment: 'None',
    formCue: 'Ease into the opening 10 minutes before settling into brisk rhythm.',
  },
  {
    id: 'seed-ex-hill-walk',
    name: 'Incline Power Walk',
    category9: 'running',
    pillar4: 'cardio',
    engineType: 'session_log',
    equipment: 'None',
    formCue: 'Short uphill strides leaning gently from ankles without holding rails.',
  },

  // Yoga & Stretching (+4)
  {
    id: 'seed-ex-pigeon-pose',
    name: 'Half Pigeon Hip Stretch',
    category9: 'yoga',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'Mat',
    formCue: 'Square hips gently toward mat; prop front hip if needed for comfort.',
  },
  {
    id: 'seed-ex-legs-up-wall',
    name: 'Legs-Up-the-Wall Rest',
    category9: 'yoga',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'Mat',
    formCue: 'Soften jaw and shoulders; slow down your exhales.',
  },
  {
    id: 'seed-ex-quad-stretch',
    name: 'Standing Quad Stretch',
    category9: 'stretching',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Keep knees close together and tuck hips gently forward.',
  },
  {
    id: 'seed-ex-shoulder-cross',
    name: 'Cross-Body Shoulder Stretch',
    category9: 'stretching',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Draw arm gently across chest while keeping shoulder dropped low.',
  },

  // Sports (+2)
  {
    id: 'seed-ex-leg-swings',
    name: 'Dynamic Leg Swings',
    category9: 'sports',
    pillar4: 'sports',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Hold a wall lightly and swing smoothly front-to-back and side-to-side.',
  },
  {
    id: 'seed-ex-lateral-shuffle',
    name: 'Lateral Defensive Shuffles',
    category9: 'sports',
    pillar4: 'sports',
    engineType: 'guided_timer',
    equipment: 'None',
    formCue: 'Stay athletic and low; never cross your feet during side shuffles.',
  },
];

export const SEED_PROGRAMS: SeedProgram[] = [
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
    description: 'Two lively guided rounds plus a spine cool-down to wake up joints and heart rate.',
    category9: 'home',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    durationMin: 10,
    difficulty: 'beginner',
    equipment: 'Mat',
    items: [
      { id: 'seed-pi-hm-1', exerciseId: 'seed-ex-jumping-jacks', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 1 of 2' },
      { id: 'seed-pi-hm-2', exerciseId: 'seed-ex-bw-squat', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 1 of 2' },
      { id: 'seed-pi-hm-3', exerciseId: 'seed-ex-worlds-greatest', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 1 of 2 • Left then right' },
      { id: 'seed-pi-hm-4', exerciseId: 'seed-ex-plank-hold', targetSets: 1, targetReps: 1, workSec: 45, restSec: 20, notes: 'Round 1 of 2' },
      { id: 'seed-pi-hm-5', exerciseId: 'seed-ex-jumping-jacks', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 2 of 2' },
      { id: 'seed-pi-hm-6', exerciseId: 'seed-ex-bw-squat', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 2 of 2' },
      { id: 'seed-pi-hm-7', exerciseId: 'seed-ex-worlds-greatest', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 2 of 2 • Left then right' },
      { id: 'seed-pi-hm-8', exerciseId: 'seed-ex-plank-hold', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 2 of 2' },
      { id: 'seed-pi-hm-9', exerciseId: 'seed-ex-cat-cow', targetSets: 1, targetReps: 1, workSec: 60, restSec: 0, notes: 'Cool-down' },
    ],
  },
  {
    id: 'seed-prog-home-flow',
    title: '25-Min Home Sweat & Mobility',
    description: 'Four guided rounds alternating bodyweight intervals with active spine mobility.',
    category9: 'home',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    durationMin: 25,
    difficulty: 'intermediate',
    equipment: 'Mat',
    items: [
      { id: 'seed-pi-hf-w1', exerciseId: 'seed-ex-jumping-jacks', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Warm-up' },
      { id: 'seed-pi-hf-w2', exerciseId: 'seed-ex-dead-bug', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Warm-up' },
      { id: 'seed-pi-hf-r1-1', exerciseId: 'seed-ex-inchworm', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 1 of 4' },
      { id: 'seed-pi-hf-r1-2', exerciseId: 'seed-ex-mountain-climbers', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 1 of 4' },
      { id: 'seed-pi-hf-r1-3', exerciseId: 'seed-ex-cat-cow', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 1 of 4' },
      { id: 'seed-pi-hf-r1-4', exerciseId: 'seed-ex-plank-hold', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 1 of 4' },
      { id: 'seed-pi-hf-r1-5', exerciseId: 'seed-ex-worlds-greatest', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 1 of 4 • Left then right' },
      { id: 'seed-pi-hf-r2-1', exerciseId: 'seed-ex-inchworm', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 2 of 4' },
      { id: 'seed-pi-hf-r2-2', exerciseId: 'seed-ex-mountain-climbers', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 2 of 4' },
      { id: 'seed-pi-hf-r2-3', exerciseId: 'seed-ex-cat-cow', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 2 of 4' },
      { id: 'seed-pi-hf-r2-4', exerciseId: 'seed-ex-plank-hold', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 2 of 4' },
      { id: 'seed-pi-hf-r2-5', exerciseId: 'seed-ex-worlds-greatest', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 2 of 4 • Left then right' },
      { id: 'seed-pi-hf-r3-1', exerciseId: 'seed-ex-inchworm', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 3 of 4' },
      { id: 'seed-pi-hf-r3-2', exerciseId: 'seed-ex-mountain-climbers', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 3 of 4' },
      { id: 'seed-pi-hf-r3-3', exerciseId: 'seed-ex-cat-cow', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 3 of 4' },
      { id: 'seed-pi-hf-r3-4', exerciseId: 'seed-ex-plank-hold', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 3 of 4' },
      { id: 'seed-pi-hf-r3-5', exerciseId: 'seed-ex-worlds-greatest', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 3 of 4 • Left then right' },
      { id: 'seed-pi-hf-r4-1', exerciseId: 'seed-ex-inchworm', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 4 of 4' },
      { id: 'seed-pi-hf-r4-2', exerciseId: 'seed-ex-mountain-climbers', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 4 of 4' },
      { id: 'seed-pi-hf-r4-3', exerciseId: 'seed-ex-cat-cow', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 4 of 4' },
      { id: 'seed-pi-hf-r4-4', exerciseId: 'seed-ex-plank-hold', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 4 of 4' },
      { id: 'seed-pi-hf-r4-5', exerciseId: 'seed-ex-worlds-greatest', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 4 of 4 • Left then right' },
      { id: 'seed-pi-hf-cd', exerciseId: 'seed-ex-childs-pose', targetSets: 1, targetReps: 1, workSec: 90, restSec: 0, notes: 'Cool-down' },
    ],
  },

  // 5. Cardio (2)
  {
    id: 'seed-prog-cardio-hiit',
    title: '15-Min Low-Impact Cardio',
    description: 'Apartment-friendly standing and floor cardio rounds with smooth, low-impact footwork.',
    category9: 'cardio',
    pillar4: 'cardio',
    engineType: 'guided_timer',
    durationMin: 15,
    difficulty: 'beginner',
    equipment: 'Mat',
    items: [
      { id: 'seed-pi-ch-w1', exerciseId: 'seed-ex-marching-knees', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Warm-up' },
      { id: 'seed-pi-ch-r1-1', exerciseId: 'seed-ex-shadow-boxing', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 1 of 3' },
      { id: 'seed-pi-ch-r1-2', exerciseId: 'seed-ex-marching-knees', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 1 of 3' },
      { id: 'seed-pi-ch-r1-3', exerciseId: 'seed-ex-skater-steps', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 1 of 3' },
      { id: 'seed-pi-ch-r1-4', exerciseId: 'seed-ex-inchworm', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 1 of 3' },
      { id: 'seed-pi-ch-r2-1', exerciseId: 'seed-ex-shadow-boxing', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 2 of 3' },
      { id: 'seed-pi-ch-r2-2', exerciseId: 'seed-ex-marching-knees', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 2 of 3' },
      { id: 'seed-pi-ch-r2-3', exerciseId: 'seed-ex-skater-steps', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 2 of 3' },
      { id: 'seed-pi-ch-r2-4', exerciseId: 'seed-ex-inchworm', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 2 of 3' },
      { id: 'seed-pi-ch-r3-1', exerciseId: 'seed-ex-shadow-boxing', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 3 of 3' },
      { id: 'seed-pi-ch-r3-2', exerciseId: 'seed-ex-marching-knees', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 3 of 3' },
      { id: 'seed-pi-ch-r3-3', exerciseId: 'seed-ex-skater-steps', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 3 of 3' },
      { id: 'seed-pi-ch-r3-4', exerciseId: 'seed-ex-inchworm', targetSets: 1, targetReps: 1, workSec: 45, restSec: 15, notes: 'Round 3 of 3' },
      { id: 'seed-pi-ch-cd1', exerciseId: 'seed-ex-quad-stretch', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Cool-down • 30s each leg' },
      { id: 'seed-pi-ch-cd2', exerciseId: 'seed-ex-neck-release', targetSets: 1, targetReps: 1, workSec: 45, restSec: 0, notes: 'Cool-down • Left then right' },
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
    description: 'Guided 25-minute walk/jog intervals to build running stamina safely.',
    category9: 'running',
    pillar4: 'cardio',
    engineType: 'guided_timer',
    durationMin: 25,
    difficulty: 'beginner',
    equipment: 'None',
    items: [
      { id: 'seed-pi-ri-1', exerciseId: 'seed-ex-walk-interval', targetSets: 1, targetReps: 1, workSec: 240, restSec: 0, notes: 'Warm-up walk (4 min)' },
      { id: 'seed-pi-ri-2', exerciseId: 'seed-ex-easy-jog', targetSets: 1, targetReps: 1, workSec: 120, restSec: 60, notes: 'Interval 1 of 5' },
      { id: 'seed-pi-ri-3', exerciseId: 'seed-ex-easy-jog', targetSets: 1, targetReps: 1, workSec: 150, restSec: 60, notes: 'Interval 2 of 5' },
      { id: 'seed-pi-ri-4', exerciseId: 'seed-ex-easy-jog', targetSets: 1, targetReps: 1, workSec: 180, restSec: 60, notes: 'Interval 3 of 5' },
      { id: 'seed-pi-ri-5', exerciseId: 'seed-ex-easy-jog', targetSets: 1, targetReps: 1, workSec: 180, restSec: 60, notes: 'Interval 4 of 5' },
      { id: 'seed-pi-ri-6', exerciseId: 'seed-ex-easy-jog', targetSets: 1, targetReps: 1, workSec: 120, restSec: 60, notes: 'Interval 5 of 5' },
      { id: 'seed-pi-ri-7', exerciseId: 'seed-ex-walk-interval', targetSets: 1, targetReps: 1, workSec: 240, restSec: 0, notes: 'Cool-down walk (4 min)' },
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
    description: 'Two gentle rounds to ease tight hips, hamstrings, and lower back after leg day.',
    category9: 'yoga',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    durationMin: 15,
    difficulty: 'beginner',
    equipment: 'Mat',
    items: [
      { id: 'seed-pi-hr-r1-1', exerciseId: 'seed-ex-childs-pose', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 1 of 2' },
      { id: 'seed-pi-hr-r1-2', exerciseId: 'seed-ex-cat-cow', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 1 of 2' },
      { id: 'seed-pi-hr-r1-3', exerciseId: 'seed-ex-downward-dog', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 1 of 2' },
      { id: 'seed-pi-hr-r1-4', exerciseId: 'seed-ex-low-lunge', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 1 of 2 • 45s left, 45s right' },
      { id: 'seed-pi-hr-r1-5', exerciseId: 'seed-ex-hamstring-stretch', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 1 of 2 • 30s each side' },
      { id: 'seed-pi-hr-r1-6', exerciseId: 'seed-ex-supine-twist', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 1 of 2 • 45s each side' },
      { id: 'seed-pi-hr-r2-1', exerciseId: 'seed-ex-childs-pose', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 2 of 2' },
      { id: 'seed-pi-hr-r2-2', exerciseId: 'seed-ex-cat-cow', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 2 of 2' },
      { id: 'seed-pi-hr-r2-3', exerciseId: 'seed-ex-cobra-stretch', targetSets: 1, targetReps: 1, workSec: 45, restSec: 10, notes: 'Round 2 of 2' },
      { id: 'seed-pi-hr-r2-4', exerciseId: 'seed-ex-low-lunge', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 2 of 2 • 45s left, 45s right' },
      { id: 'seed-pi-hr-r2-5', exerciseId: 'seed-ex-hamstring-stretch', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 2 of 2 • 30s each side' },
      { id: 'seed-pi-hr-r2-6', exerciseId: 'seed-ex-supine-twist', targetSets: 1, targetReps: 1, workSec: 90, restSec: 0, notes: 'Round 2 of 2 • 45s each side' },
    ],
  },
  {
    id: 'seed-prog-yoga-spine',
    title: '25-Min Morning Spine Mobility',
    description: 'Three slow yoga rounds to unlock shoulders, spine, and hips.',
    category9: 'yoga',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    durationMin: 25,
    difficulty: 'all',
    equipment: 'Mat',
    items: [
      { id: 'seed-pi-ys-r1-1', exerciseId: 'seed-ex-cat-cow', targetSets: 1, targetReps: 1, workSec: 75, restSec: 10, notes: 'Round 1 of 3' },
      { id: 'seed-pi-ys-r1-2', exerciseId: 'seed-ex-thread-needle', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 1 of 3 • 45s each side' },
      { id: 'seed-pi-ys-r1-3', exerciseId: 'seed-ex-downward-dog', targetSets: 1, targetReps: 1, workSec: 75, restSec: 15, notes: 'Round 1 of 3' },
      { id: 'seed-pi-ys-r1-4', exerciseId: 'seed-ex-low-lunge', targetSets: 1, targetReps: 1, workSec: 90, restSec: 15, notes: 'Round 1 of 3 • 45s each side' },
      { id: 'seed-pi-ys-r1-5', exerciseId: 'seed-ex-supine-twist', targetSets: 1, targetReps: 1, workSec: 90, restSec: 15, notes: 'Round 1 of 3 • 45s each side' },
      { id: 'seed-pi-ys-r2-1', exerciseId: 'seed-ex-cat-cow', targetSets: 1, targetReps: 1, workSec: 75, restSec: 10, notes: 'Round 2 of 3' },
      { id: 'seed-pi-ys-r2-2', exerciseId: 'seed-ex-thread-needle', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 2 of 3 • 45s each side' },
      { id: 'seed-pi-ys-r2-3', exerciseId: 'seed-ex-downward-dog', targetSets: 1, targetReps: 1, workSec: 75, restSec: 15, notes: 'Round 2 of 3' },
      { id: 'seed-pi-ys-r2-4', exerciseId: 'seed-ex-low-lunge', targetSets: 1, targetReps: 1, workSec: 90, restSec: 15, notes: 'Round 2 of 3 • 45s each side' },
      { id: 'seed-pi-ys-r2-5', exerciseId: 'seed-ex-supine-twist', targetSets: 1, targetReps: 1, workSec: 90, restSec: 15, notes: 'Round 2 of 3 • 45s each side' },
      { id: 'seed-pi-ys-r3-1', exerciseId: 'seed-ex-cat-cow', targetSets: 1, targetReps: 1, workSec: 75, restSec: 10, notes: 'Round 3 of 3' },
      { id: 'seed-pi-ys-r3-2', exerciseId: 'seed-ex-thread-needle', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 3 of 3 • 45s each side' },
      { id: 'seed-pi-ys-r3-3', exerciseId: 'seed-ex-downward-dog', targetSets: 1, targetReps: 1, workSec: 75, restSec: 15, notes: 'Round 3 of 3' },
      { id: 'seed-pi-ys-r3-4', exerciseId: 'seed-ex-low-lunge', targetSets: 1, targetReps: 1, workSec: 90, restSec: 15, notes: 'Round 3 of 3 • 45s each side' },
      { id: 'seed-pi-ys-r3-5', exerciseId: 'seed-ex-supine-twist', targetSets: 1, targetReps: 1, workSec: 90, restSec: 15, notes: 'Round 3 of 3 • 45s each side' },
      { id: 'seed-pi-ys-cd', exerciseId: 'seed-ex-childs-pose', targetSets: 1, targetReps: 1, workSec: 60, restSec: 0, notes: 'Cool-down' },
    ],
  },

  // 8. Stretching (2)
  {
    id: 'seed-prog-stretch-desk',
    title: '10-Min Desk & Neck Reset',
    description: 'Two gentle rounds relieving stiff neck, shoulders, and tight hamstrings after sitting.',
    category9: 'stretching',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    durationMin: 10,
    difficulty: 'beginner',
    equipment: 'None',
    items: [
      { id: 'seed-pi-sdsk-r1-1', exerciseId: 'seed-ex-neck-release', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 1 of 2 • 30s each side' },
      { id: 'seed-pi-sdsk-r1-2', exerciseId: 'seed-ex-thoracic-open', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 1 of 2 • 45s each side' },
      { id: 'seed-pi-sdsk-r1-3', exerciseId: 'seed-ex-hamstring-stretch', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 1 of 2 • 30s each side' },
      { id: 'seed-pi-sdsk-r1-4', exerciseId: 'seed-ex-shoulder-cross', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 1 of 2 • 30s each side' },
      { id: 'seed-pi-sdsk-r2-1', exerciseId: 'seed-ex-neck-release', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 2 of 2 • 30s each side' },
      { id: 'seed-pi-sdsk-r2-2', exerciseId: 'seed-ex-thoracic-open', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 2 of 2 • 45s each side' },
      { id: 'seed-pi-sdsk-r2-3', exerciseId: 'seed-ex-hamstring-stretch', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 2 of 2 • 30s each side' },
      { id: 'seed-pi-sdsk-r2-4', exerciseId: 'seed-ex-shoulder-cross', targetSets: 1, targetReps: 1, workSec: 60, restSec: 0, notes: 'Round 2 of 2 • 30s each side' },
    ],
  },
  {
    id: 'seed-prog-stretch-post',
    title: '20-Min Post-Workout Deep Stretch',
    description: 'Three calm rounds of deep holds for glutes, hips, hamstrings, and back.',
    category9: 'stretching',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    durationMin: 20,
    difficulty: 'all',
    equipment: 'Mat',
    items: [
      { id: 'seed-pi-sp-r1-1', exerciseId: 'seed-ex-hamstring-stretch', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 1 of 3 • 45s each side' },
      { id: 'seed-pi-sp-r1-2', exerciseId: 'seed-ex-figure-four', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 1 of 3 • 45s each side' },
      { id: 'seed-pi-sp-r1-3', exerciseId: 'seed-ex-low-lunge', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 1 of 3 • 45s each side' },
      { id: 'seed-pi-sp-r1-4', exerciseId: 'seed-ex-childs-pose', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 1 of 3' },
      { id: 'seed-pi-sp-r2-1', exerciseId: 'seed-ex-hamstring-stretch', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 2 of 3 • 45s each side' },
      { id: 'seed-pi-sp-r2-2', exerciseId: 'seed-ex-figure-four', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 2 of 3 • 45s each side' },
      { id: 'seed-pi-sp-r2-3', exerciseId: 'seed-ex-low-lunge', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 2 of 3 • 45s each side' },
      { id: 'seed-pi-sp-r2-4', exerciseId: 'seed-ex-childs-pose', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 2 of 3' },
      { id: 'seed-pi-sp-r3-1', exerciseId: 'seed-ex-hamstring-stretch', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 3 of 3 • 45s each side' },
      { id: 'seed-pi-sp-r3-2', exerciseId: 'seed-ex-figure-four', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 3 of 3 • 45s each side' },
      { id: 'seed-pi-sp-r3-3', exerciseId: 'seed-ex-low-lunge', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 3 of 3 • 45s each side' },
      { id: 'seed-pi-sp-r3-4', exerciseId: 'seed-ex-childs-pose', targetSets: 1, targetReps: 1, workSec: 90, restSec: 0, notes: 'Round 3 of 3' },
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

  // --- Step 7.4 Program Expansion (+10 programs -> 28 total) ---

  // Gym (+2)
  {
    id: 'seed-prog-gym-pull',
    title: 'Upper Body Pull',
    description: 'Back, rear delt, and bicep session built around compound pulls.',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    durationMin: 45,
    difficulty: 'intermediate',
    equipment: 'Full Gym',
    items: [
      { id: 'seed-pi-gpl-1', exerciseId: 'seed-ex-bb-row', targetSets: 4, targetReps: 8, workSec: 0, restSec: 90 },
      { id: 'seed-pi-gpl-2', exerciseId: 'seed-ex-assisted-pullup', targetSets: 3, targetReps: 10, workSec: 0, restSec: 90 },
      { id: 'seed-pi-gpl-3', exerciseId: 'seed-ex-seated-row', targetSets: 3, targetReps: 12, workSec: 0, restSec: 75 },
      { id: 'seed-pi-gpl-4', exerciseId: 'seed-ex-face-pull', targetSets: 3, targetReps: 15, workSec: 0, restSec: 60 },
      { id: 'seed-pi-gpl-5', exerciseId: 'seed-ex-bicep-curl', targetSets: 3, targetReps: 12, workSec: 0, restSec: 60 },
    ],
  },
  {
    id: 'seed-prog-gym-legs',
    title: 'Barbell Leg Foundation',
    description: 'Classic squat, leg press, hamstring, and calf strength workout.',
    category9: 'gym',
    pillar4: 'strength',
    engineType: 'set_rep',
    durationMin: 45,
    difficulty: 'intermediate',
    equipment: 'Full Gym',
    items: [
      { id: 'seed-pi-glg-1', exerciseId: 'seed-ex-bb-squat', targetSets: 4, targetReps: 6, workSec: 0, restSec: 120 },
      { id: 'seed-pi-glg-2', exerciseId: 'seed-ex-leg-press', targetSets: 3, targetReps: 10, workSec: 0, restSec: 90 },
      { id: 'seed-pi-glg-3', exerciseId: 'seed-ex-leg-curl', targetSets: 3, targetReps: 12, workSec: 0, restSec: 75 },
      { id: 'seed-pi-glg-4', exerciseId: 'seed-ex-calf-raise', targetSets: 3, targetReps: 15, workSec: 0, restSec: 60 },
    ],
  },

  // Strength (+1)
  {
    id: 'seed-prog-str-kettlebell',
    title: 'Kettlebell Full-Body Power',
    description: 'Athletic kettlebell conditioning combining hinges, squats, and presses.',
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    durationMin: 25,
    difficulty: 'intermediate',
    equipment: 'Kettlebell',
    items: [
      { id: 'seed-pi-skb-1', exerciseId: 'seed-ex-kb-halo', targetSets: 2, targetReps: 10, workSec: 0, restSec: 45 },
      { id: 'seed-pi-skb-2', exerciseId: 'seed-ex-kb-goblet-squat', targetSets: 3, targetReps: 10, workSec: 0, restSec: 75 },
      { id: 'seed-pi-skb-3', exerciseId: 'seed-ex-kb-swing', targetSets: 4, targetReps: 15, workSec: 0, restSec: 75 },
      { id: 'seed-pi-skb-4', exerciseId: 'seed-ex-kb-clean-press', targetSets: 3, targetReps: 8, workSec: 0, restSec: 90 },
    ],
  },

  // Bodyweight (+1)
  {
    id: 'seed-prog-bw-lower',
    title: 'Lower Body Bodyweight Burn',
    description: 'Quads, glutes, and balance circuit using bodyweight and a sturdy step or bench.',
    category9: 'bodyweight',
    pillar4: 'strength',
    engineType: 'set_rep',
    durationMin: 25,
    difficulty: 'intermediate',
    equipment: 'Bench / Step',
    items: [
      { id: 'seed-pi-bwl-1', exerciseId: 'seed-ex-bw-squat', targetSets: 3, targetReps: 20, workSec: 0, restSec: 60 },
      { id: 'seed-pi-bwl-2', exerciseId: 'seed-ex-walking-lunge', targetSets: 3, targetReps: 16, workSec: 0, restSec: 60 },
      { id: 'seed-pi-bwl-3', exerciseId: 'seed-ex-step-up', targetSets: 3, targetReps: 12, workSec: 0, restSec: 60, notes: '12 reps per leg' },
      { id: 'seed-pi-bwl-4', exerciseId: 'seed-ex-wall-sit', targetSets: 3, targetReps: 1, workSec: 45, restSec: 60 },
    ],
  },

  // Home (+1)
  {
    id: 'seed-prog-home-core-flow',
    title: '45-Min Home Core & Mobility Flow',
    description: 'Full 45-minute session: warm-up, five core & mobility rounds, and deep cool-down.',
    category9: 'home',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    durationMin: 45,
    difficulty: 'intermediate',
    equipment: 'Mat',
    items: [
      { id: 'seed-pi-hcf-w1', exerciseId: 'seed-ex-jumping-jacks', targetSets: 1, targetReps: 1, workSec: 45, restSec: 10, notes: 'Warm-up' },
      { id: 'seed-pi-hcf-w2', exerciseId: 'seed-ex-inchworm', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Warm-up' },
      { id: 'seed-pi-hcf-w3', exerciseId: 'seed-ex-cat-cow', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Warm-up' },
      { id: 'seed-pi-hcf-w4', exerciseId: 'seed-ex-worlds-greatest', targetSets: 1, targetReps: 1, workSec: 75, restSec: 15, notes: 'Warm-up • Left then right' },
      { id: 'seed-pi-hcf-r1-1', exerciseId: 'seed-ex-wall-angels', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 1 of 5' },
      { id: 'seed-pi-hcf-r1-2', exerciseId: 'seed-ex-dead-bug', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 1 of 5' },
      { id: 'seed-pi-hcf-r1-3', exerciseId: 'seed-ex-bird-dog', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 1 of 5' },
      { id: 'seed-pi-hcf-r1-4', exerciseId: 'seed-ex-bear-crawl-hold', targetSets: 1, targetReps: 1, workSec: 45, restSec: 10, notes: 'Round 1 of 5' },
      { id: 'seed-pi-hcf-r1-5', exerciseId: 'seed-ex-plank-hold', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 1 of 5' },
      { id: 'seed-pi-hcf-r1-6', exerciseId: 'seed-ex-inchworm', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 1 of 5' },
      { id: 'seed-pi-hcf-r2-1', exerciseId: 'seed-ex-wall-angels', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 2 of 5' },
      { id: 'seed-pi-hcf-r2-2', exerciseId: 'seed-ex-dead-bug', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 2 of 5' },
      { id: 'seed-pi-hcf-r2-3', exerciseId: 'seed-ex-bird-dog', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 2 of 5' },
      { id: 'seed-pi-hcf-r2-4', exerciseId: 'seed-ex-bear-crawl-hold', targetSets: 1, targetReps: 1, workSec: 45, restSec: 10, notes: 'Round 2 of 5' },
      { id: 'seed-pi-hcf-r2-5', exerciseId: 'seed-ex-plank-hold', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 2 of 5' },
      { id: 'seed-pi-hcf-r2-6', exerciseId: 'seed-ex-inchworm', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 2 of 5' },
      { id: 'seed-pi-hcf-r3-1', exerciseId: 'seed-ex-wall-angels', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 3 of 5' },
      { id: 'seed-pi-hcf-r3-2', exerciseId: 'seed-ex-dead-bug', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 3 of 5' },
      { id: 'seed-pi-hcf-r3-3', exerciseId: 'seed-ex-bird-dog', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 3 of 5' },
      { id: 'seed-pi-hcf-r3-4', exerciseId: 'seed-ex-bear-crawl-hold', targetSets: 1, targetReps: 1, workSec: 45, restSec: 10, notes: 'Round 3 of 5' },
      { id: 'seed-pi-hcf-r3-5', exerciseId: 'seed-ex-plank-hold', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 3 of 5' },
      { id: 'seed-pi-hcf-r3-6', exerciseId: 'seed-ex-inchworm', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 3 of 5' },
      { id: 'seed-pi-hcf-r4-1', exerciseId: 'seed-ex-wall-angels', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 4 of 5' },
      { id: 'seed-pi-hcf-r4-2', exerciseId: 'seed-ex-dead-bug', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 4 of 5' },
      { id: 'seed-pi-hcf-r4-3', exerciseId: 'seed-ex-bird-dog', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 4 of 5' },
      { id: 'seed-pi-hcf-r4-4', exerciseId: 'seed-ex-bear-crawl-hold', targetSets: 1, targetReps: 1, workSec: 45, restSec: 10, notes: 'Round 4 of 5' },
      { id: 'seed-pi-hcf-r4-5', exerciseId: 'seed-ex-plank-hold', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 4 of 5' },
      { id: 'seed-pi-hcf-r4-6', exerciseId: 'seed-ex-inchworm', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 4 of 5' },
      { id: 'seed-pi-hcf-r5-1', exerciseId: 'seed-ex-wall-angels', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 5 of 5' },
      { id: 'seed-pi-hcf-r5-2', exerciseId: 'seed-ex-dead-bug', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 5 of 5' },
      { id: 'seed-pi-hcf-r5-3', exerciseId: 'seed-ex-bird-dog', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 5 of 5' },
      { id: 'seed-pi-hcf-r5-4', exerciseId: 'seed-ex-bear-crawl-hold', targetSets: 1, targetReps: 1, workSec: 45, restSec: 10, notes: 'Round 5 of 5' },
      { id: 'seed-pi-hcf-r5-5', exerciseId: 'seed-ex-plank-hold', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 5 of 5' },
      { id: 'seed-pi-hcf-r5-6', exerciseId: 'seed-ex-inchworm', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Round 5 of 5' },
      { id: 'seed-pi-hcf-cd1', exerciseId: 'seed-ex-childs-pose', targetSets: 1, targetReps: 1, workSec: 75, restSec: 15, notes: 'Cool-down' },
      { id: 'seed-pi-hcf-cd2', exerciseId: 'seed-ex-supine-twist', targetSets: 1, targetReps: 1, workSec: 90, restSec: 15, notes: 'Cool-down • 45s each side' },
      { id: 'seed-pi-hcf-cd3', exerciseId: 'seed-ex-legs-up-wall', targetSets: 1, targetReps: 1, workSec: 60, restSec: 0, notes: 'Cool-down' },
    ],
  },

  // Cardio (+1)
  {
    id: 'seed-prog-cardio-conditioning',
    title: '25-Min Boxing & Step-Back Cardio',
    description: 'Three high-energy shadowboxing and conditioning rounds with warm-up and cool-down.',
    category9: 'cardio',
    pillar4: 'cardio',
    engineType: 'guided_timer',
    durationMin: 25,
    difficulty: 'intermediate',
    equipment: 'None',
    items: [
      { id: 'seed-pi-cc-w1', exerciseId: 'seed-ex-marching-knees', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Warm-up' },
      { id: 'seed-pi-cc-w2', exerciseId: 'seed-ex-shadow-boxing', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Warm-up' },
      { id: 'seed-pi-cc-r1-1', exerciseId: 'seed-ex-jump-rope', targetSets: 1, targetReps: 1, workSec: 60, restSec: 20, notes: 'Round 1 of 3' },
      { id: 'seed-pi-cc-r1-2', exerciseId: 'seed-ex-boxing-combos', targetSets: 1, targetReps: 1, workSec: 75, restSec: 20, notes: 'Round 1 of 3' },
      { id: 'seed-pi-cc-r1-3', exerciseId: 'seed-ex-burpee-stepback', targetSets: 1, targetReps: 1, workSec: 50, restSec: 20, notes: 'Round 1 of 3' },
      { id: 'seed-pi-cc-r1-4', exerciseId: 'seed-ex-skater-steps', targetSets: 1, targetReps: 1, workSec: 60, restSec: 20, notes: 'Round 1 of 3' },
      { id: 'seed-pi-cc-r1-5', exerciseId: 'seed-ex-boxing-combos', targetSets: 1, targetReps: 1, workSec: 60, restSec: 20, notes: 'Round 1 of 3' },
      { id: 'seed-pi-cc-r2-1', exerciseId: 'seed-ex-jump-rope', targetSets: 1, targetReps: 1, workSec: 60, restSec: 20, notes: 'Round 2 of 3' },
      { id: 'seed-pi-cc-r2-2', exerciseId: 'seed-ex-boxing-combos', targetSets: 1, targetReps: 1, workSec: 75, restSec: 20, notes: 'Round 2 of 3' },
      { id: 'seed-pi-cc-r2-3', exerciseId: 'seed-ex-burpee-stepback', targetSets: 1, targetReps: 1, workSec: 50, restSec: 20, notes: 'Round 2 of 3' },
      { id: 'seed-pi-cc-r2-4', exerciseId: 'seed-ex-skater-steps', targetSets: 1, targetReps: 1, workSec: 60, restSec: 20, notes: 'Round 2 of 3' },
      { id: 'seed-pi-cc-r2-5', exerciseId: 'seed-ex-boxing-combos', targetSets: 1, targetReps: 1, workSec: 60, restSec: 20, notes: 'Round 2 of 3' },
      { id: 'seed-pi-cc-r3-1', exerciseId: 'seed-ex-jump-rope', targetSets: 1, targetReps: 1, workSec: 60, restSec: 20, notes: 'Round 3 of 3' },
      { id: 'seed-pi-cc-r3-2', exerciseId: 'seed-ex-boxing-combos', targetSets: 1, targetReps: 1, workSec: 75, restSec: 20, notes: 'Round 3 of 3' },
      { id: 'seed-pi-cc-r3-3', exerciseId: 'seed-ex-burpee-stepback', targetSets: 1, targetReps: 1, workSec: 50, restSec: 20, notes: 'Round 3 of 3' },
      { id: 'seed-pi-cc-r3-4', exerciseId: 'seed-ex-skater-steps', targetSets: 1, targetReps: 1, workSec: 60, restSec: 20, notes: 'Round 3 of 3' },
      { id: 'seed-pi-cc-r3-5', exerciseId: 'seed-ex-boxing-combos', targetSets: 1, targetReps: 1, workSec: 60, restSec: 20, notes: 'Round 3 of 3' },
      { id: 'seed-pi-cc-cd1', exerciseId: 'seed-ex-quad-stretch', targetSets: 1, targetReps: 1, workSec: 60, restSec: 15, notes: 'Cool-down • 30s each leg' },
      { id: 'seed-pi-cc-cd2', exerciseId: 'seed-ex-hamstring-stretch', targetSets: 1, targetReps: 1, workSec: 60, restSec: 0, notes: 'Cool-down • 30s each side' },
    ],
  },

  // Running (+1)
  {
    id: 'seed-prog-run-tempo',
    title: '45-Min Tempo Endurance Run',
    description: 'Progressive run tracked with stopwatch, lap splits, and effort.',
    category9: 'running',
    pillar4: 'cardio',
    engineType: 'session_log',
    durationMin: 45,
    difficulty: 'intermediate',
    equipment: 'None',
    items: [
      { id: 'seed-pi-rt-1', exerciseId: 'seed-ex-tempo-run', targetSets: 1, targetReps: 1, workSec: 2700, restSec: 0 },
    ],
  },

  // Yoga (+1)
  {
    id: 'seed-prog-yoga-bedtime',
    title: '10-Min Bedtime Wind-Down',
    description: 'Restorative floor poses to down-regulate breathing before sleep.',
    category9: 'yoga',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    durationMin: 10,
    difficulty: 'beginner',
    equipment: 'Mat',
    items: [
      { id: 'seed-pi-yb-1', exerciseId: 'seed-ex-childs-pose', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10 },
      { id: 'seed-pi-yb-2', exerciseId: 'seed-ex-pigeon-pose', targetSets: 1, targetReps: 1, workSec: 120, restSec: 10, notes: '60s left, 60s right' },
      { id: 'seed-pi-yb-3', exerciseId: 'seed-ex-supine-twist', targetSets: 1, targetReps: 1, workSec: 120, restSec: 10, notes: '60s left, 60s right' },
      { id: 'seed-pi-yb-4', exerciseId: 'seed-ex-figure-four', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: '45s left, 45s right' },
      { id: 'seed-pi-yb-5', exerciseId: 'seed-ex-legs-up-wall', targetSets: 1, targetReps: 1, workSec: 140, restSec: 0 },
    ],
  },

  // Stretching (+1)
  {
    id: 'seed-prog-stretch-full',
    title: '25-Min Full-Body Mobility Reset',
    description: 'Three head-to-toe decompression rounds for shoulders, hips, quads, and spine.',
    category9: 'stretching',
    pillar4: 'mobility',
    engineType: 'guided_timer',
    durationMin: 25,
    difficulty: 'all',
    equipment: 'Mat',
    items: [
      { id: 'seed-pi-sf-r1-1', exerciseId: 'seed-ex-neck-release', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 1 of 3 • 30s each side' },
      { id: 'seed-pi-sf-r1-2', exerciseId: 'seed-ex-shoulder-cross', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 1 of 3 • 30s each side' },
      { id: 'seed-pi-sf-r1-3', exerciseId: 'seed-ex-thoracic-open', targetSets: 1, targetReps: 1, workSec: 75, restSec: 10, notes: 'Round 1 of 3 • Left then right' },
      { id: 'seed-pi-sf-r1-4', exerciseId: 'seed-ex-quad-stretch', targetSets: 1, targetReps: 1, workSec: 75, restSec: 10, notes: 'Round 1 of 3 • Left then right' },
      { id: 'seed-pi-sf-r1-5', exerciseId: 'seed-ex-figure-four', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 1 of 3 • 45s each side' },
      { id: 'seed-pi-sf-r1-6', exerciseId: 'seed-ex-hamstring-stretch', targetSets: 1, targetReps: 1, workSec: 80, restSec: 10, notes: 'Round 1 of 3 • 40s each side' },
      { id: 'seed-pi-sf-r2-1', exerciseId: 'seed-ex-neck-release', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 2 of 3 • 30s each side' },
      { id: 'seed-pi-sf-r2-2', exerciseId: 'seed-ex-shoulder-cross', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 2 of 3 • 30s each side' },
      { id: 'seed-pi-sf-r2-3', exerciseId: 'seed-ex-thoracic-open', targetSets: 1, targetReps: 1, workSec: 75, restSec: 10, notes: 'Round 2 of 3 • Left then right' },
      { id: 'seed-pi-sf-r2-4', exerciseId: 'seed-ex-quad-stretch', targetSets: 1, targetReps: 1, workSec: 75, restSec: 10, notes: 'Round 2 of 3 • Left then right' },
      { id: 'seed-pi-sf-r2-5', exerciseId: 'seed-ex-figure-four', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 2 of 3 • 45s each side' },
      { id: 'seed-pi-sf-r2-6', exerciseId: 'seed-ex-hamstring-stretch', targetSets: 1, targetReps: 1, workSec: 80, restSec: 10, notes: 'Round 2 of 3 • 40s each side' },
      { id: 'seed-pi-sf-r3-1', exerciseId: 'seed-ex-neck-release', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 3 of 3 • 30s each side' },
      { id: 'seed-pi-sf-r3-2', exerciseId: 'seed-ex-shoulder-cross', targetSets: 1, targetReps: 1, workSec: 60, restSec: 10, notes: 'Round 3 of 3 • 30s each side' },
      { id: 'seed-pi-sf-r3-3', exerciseId: 'seed-ex-thoracic-open', targetSets: 1, targetReps: 1, workSec: 75, restSec: 10, notes: 'Round 3 of 3 • Left then right' },
      { id: 'seed-pi-sf-r3-4', exerciseId: 'seed-ex-quad-stretch', targetSets: 1, targetReps: 1, workSec: 75, restSec: 10, notes: 'Round 3 of 3 • Left then right' },
      { id: 'seed-pi-sf-r3-5', exerciseId: 'seed-ex-figure-four', targetSets: 1, targetReps: 1, workSec: 90, restSec: 10, notes: 'Round 3 of 3 • 45s each side' },
      { id: 'seed-pi-sf-r3-6', exerciseId: 'seed-ex-hamstring-stretch', targetSets: 1, targetReps: 1, workSec: 80, restSec: 0, notes: 'Round 3 of 3 • 40s each side' },
    ],
  },

  // Sports (+1)
  {
    id: 'seed-prog-sports-warmup',
    title: '10-Min Dynamic Sports Warm-Up',
    description: 'Two dynamic rounds priming hips, ankles, and lateral footwork before match play.',
    category9: 'sports',
    pillar4: 'sports',
    engineType: 'guided_timer',
    durationMin: 10,
    difficulty: 'beginner',
    equipment: 'None',
    items: [
      { id: 'seed-pi-sw-r1-1', exerciseId: 'seed-ex-leg-swings', targetSets: 1, targetReps: 1, workSec: 75, restSec: 10, notes: 'Round 1 of 2 • Each leg' },
      { id: 'seed-pi-sw-r1-2', exerciseId: 'seed-ex-worlds-greatest', targetSets: 1, targetReps: 1, workSec: 75, restSec: 10, notes: 'Round 1 of 2 • Left then right' },
      { id: 'seed-pi-sw-r1-3', exerciseId: 'seed-ex-lateral-shuffle', targetSets: 1, targetReps: 1, workSec: 50, restSec: 15, notes: 'Round 1 of 2' },
      { id: 'seed-pi-sw-r1-4', exerciseId: 'seed-ex-marching-knees', targetSets: 1, targetReps: 1, workSec: 50, restSec: 15, notes: 'Round 1 of 2' },
      { id: 'seed-pi-sw-r2-1', exerciseId: 'seed-ex-leg-swings', targetSets: 1, targetReps: 1, workSec: 75, restSec: 10, notes: 'Round 2 of 2 • Each leg' },
      { id: 'seed-pi-sw-r2-2', exerciseId: 'seed-ex-worlds-greatest', targetSets: 1, targetReps: 1, workSec: 75, restSec: 10, notes: 'Round 2 of 2 • Left then right' },
      { id: 'seed-pi-sw-r2-3', exerciseId: 'seed-ex-lateral-shuffle', targetSets: 1, targetReps: 1, workSec: 50, restSec: 15, notes: 'Round 2 of 2' },
      { id: 'seed-pi-sw-r2-4', exerciseId: 'seed-ex-marching-knees', targetSets: 1, targetReps: 1, workSec: 50, restSec: 0, notes: 'Round 2 of 2' },
    ],
  },
];

/**
 * Upserts seed exercises, programs, and program_items inside an existing transaction.
 * Never touches user-created custom exercises, custom templates, or workout history.
 */
export async function syncSeedCatalogInTxn(txn: {
  runAsync: (sql: string, params: (string | number | null)[]) => Promise<unknown>;
}): Promise<void> {
  const now = Date.now();

  for (const ex of SEED_EXERCISES) {
    await txn.runAsync(
      `INSERT INTO exercises (
        id, name, category_9, pillar_4, engine_type, equipment, form_cue, is_custom, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        category_9 = excluded.category_9,
        pillar_4 = excluded.pillar_4,
        engine_type = excluded.engine_type,
        equipment = excluded.equipment,
        form_cue = excluded.form_cue,
        updated_at = excluded.updated_at
      WHERE exercises.is_custom = 0`,
      [ex.id, ex.name, ex.category9, ex.pillar4, ex.engineType, ex.equipment, ex.formCue, now]
    );
  }

  for (const prog of SEED_PROGRAMS) {
    await txn.runAsync(
      `INSERT INTO programs (
        id, title, description, category_9, pillar_4, engine_type,
        duration_min, difficulty, equipment, is_custom, is_seed, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        description = excluded.description,
        category_9 = excluded.category_9,
        pillar_4 = excluded.pillar_4,
        engine_type = excluded.engine_type,
        duration_min = excluded.duration_min,
        difficulty = excluded.difficulty,
        equipment = excluded.equipment,
        updated_at = excluded.updated_at
      WHERE programs.is_seed = 1 AND programs.is_custom = 0`,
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

    // Replace seed program items cleanly without touching the parent program row
    // so workout_sessions.program_id foreign keys remain intact.
    await txn.runAsync(
      `DELETE FROM program_items
       WHERE program_id = ?
         AND program_id IN (SELECT id FROM programs WHERE is_seed = 1 AND is_custom = 0)`,
      [prog.id]
    );

    for (let idx = 0; idx < prog.items.length; idx += 1) {
      const item = prog.items[idx];
      await txn.runAsync(
        `INSERT OR REPLACE INTO program_items (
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
}

/**
 * Idempotently seeds starter exercises and 28 guided programs across all 9 categories.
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

  await db.withExclusiveTransactionAsync(async (txn) => {
    await syncSeedCatalogInTxn(txn);
  });
}
