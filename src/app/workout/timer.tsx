import { useRouter } from 'expo-router';
import {
  ChevronDown,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Wind,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { ConfirmModal } from '@/components/ui/confirm-modal';
import { SurfaceCard } from '@/components/ui/surface-card';
import {
  ExerciseDemoModal,
  ExerciseThumbnail,
  type ExerciseDemoInfo,
} from '@/components/workout/exercise-demo-modal';
import { hasExerciseIllustration } from '@/constants/exerciseMedia';
import {
  Fonts,
  FontSizes,
  Radii,
  Spacing,
  TouchTargets,
} from '@/constants/theme';
import { useSettings } from '@/context/settings-context';
import { usePillarColors, useTheme } from '@/hooks/use-theme';
import {
  cancelTimerAlert,
  getElapsedSec,
  getRemainingMs,
  getRemainingSec,
  getTimerProgress,
  playCountdownTick,
  playCueChime,
  scheduleTimerAlert,
  setKeepAwake,
  triggerHaptic,
} from '@/services/timerService';
import { formatClockSec } from '@/services/unitConverter';
import { useWorkoutStore } from '@/store/workoutStore';

const KEEP_AWAKE_TAG = 'pulsebalance-engine-b';
const RING_SIZE_LARGE = 216;
const RING_SIZE_COMPACT = 160;
const RING_STROKE = 13;

export default function GuidedTimerWorkoutScreen() {
  const theme = useTheme();
  const pillars = usePillarColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { settings } = useSettings();

  const draft = useWorkoutStore((s) => s.draft);
  const saving = useWorkoutStore((s) => s.saving);
  const pauseGuidedTimer = useWorkoutStore((s) => s.pauseGuidedTimer);
  const resumeGuidedTimer = useWorkoutStore((s) => s.resumeGuidedTimer);
  const advanceGuidedStep = useWorkoutStore((s) => s.advanceGuidedStep);
  const prevGuidedStep = useWorkoutStore((s) => s.prevGuidedStep);
  const flushDraftPersistence = useWorkoutStore((s) => s.flushDraftPersistence);
  const finishWorkout = useWorkoutStore((s) => s.finishWorkout);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [finishConfirmVisible, setFinishConfirmVisible] = useState(false);
  const [demoInfo, setDemoInfo] = useState<ExerciseDemoInfo | null>(null);
  const prevRemainingSecRef = useRef<number>(0);
  const lastTickKeyRef = useRef<string | null>(null);
  const completionPromptedRef = useRef(false);

  const isGuidedDraft = draft !== null && draft.engineType === 'guided_timer';
  const totalSteps = isGuidedDraft ? draft.exercises.length : 0;
  const safeIndex = isGuidedDraft
    ? Math.min(Math.max(0, draft.guidedCursor.exerciseIndex), Math.max(0, totalSteps - 1))
    : 0;
  const currentExercise = isGuidedDraft ? draft.exercises[safeIndex] ?? null : null;
  const nextExercise =
    isGuidedDraft && safeIndex + 1 < totalSteps ? draft.exercises[safeIndex + 1] : null;
  const phase = isGuidedDraft ? draft.guidedCursor.phase : 'work';
  const targetEndMs = isGuidedDraft ? draft.guidedCursor.targetEndMs : null;
  const pausedRemainingMs = isGuidedDraft ? draft.guidedCursor.pausedRemainingMs : null;
  const isRunning = targetEndMs !== null;

  const phaseTotalSec = useMemo(() => {
    if (!currentExercise) {
      return 30;
    }
    if (phase === 'rest') {
      return Math.max(1, currentExercise.restSec);
    }
    return currentExercise.workSec > 0 ? currentExercise.workSec : 30;
  }, [currentExercise, phase]);

  const remainingMs = isRunning
    ? getRemainingMs(targetEndMs, nowMs)
    : Math.max(
        0,
        pausedRemainingMs !== null ? pausedRemainingMs : phaseTotalSec * 1000
      );
  const remainingSec = isRunning
    ? getRemainingSec(targetEndMs, nowMs)
    : Math.ceil(remainingMs / 1000);

  const stepKey = `${safeIndex}:${phase}`;

  // Reset transition & countdown refs whenever the active movement or phase changes
  useEffect(() => {
    prevRemainingSecRef.current = 0;
    lastTickKeyRef.current = null;
  }, [stepKey]);

  // Keep screen awake while guided timer screen is open
  useEffect(() => {
    if (!isGuidedDraft || !settings.keepAwakeEnabled) {
      return;
    }
    setKeepAwake(KEEP_AWAKE_TAG, true);
    return () => {
      setKeepAwake(KEEP_AWAKE_TAG, false);
    };
  }, [isGuidedDraft, settings.keepAwakeEnabled]);

  const targetEndMsRef = useRef<number | null>(null);
  const silentExpiryTargetRef = useRef<number | null>(null);
  const wasBackgroundedBeforeExpiryRef = useRef<number | null>(null);

  // 250ms smooth foreground tick (active only while running) + AppState background flush / foreground resync
  useEffect(() => {
    const interval = isRunning
      ? setInterval(() => {
          setNowMs(Date.now());
        }, 250)
      : null;

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        const now = Date.now();
        if (targetEndMsRef.current !== null && now >= targetEndMsRef.current) {
          silentExpiryTargetRef.current = targetEndMsRef.current;
        }
        wasBackgroundedBeforeExpiryRef.current = null;
        setNowMs(now);
      } else {
        if (targetEndMsRef.current !== null) {
          wasBackgroundedBeforeExpiryRef.current = targetEndMsRef.current;
        }
        void flushDraftPersistence();
      }
    });

    return () => {
      if (interval !== null) {
        clearInterval(interval);
      }
      sub.remove();
      void flushDraftPersistence();
    };
  }, [flushDraftPersistence, isRunning]);

  const currentExerciseName = currentExercise?.name ?? '';
  const currentExerciseRestSec = currentExercise?.restSec ?? 0;
  const nextExerciseName = nextExercise?.name ?? null;

  useEffect(() => {
    targetEndMsRef.current = targetEndMs;
    if (targetEndMs === null) {
      silentExpiryTargetRef.current = null;
      wasBackgroundedBeforeExpiryRef.current = null;
    }
  }, [targetEndMs]);

  // Schedule/cancel OS backup alert for active guided countdown
  useEffect(() => {
    if (targetEndMs !== null && currentExerciseName) {
      const notifTitle =
        phase === 'rest'
          ? nextExerciseName
            ? `Up Next: ${nextExerciseName}`
            : 'Rest Complete'
          : nextExerciseName
            ? `${currentExerciseName} Complete`
            : 'Session Complete';
      const notifBody =
        phase === 'rest'
          ? 'Get ready — next movement starts now!'
          : currentExerciseRestSec > 0 && nextExerciseName
            ? `Take ${currentExerciseRestSec}s rest, then ${nextExerciseName}.`
            : nextExerciseName
              ? `Transition into ${nextExerciseName}.`
              : 'Great flow — tap to finish and save your session!';

      void scheduleTimerAlert('guided', targetEndMs, notifTitle, notifBody, {
        sound: settings.soundEnabled,
        haptics: settings.hapticsEnabled,
      });
      return;
    }
    void cancelTimerAlert('guided');
  }, [
    targetEndMs,
    phase,
    currentExerciseName,
    currentExerciseRestSec,
    nextExerciseName,
    settings.soundEnabled,
    settings.hapticsEnabled,
  ]);

  const executeSaveWorkout = useCallback(async () => {
    if (useWorkoutStore.getState().saving) {
      return;
    }
    try {
      void cancelTimerAlert('guided');
      await finishWorkout();
      router.replace('/workout/summary');
    } catch (err) {
      completionPromptedRef.current = false;
      Alert.alert(
        'Could Not Save Workout',
        err instanceof Error ? err.message : 'Please try finishing again.'
      );
    }
  }, [finishWorkout, router]);

  const promptFinishWorkout = useCallback(() => {
    if (!draft || saving) {
      return;
    }
    if (isRunning) {
      pauseGuidedTimer();
    }
    setFinishConfirmVisible(true);
  }, [draft, saving, isRunning, pauseGuidedTimer]);

  // 3-2-1 audio ticks + automatic phase transition on 00:00
  useEffect(() => {
    if (!isGuidedDraft || !isRunning || saving || finishConfirmVisible) {
      return;
    }

    if (AppState.currentState === 'active' && remainingSec >= 1 && remainingSec <= 3) {
      const tickId = `${stepKey}:${remainingSec}`;
      if (lastTickKeyRef.current !== tickId) {
        lastTickKeyRef.current = tickId;
        playCountdownTick(settings.soundEnabled);
      }
    }

    const prev = prevRemainingSecRef.current;
    prevRemainingSecRef.current = remainingSec;

    if (prev > 0 && remainingSec === 0) {
      const alreadyHandledInBg =
        targetEndMs !== null &&
        (silentExpiryTargetRef.current === targetEndMs ||
          wasBackgroundedBeforeExpiryRef.current === targetEndMs);
      if (alreadyHandledInBg) {
        silentExpiryTargetRef.current = null;
        wasBackgroundedBeforeExpiryRef.current = null;
      }
      const shouldAlert =
        !alreadyHandledInBg &&
        AppState.currentState === 'active' &&
        targetEndMs !== null &&
        Date.now() - targetEndMs < 5000;
      if (shouldAlert) {
        playCueChime(settings.soundEnabled);
        triggerHaptic('complete', settings.hapticsEnabled);
      }
      const finishedAll = advanceGuidedStep({ markDone: true });
      setNowMs(Date.now());
      if (finishedAll && !completionPromptedRef.current) {
        completionPromptedRef.current = true;
        void executeSaveWorkout();
      }
      return;
    }

    // If the phase already expired while backgrounded/closed, advance silently instead of pausing at 0
    if (prev === 0 && remainingSec === 0 && targetEndMs !== null && getRemainingMs(targetEndMs, Date.now()) === 0) {
      const finishedAll = advanceGuidedStep({ markDone: true });
      setNowMs(Date.now());
      if (finishedAll && !completionPromptedRef.current) {
        completionPromptedRef.current = true;
        void executeSaveWorkout();
      }
    }
  }, [
    isGuidedDraft,
    isRunning,
    saving,
    finishConfirmVisible,
    remainingSec,
    targetEndMs,
    stepKey,
    settings.soundEnabled,
    settings.hapticsEnabled,
    advanceGuidedStep,
    executeSaveWorkout,
  ]);

  const handleMinimize = useCallback(() => {
    void flushDraftPersistence().finally(() => {
      router.back();
    });
  }, [flushDraftPersistence, router]);

  const handleTogglePause = useCallback(() => {
    if (!isGuidedDraft || saving) {
      return;
    }
    triggerHaptic('tap', settings.hapticsEnabled);
    if (isRunning) {
      pauseGuidedTimer();
    } else {
      resumeGuidedTimer();
    }
    setNowMs(Date.now());
  }, [isGuidedDraft, saving, isRunning, settings.hapticsEnabled, pauseGuidedTimer, resumeGuidedTimer]);

  const handlePrev = useCallback(() => {
    if (!isGuidedDraft || saving) {
      return;
    }
    completionPromptedRef.current = false;
    triggerHaptic('tap', settings.hapticsEnabled);
    prevGuidedStep();
    setNowMs(Date.now());
  }, [isGuidedDraft, saving, settings.hapticsEnabled, prevGuidedStep]);

  const handleSkip = useCallback(() => {
    if (!isGuidedDraft || saving) {
      return;
    }
    triggerHaptic('tap', settings.hapticsEnabled);
    const finishedAll = advanceGuidedStep(
      phase === 'work' ? { markDone: false, skipRest: true } : { markDone: true }
    );
    setNowMs(Date.now());
    if (finishedAll && !completionPromptedRef.current) {
      completionPromptedRef.current = true;
      void executeSaveWorkout();
    }
  }, [isGuidedDraft, saving, phase, settings.hapticsEnabled, advanceGuidedStep, executeSaveWorkout]);

  if (!isGuidedDraft || !currentExercise) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.surface }]}>
        <View style={styles.emptyWrap}>
          <SurfaceCard>
            <Text style={[styles.emptyTitle, { color: theme.onSurface }]}>
              No Guided Session Active
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.onSurfaceVariant }]}>
              Start a Yoga, Stretching, Mobility, or Cardio interval routine from Activities.
            </Text>
            <View style={styles.emptyBtns}>
              <Pressable
                onPress={() => router.replace('/(tabs)/activities')}
                style={({ pressed }) => [
                  styles.emptyPrimaryBtn,
                  { backgroundColor: theme.primary, opacity: pressed ? 0.88 : 1 },
                ]}>
                <Text style={[styles.emptyPrimaryText, { color: theme.onPrimary }]}>
                  Browse Activities
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.replace('/(tabs)')}
                style={({ pressed }) => [
                  styles.emptySecondaryBtn,
                  {
                    borderColor: theme.outlineVariant,
                    backgroundColor: theme.surfaceContainerHigh,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}>
                <Text style={[styles.emptySecondaryText, { color: theme.onSurface }]}>
                  Go Home
                </Text>
              </Pressable>
            </View>
          </SurfaceCard>
        </View>
      </SafeAreaView>
    );
  }

  const pillar = pillars[draft.pillar4];
  const elapsedSec = getElapsedSec(draft.startedAtMs, 0, nowMs);
  const elapsedProgress = getTimerProgress(remainingMs, phaseTotalSec);
  const remainingRatio = Math.max(0, Math.min(1, 1 - elapsedProgress));
  const ringColor = phase === 'rest' ? theme.primary : pillar.color;
  const displayExercise = phase === 'rest' ? nextExercise : currentExercise;
  const showIllustration = Boolean(
    displayExercise &&
      hasExerciseIllustration(displayExercise.exerciseId, settings.athleteStyle)
  );
  const ringSize = showIllustration ? RING_SIZE_COMPACT : RING_SIZE_LARGE;
  const ringRadius = (ringSize - RING_STROKE) / 2;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = ringCircumference * (1 - remainingRatio);

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.surface }]}
      edges={['top']}>
      {/* Top Bar */}
      <View style={[styles.topBar, { borderBottomColor: theme.outlineVariant }]}>
        <Pressable
          onPress={handleMinimize}
          accessibilityLabel="Minimize Workout"
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: theme.surfaceContainer,
              borderColor: theme.outlineVariant,
              opacity: pressed ? 0.78 : 1,
            },
          ]}>
          <ChevronDown color={theme.onSurface} size={20} />
        </Pressable>

        <View style={styles.topCenter}>
          <Text
            style={[styles.workoutTitle, { color: theme.onSurface }]}
            numberOfLines={1}>
            {draft.title}
          </Text>
          <View style={styles.topMetaRow}>
            <Text style={[styles.clockMono, { color: theme.primary }]}>
              {formatClockSec(elapsedSec)}
            </Text>
            <Text style={[styles.topMetaSep, { color: theme.onSurfaceVariant }]}>
              • Step {safeIndex + 1} of {totalSteps}
            </Text>
          </View>
        </View>

        <Pressable
          disabled={saving}
          onPress={promptFinishWorkout}
          style={({ pressed }) => [
            styles.finishPill,
            {
              backgroundColor: theme.primaryContainer,
              borderColor: theme.primary,
              opacity: pressed || saving ? 0.78 : 1,
            },
          ]}>
          <Text style={[styles.finishPillText, { color: theme.onPrimaryContainer }]}>
            {saving ? 'Saving...' : 'Finish'}
          </Text>
        </Pressable>
      </View>

      {/* Segmented Step Progress Bar */}
      <View style={styles.progressBarRow}>
        {draft.exercises.map((ex, idx) => {
          const isDone = idx < safeIndex;
          const isActive = idx === safeIndex;
          return (
            <View
              key={ex.id}
              style={[
                styles.progressSegment,
                {
                  backgroundColor: isDone
                    ? pillar.color
                    : isActive
                      ? ringColor
                      : theme.surfaceContainerHigh,
                  opacity: isDone ? 0.85 : isActive ? 1 : 0.6,
                },
              ]}
            />
          );
        })}
      </View>

      {/* Center Stage: Phase Pill, Circular Countdown Ring & Cue */}
      <View style={styles.centerStage}>
        <View
          style={[
            styles.phasePill,
            {
              backgroundColor:
                phase === 'rest' ? theme.primaryContainer : pillar.container,
            },
          ]}>
          <Wind
            color={phase === 'rest' ? theme.primary : pillar.onContainer}
            size={14}
          />
          <Text
            style={[
              styles.phasePillText,
              { color: phase === 'rest' ? theme.primary : pillar.onContainer },
            ]}>
            {phase === 'rest' ? 'REST & TRANSITION' : 'ACTIVE HOLD / WORK'}
          </Text>
        </View>

        {showIllustration && displayExercise ? (
          <ExerciseThumbnail
            exerciseId={displayExercise.exerciseId}
            width={184}
            showExpandHint
            onPress={() =>
              setDemoInfo({
                exerciseId: displayExercise.exerciseId,
                name: displayExercise.name,
                equipment: displayExercise.equipment,
                formCue: displayExercise.formCue,
                note: displayExercise.note || undefined,
              })
            }
          />
        ) : null}

        <View style={[styles.ringWrap, { width: ringSize, height: ringSize }]}>
          <Svg width={ringSize} height={ringSize}>
            <Circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={ringRadius}
              stroke={theme.surfaceContainerHigh}
              strokeWidth={RING_STROKE}
              fill="none"
            />
            <Circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={ringRadius}
              stroke={ringColor}
              strokeWidth={RING_STROKE}
              strokeLinecap="round"
              strokeDasharray={`${ringCircumference} ${ringCircumference}`}
              strokeDashoffset={strokeDashoffset}
              rotation={-90}
              origin={`${ringSize / 2}, ${ringSize / 2}`}
              fill="none"
            />
          </Svg>

          <View style={styles.ringCenterText}>
            <Text
              style={[
                styles.timerDigits,
                { color: theme.onSurface },
                showIllustration ? { fontSize: 40, lineHeight: 46 } : null,
              ]}>
              {formatClockSec(remainingSec)}
            </Text>
            <Text
              style={[
                styles.timerSub,
                { color: isRunning ? theme.onSurfaceVariant : theme.primary },
              ]}>
              {isRunning ? `of ${formatClockSec(phaseTotalSec)}` : 'PAUSED'}
            </Text>
          </View>
        </View>

        <Text
          style={[styles.movementTitle, { color: theme.onSurface }]}
          numberOfLines={2}>
          {phase === 'rest'
            ? nextExercise
              ? `Next: ${nextExercise.name}`
              : 'Catch Your Breath'
            : currentExercise.name}
        </Text>
        {(phase === 'rest' ? nextExercise?.note : currentExercise.note) ? (
          <Text
            style={[
              styles.movementCue,
              { color: theme.primary, fontFamily: Fonts.bodyMedium },
            ]}
            numberOfLines={1}>
            {phase === 'rest' ? nextExercise?.note : currentExercise.note}
          </Text>
        ) : null}
        <Text
          style={[styles.movementCue, { color: theme.onSurfaceVariant }]}
          numberOfLines={3}>
          {phase === 'rest'
            ? nextExercise?.formCue || 'Shake out limbs and prepare for the next step.'
            : currentExercise.formCue || 'Move steadily with controlled breathing.'}
        </Text>
      </View>

      {/* Bottom Ergonomic Dock (Up Next + Previous / Pause / Skip) */}
      <View
        style={[
          styles.bottomDock,
          {
            backgroundColor: theme.surfaceContainer,
            borderTopColor: theme.outlineVariant,
            paddingBottom: Math.max(insets.bottom + 6, Spacing.three + 6),
          },
        ]}>
        <View
          style={[
            styles.upNextCard,
            {
              backgroundColor: theme.surfaceContainerHigh,
              borderColor: theme.outlineVariant,
            },
          ]}>
          <Text style={[styles.upNextLabel, { color: theme.onSurfaceVariant }]}>
            {nextExercise ? 'UP NEXT' : 'FINAL STEP'}
          </Text>
          <View style={styles.upNextRow}>
            <Text
              style={[styles.upNextTitle, { color: theme.onSurface }]}
              numberOfLines={1}>
              {nextExercise
                ? nextExercise.name
                : 'Finish & save after this countdown'}
            </Text>
            {nextExercise ? (
              <Text style={[styles.upNextDur, { color: pillar.onContainer }]}>
                {formatClockSec(nextExercise.workSec > 0 ? nextExercise.workSec : 30)}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.transportRow}>
          <Pressable
            disabled={saving}
            onPress={handlePrev}
            accessibilityLabel="Previous Step"
            style={({ pressed }) => [
              styles.secondaryTransportBtn,
              {
                backgroundColor: theme.surfaceContainerHigh,
                borderColor: theme.outlineVariant,
                opacity: pressed || saving ? 0.72 : 1,
              },
            ]}>
            <SkipBack color={theme.onSurface} size={24} />
          </Pressable>

          <Pressable
            disabled={saving}
            onPress={handleTogglePause}
            accessibilityLabel={isRunning ? 'Pause Timer' : 'Resume Timer'}
            style={({ pressed }) => [
              styles.primaryTransportBtn,
              {
                backgroundColor: theme.primary,
                opacity: pressed || saving ? 0.85 : 1,
              },
            ]}>
            {isRunning ? (
              <Pause color={theme.onPrimary} size={32} fill={theme.onPrimary} />
            ) : (
              <Play color={theme.onPrimary} size={32} fill={theme.onPrimary} />
            )}
          </Pressable>

          <Pressable
            disabled={saving}
            onPress={handleSkip}
            accessibilityLabel="Skip Step"
            style={({ pressed }) => [
              styles.secondaryTransportBtn,
              {
                backgroundColor: theme.surfaceContainerHigh,
                borderColor: theme.outlineVariant,
                opacity: pressed || saving ? 0.72 : 1,
              },
            ]}>
            <SkipForward color={theme.onSurface} size={24} />
          </Pressable>
        </View>

        <View style={styles.transportLabelsRow}>
          <Text style={[styles.transportLabel, { color: theme.onSurfaceVariant }]}>
            Previous
          </Text>
          <Text style={[styles.transportLabelCenter, { color: theme.onSurface }]}>
            {isRunning ? 'Pause' : 'Resume'}
          </Text>
          <Text style={[styles.transportLabel, { color: theme.onSurfaceVariant }]}>
            {nextExercise ? 'Skip' : 'Finish'}
          </Text>
        </View>
      </View>

      <ConfirmModal
        visible={finishConfirmVisible}
        title="Finish Guided Session?"
        message={`Save "${draft.title}" to your workout history?`}
        confirmLabel="Finish & Save"
        cancelLabel="Keep Going"
        onConfirm={() => {
          setFinishConfirmVisible(false);
          void executeSaveWorkout();
        }}
        onCancel={() => {
          setFinishConfirmVisible(false);
          completionPromptedRef.current = false;
        }}
      />

      <ExerciseDemoModal demo={demoInfo} onClose={() => setDemoInfo(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
  },
  iconBtn: {
    width: TouchTargets.minTap,
    height: TouchTargets.minTap,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCenter: {
    flex: 1,
    gap: 2,
    paddingHorizontal: 8,
  },
  workoutTitle: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.titleMd,
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clockMono: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.labelMd,
  },
  topMetaSep: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.labelMd,
  },
  finishPill: {
    minHeight: 40,
    paddingHorizontal: Spacing.three,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishPillText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelMd,
  },
  progressBarRow: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: Radii.full,
  },
  centerStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.two + 4,
  },
  phasePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radii.full,
  },
  phasePillText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  ringWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenterText: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  timerDigits: {
    fontFamily: Fonts.monoBold,
    fontSize: 52,
    lineHeight: 58,
  },
  timerSub: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
    letterSpacing: 0.6,
  },
  movementTitle: {
    fontFamily: Fonts.display,
    fontSize: 26,
    textAlign: 'center',
    lineHeight: 32,
  },
  movementCue: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 320,
  },
  bottomDock: {
    borderTopWidth: 1,
    borderTopLeftRadius: Radii.lg,
    borderTopRightRadius: Radii.lg,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    gap: Spacing.three,
  },
  upNextCard: {
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    gap: 4,
  },
  upNextLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  upNextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  upNextTitle: {
    flex: 1,
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.bodyMd,
  },
  upNextDur: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.bodyMd,
  },
  transportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingTop: 2,
  },
  secondaryTransportBtn: {
    width: 60,
    height: 60,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryTransportBtn: {
    width: 78,
    height: 78,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transportLabelsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    marginTop: -Spacing.one,
  },
  transportLabel: {
    width: 68,
    textAlign: 'center',
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  transportLabelCenter: {
    width: 78,
    textAlign: 'center',
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelMd,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.four,
  },
  emptyTitle: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.headlineMd,
    marginBottom: Spacing.one,
  },
  emptyDesc: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    lineHeight: 22,
    marginBottom: Spacing.three,
  },
  emptyBtns: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  emptyPrimaryBtn: {
    flex: 1,
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyPrimaryText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.bodyMd,
  },
  emptySecondaryBtn: {
    minHeight: TouchTargets.minTap,
    paddingHorizontal: Spacing.three,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySecondaryText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.bodyMd,
  },
});
