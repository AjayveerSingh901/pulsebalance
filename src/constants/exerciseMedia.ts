import type { ImageSourcePropType } from 'react-native';

/**
 * Central offline exercise illustration registry (640x360, OLED #0F1115 + Electric Lime).
 * Add new Batches here as illustrations are approved — UI surfaces pick them up automatically.
 */
export const EXERCISE_ILLUSTRATIONS: Record<string, ImageSourcePropType> = {
  'seed-ex-pushup': require('../../assets/exercises/seed-ex-pushup.jpg'),
  'seed-ex-bw-squat': require('../../assets/exercises/seed-ex-bw-squat.jpg'),
  'seed-ex-downward-dog': require('../../assets/exercises/seed-ex-downward-dog.jpg'),
  'seed-ex-kb-swing': require('../../assets/exercises/seed-ex-kb-swing.jpg'),
  'seed-ex-jumping-jacks': require('../../assets/exercises/seed-ex-jumping-jacks.jpg'),
  'seed-ex-inchworm': require('../../assets/exercises/seed-ex-inchworm.jpg'),
  'seed-ex-plank-hold': require('../../assets/exercises/seed-ex-plank-hold.jpg'),
  'seed-ex-marching-knees': require('../../assets/exercises/seed-ex-marching-knees.jpg'),
  'seed-ex-skater-steps': require('../../assets/exercises/seed-ex-skater-steps.jpg'),
  'seed-ex-boxing-combos': require('../../assets/exercises/seed-ex-boxing-combos.jpg'),
  'seed-ex-easy-jog': require('../../assets/exercises/seed-ex-easy-jog.jpg'),
  'seed-ex-dead-bug': require('../../assets/exercises/seed-ex-dead-bug.jpg'),
  'seed-ex-bird-dog': require('../../assets/exercises/seed-ex-bird-dog.jpg'),
  'seed-ex-cat-cow': require('../../assets/exercises/seed-ex-cat-cow.jpg'),
  'seed-ex-hamstring-stretch': require('../../assets/exercises/seed-ex-hamstring-stretch.jpg'),
  'seed-ex-worlds-greatest': require('../../assets/exercises/seed-ex-worlds-greatest.jpg'),
  'seed-ex-childs-pose': require('../../assets/exercises/seed-ex-childs-pose.jpg'),
  'seed-ex-low-lunge': require('../../assets/exercises/seed-ex-low-lunge.jpg'),
  'seed-ex-supine-twist': require('../../assets/exercises/seed-ex-supine-twist.jpg'),
  'seed-ex-figure-four': require('../../assets/exercises/seed-ex-figure-four.jpg'),
  'seed-ex-neck-release': require('../../assets/exercises/seed-ex-neck-release.jpg'),
  'seed-ex-quad-stretch': require('../../assets/exercises/seed-ex-quad-stretch.jpg'),
  'seed-ex-thoracic-open': require('../../assets/exercises/seed-ex-thoracic-open.jpg'),
  'seed-ex-shoulder-cross': require('../../assets/exercises/seed-ex-shoulder-cross.jpg'),
  'seed-ex-wall-angels': require('../../assets/exercises/seed-ex-wall-angels.jpg'),
};

export function getExerciseIllustration(
  exerciseId: string | null | undefined
): ImageSourcePropType | null {
  if (!exerciseId) {
    return null;
  }
  return EXERCISE_ILLUSTRATIONS[exerciseId] ?? null;
}

export function hasExerciseIllustration(exerciseId: string | null | undefined): boolean {
  return getExerciseIllustration(exerciseId) !== null;
}
