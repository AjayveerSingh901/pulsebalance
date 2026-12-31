import { useRouter } from 'expo-router';
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  Minus,
  Plus,
  SkipForward,
  Timer,
  Trash2,
  Trophy,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmModal } from '@/components/ui/confirm-modal';
import { SurfaceCard } from '@/components/ui/surface-card';
import {
  ExerciseDemoModal,
  ExerciseThumbnail,
  type ExerciseDemoInfo,
} from '@/components/workout/exercise-demo-modal';
import { ExercisePickerModal } from '@/components/workout/exercise-picker-modal';
import {
  Fonts,
  FontSizes,
  Radii,
  Spacing,
  TouchTargets,
} from '@/constants/theme';
import { useSettings } from '@/context/settings-context';
import { useTheme } from '@/hooks/use-theme';
import {
  cancelTimerAlert,
  getElapsedSec,
  getRemainingSec,
  playCueChime,
  scheduleTimerAlert,
  setKeepAwake,
  triggerHaptic,
} from '@/services/timerService';
import {
  formatClockSec,
  toCanonicalKg,
  toDisplayWeight,
} from '@/services/unitConverter';
import { WEIGHT_PR_EPS_KG } from '@/db/sessionRepo';
import { useWorkoutStore, type WorkoutSetEntry } from '@/store/workoutStore';
import { type Exercise } from '@/types/workout';

const KEEP_AWAKE_TAG = 'pulsebalance-engine-a';

/**
 * Fast mid-workout cue comparing a checked set against that row's previous session hint.
 * Final all-time PR flags are computed authoritatively in saveCompletedSession().
 */
function isLiveSetPr(s: WorkoutSetEntry): boolean {
  if (!s.isCompleted || s.isWarmup) {
    return false;
  }
  const hasPrev = (s.prevWeightKg ?? 0) > 0 || (s.prevReps ?? 0) > 0;
  if (!hasPrev) {
    return false;
  }
  const curW = s.weightKg ?? 0;
  const curR = s.reps ?? 0;
  const curDur = s.durationSec ?? 0;
  const prevW = s.prevWeightKg ?? 0;
  const prevR = s.prevReps ?? 0;
  if (curW > 0 && (curR > 0 || curDur > 0) && curW > prevW + WEIGHT_PR_EPS_KG) {
    return true;
  }
  if (prevW > 0 && Math.abs(curW - prevW) <= WEIGHT_PR_EPS_KG && curR > prevR) {
    return true;
  }
  return prevW === 0 && curW === 0 && prevR > 0 && curR > prevR;
}

interface SetNumericInputProps {
  value: number | null;
  placeholder: string;
  decimal: boolean;
  onChangeValue: (next: number | null) => void;
  accessibilityLabel: string;
}

function sanitizeNumericText(raw: string, decimal: boolean): string {
  if (!decimal) {
    return raw.replace(/[^0-9]/g, '');
  }
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const dotIdx = cleaned.indexOf('.');
  if (dotIdx === -1) {
    return cleaned;
  }
  const before = cleaned.slice(0, dotIdx + 1);
  const after = cleaned.slice(dotIdx + 1).replace(/\./g, '').slice(0, 2);
  return `${before}${after}`;
}

function SetNumericInput({
  value,
  placeholder,
  decimal,
  onChangeValue,
  accessibilityLabel,
}: SetNumericInputProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [textDraft, setTextDraft] = useState('');

  const displayText = focused
    ? textDraft
    : value !== null
      ? String(value)
      : '';

  return (
    <TextInput
      value={displayText}
      placeholder={placeholder}
      placeholderTextColor={theme.onSurfaceVariant}
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      accessibilityLabel={accessibilityLabel}
      onFocus={() => {
        setFocused(true);
        setTextDraft(value !== null ? String(value) : '');
      }}
      onChangeText={(raw) => {
        const cleaned = sanitizeNumericText(raw, decimal);
        setTextDraft(cleaned);
        if (!cleaned || cleaned === '.') {
          onChangeValue(null);
          return;
        }
        const parsed = Number(cleaned);
        if (Number.isFinite(parsed) && parsed >= 0) {
          onChangeValue(parsed);
        }
      }}
      onBlur={() => {
        setFocused(false);
      }}
      selectTextOnFocus
      style={[
        styles.numInput,
        {
          backgroundColor: theme.surfaceContainerHigh,
          borderColor: focused ? theme.primary : theme.outlineVariant,
          color: theme.onSurface,
        },
      ]}
    />
  );
}

export default function StrengthWorkoutScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { settings } = useSettings();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [finishPrompt, setFinishPrompt] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
  } | null>(null);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () =>
      setKeyboardVisible(true)
    );
    const hideSub = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardVisible(false)
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const draft = useWorkoutStore((s) => s.draft);
  const saving = useWorkoutStore((s) => s.saving);
  const toggleSetComplete = useWorkoutStore((s) => s.toggleSetComplete);
  const toggleSetWarmup = useWorkoutStore((s) => s.toggleSetWarmup);
  const updateExerciseNote = useWorkoutStore((s) => s.updateExerciseNote);
  const updateSetInput = useWorkoutStore((s) => s.updateSetInput);
  const addSet = useWorkoutStore((s) => s.addSet);
  const removeSet = useWorkoutStore((s) => s.removeSet);
  const addExercise = useWorkoutStore((s) => s.addExercise);
  const swapExercise = useWorkoutStore((s) => s.swapExercise);
  const startRestTimer = useWorkoutStore((s) => s.startRestTimer);
  const adjustRestTimer = useWorkoutStore((s) => s.adjustRestTimer);
  const skipRestTimer = useWorkoutStore((s) => s.skipRestTimer);
  const flushDraftPersistence = useWorkoutStore((s) => s.flushDraftPersistence);
  const finishWorkout = useWorkoutStore((s) => s.finishWorkout);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});
  const [demoInfo, setDemoInfo] = useState<ExerciseDemoInfo | null>(null);
  const [pickerState, setPickerState] = useState<
    { visible: true; mode: 'add' } | { visible: true; mode: 'swap'; exerciseIndex: number } | { visible: false }
  >({ visible: false });

  const prevRestSecRef = useRef(0);
  const restTargetEndMsRef = useRef<number | null>(null);
  const silentExpiryTargetRef = useRef<number | null>(null);
  const wasBackgroundedBeforeExpiryRef = useRef<number | null>(null);

  const hasDraft = draft !== null;

  // Keep screen awake while active workout is open (if enabled in Settings)
  useEffect(() => {
    if (!hasDraft || !settings.keepAwakeEnabled) {
      return;
    }
    setKeepAwake(KEEP_AWAKE_TAG, true);
    return () => {
      setKeepAwake(KEEP_AWAKE_TAG, false);
    };
  }, [hasDraft, settings.keepAwakeEnabled]);

  const restTargetEndMs = draft?.restTimer.targetEndMs ?? null;
  useEffect(() => {
    restTargetEndMsRef.current = restTargetEndMs;
    if (restTargetEndMs === null) {
      silentExpiryTargetRef.current = null;
      wasBackgroundedBeforeExpiryRef.current = null;
    }
  }, [restTargetEndMs]);

  // Schedule/cancel OS backup notification for active rest countdown
  useEffect(() => {
    if (restTargetEndMs !== null) {
      void scheduleTimerAlert(
        'rest',
        restTargetEndMs,
        'Rest Complete',
        'Time for your next set!',
        { sound: settings.soundEnabled, haptics: settings.hapticsEnabled }
      );
      return;
    }
    void cancelTimerAlert('rest');
  }, [restTargetEndMs, settings.soundEnabled, settings.hapticsEnabled]);

  // Background flush + foreground timestamp resync + 1s UI tick
  useEffect(() => {
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        const now = Date.now();
        if (restTargetEndMsRef.current !== null && now >= restTargetEndMsRef.current) {
          silentExpiryTargetRef.current = restTargetEndMsRef.current;
        }
        wasBackgroundedBeforeExpiryRef.current = null;
        setNowMs(now);
      } else {
        if (restTargetEndMsRef.current !== null) {
          wasBackgroundedBeforeExpiryRef.current = restTargetEndMsRef.current;
        }
        void flushDraftPersistence();
      }
    });

    return () => {
      clearInterval(interval);
      sub.remove();
      void flushDraftPersistence();
    };
  }, [flushDraftPersistence]);

  const remainingRestSec = useMemo(
    () => getRemainingSec(restTargetEndMs, nowMs),
    [restTargetEndMs, nowMs]
  );

  // Chime + haptic alert when an active rest timer hits 00:00 (not when skipped/cleared or already alerted while locked)
  useEffect(() => {
    const prev = prevRestSecRef.current;
    prevRestSecRef.current = remainingRestSec;
    if (remainingRestSec === 0 && restTargetEndMs !== null) {
      const alreadyHandledInBg =
        silentExpiryTargetRef.current === restTargetEndMs ||
        wasBackgroundedBeforeExpiryRef.current === restTargetEndMs;
      if (alreadyHandledInBg) {
        silentExpiryTargetRef.current = null;
        wasBackgroundedBeforeExpiryRef.current = null;
      }
      if (prev > 0) {
        const shouldAlert =
          !alreadyHandledInBg &&
          AppState.currentState === 'active' &&
          Date.now() - restTargetEndMs < 5000;
        if (shouldAlert) {
          playCueChime(settings.soundEnabled);
          triggerHaptic('complete', settings.hapticsEnabled);
        }
      }
      skipRestTimer();
    }
  }, [
    remainingRestSec,
    restTargetEndMs,
    settings.soundEnabled,
    settings.hapticsEnabled,
    skipRestTimer,
  ]);

  const { completedSets, totalSets, nextIncomplete } = useMemo(() => {
    if (!draft) {
      return {
        completedSets: 0,
        totalSets: 0,
        nextIncomplete: null as {
          exerciseIndex: number;
          setIndex: number;
          displaySetNumber: number;
          isWarmup: boolean;
          exerciseName: string;
        } | null,
      };
    }

    let completed = 0;
    let total = 0;
    let firstOpen: {
      exerciseIndex: number;
      setIndex: number;
      displaySetNumber: number;
      isWarmup: boolean;
      exerciseName: string;
    } | null = null;

    draft.exercises.forEach((ex, exIdx) => {
      let workingCounter = 0;
      ex.sets.forEach((s, setIdx) => {
        total += 1;
        const isWarmup = Boolean(s.isWarmup);
        if (!isWarmup) {
          workingCounter += 1;
        }
        if (s.isCompleted) {
          completed += 1;
        } else if (!firstOpen) {
          firstOpen = {
            exerciseIndex: exIdx,
            setIndex: setIdx,
            displaySetNumber: isWarmup ? 0 : workingCounter,
            isWarmup,
            exerciseName: ex.name,
          };
        }
      });
    });

    return {
      completedSets: completed,
      totalSets: total,
      nextIncomplete: firstOpen,
    };
  }, [draft]);

  const triggerSetHaptic = useCallback(() => {
    triggerHaptic('tap', settings.hapticsEnabled);
  }, [settings.hapticsEnabled]);

  const handleMinimize = useCallback(() => {
    void flushDraftPersistence().finally(() => {
      router.back();
    });
  }, [flushDraftPersistence, router]);

  const executeSaveWorkout = useCallback(async () => {
    if (useWorkoutStore.getState().saving) {
      return;
    }
    try {
      await finishWorkout();
      router.replace('/workout/summary');
    } catch (err) {
      Alert.alert(
        'Could Not Save Workout',
        err instanceof Error ? err.message : 'Please try finishing again.'
      );
    }
  }, [finishWorkout, router]);

  const handleFinishPress = useCallback(() => {
    if (!draft || saving) {
      return;
    }
    if (completedSets === 0) {
      setFinishPrompt({
        title: 'No Sets Completed Yet',
        message: 'Check off at least one set first, or finish to log the session anyway.',
        confirmLabel: 'Finish Anyway',
      });
      return;
    }
    if (completedSets < totalSets) {
      setFinishPrompt({
        title: 'Finish Workout Early?',
        message: `${completedSets} of ${totalSets} sets are marked complete. Save completed sets now?`,
        confirmLabel: 'Finish & Save',
      });
      return;
    }
    void executeSaveWorkout();
  }, [draft, saving, completedSets, totalSets, executeSaveWorkout]);

  const handlePrimaryCta = useCallback(() => {
    if (!draft || saving) {
      return;
    }
    if (totalSets === 0) {
      setPickerState({ visible: true, mode: 'add' });
      return;
    }
    if (nextIncomplete) {
      triggerSetHaptic();
      toggleSetComplete(nextIncomplete.exerciseIndex, nextIncomplete.setIndex);
      setNowMs(Date.now());
      return;
    }
    handleFinishPress();
  }, [draft, saving, totalSets, nextIncomplete, triggerSetHaptic, toggleSetComplete, handleFinishPress]);

  const handleSelectExercise = useCallback(
    (exercise: Exercise) => {
      if (!pickerState.visible) {
        return;
      }
      if (pickerState.mode === 'swap') {
        void swapExercise(pickerState.exerciseIndex, exercise);
      } else {
        addExercise(exercise);
      }
    },
    [pickerState, swapExercise, addExercise]
  );

  if (!draft) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.surface }]}>
        <View style={styles.emptyWrap}>
          <SurfaceCard>
            <Text style={[styles.emptyTitle, { color: theme.onSurface }]}>
              No Active Workout
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.onSurfaceVariant }]}>
              Start a Strength or Gym program from Activities, or resume a saved draft from Home.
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

  const elapsedSec = getElapsedSec(draft.startedAtMs, 0, nowMs);
  const weightUnit = settings.weightUnit;

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.surface }]}
      edges={['top']}>
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          { borderBottomColor: theme.outlineVariant },
        ]}>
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
              • {completedSets}/{totalSets} sets
            </Text>
          </View>
        </View>

        <Pressable
          disabled={saving}
          onPress={handleFinishPress}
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

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {draft.exercises.map((ex, exIdx) => (
            <SurfaceCard key={ex.id} style={styles.exerciseCard}>
              <View style={styles.exerciseHeader}>
                <ExerciseThumbnail
                  exerciseId={ex.exerciseId}
                  width={80}
                  showExpandHint
                  onPress={() =>
                    setDemoInfo({
                      exerciseId: ex.exerciseId,
                      name: ex.name,
                      equipment: ex.equipment,
                      formCue: ex.formCue,
                      note: ex.note || undefined,
                    })
                  }
                />
                <View style={styles.exerciseTitleWrap}>
                  <Text style={[styles.exerciseName, { color: theme.onSurface }]}>
                    {ex.name}
                  </Text>
                  <Text style={[styles.exerciseEquip, { color: theme.onSurfaceVariant }]}>
                    {ex.equipment} • {ex.restSec}s rest
                  </Text>
                </View>

                <Pressable
                  onPress={() =>
                    setPickerState({
                      visible: true,
                      mode: 'swap',
                      exerciseIndex: exIdx,
                    })
                  }
                  style={({ pressed }) => [
                    styles.swapBtn,
                    {
                      backgroundColor: theme.surfaceContainerHigh,
                      borderColor: theme.outlineVariant,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}>
                  <ArrowLeftRight color={theme.onSurface} size={14} />
                  <Text style={[styles.swapText, { color: theme.onSurface }]}>Swap</Text>
                </Pressable>
              </View>

              {ex.formCue ? (
                <Text style={[styles.formCue, { color: theme.onSurfaceVariant }]}>
                  {ex.formCue}
                </Text>
              ) : null}

              {expandedNotes[ex.id] ? (
                <TextInput
                  value={ex.note ?? ''}
                  onChangeText={(txt) => updateExerciseNote(exIdx, txt)}
                  placeholder="Optional exercise note (e.g. seat height, grip)..."
                  placeholderTextColor={theme.onSurfaceVariant}
                  style={[
                    styles.exNoteInput,
                    {
                      backgroundColor: theme.surfaceContainerHigh,
                      borderColor: theme.outlineVariant,
                      color: theme.onSurface,
                    },
                  ]}
                />
              ) : null}

              {/* Table Header */}
              <View style={styles.tableHeader}>
                <Text style={[styles.colSet, styles.colLabel, { color: theme.onSurfaceVariant }]}>
                  SET
                </Text>
                <Text style={[styles.colPrevHeader, styles.colLabel, { color: theme.onSurfaceVariant }]}>
                  PREV
                </Text>
                <Text style={[styles.colNum, styles.colLabel, { color: theme.onSurfaceVariant }]}>
                  {weightUnit.toUpperCase()}
                </Text>
                <Text style={[styles.colNum, styles.colLabel, { color: theme.onSurfaceVariant }]}>
                  REPS
                </Text>
                <Text style={[styles.colDone, styles.colLabel, { color: theme.onSurfaceVariant }]}>
                  ✓
                </Text>
              </View>

              {/* Set Rows */}
              <View style={styles.setList}>
                {(() => {
                  let workingCounter = 0;
                  return ex.sets.map((s, sIdx) => {
                  const displaySetLabel = s.isWarmup ? 'W' : String(++workingCounter);
                  const displayWeight =
                    s.weightKg !== null ? toDisplayWeight(s.weightKg, weightUnit) : null;
                  const prevLabel =
                    s.prevWeightKg !== null && s.prevReps !== null
                      ? `${toDisplayWeight(s.prevWeightKg, weightUnit)}×${s.prevReps}`
                      : s.prevReps !== null
                        ? `${s.prevReps}r`
                        : '—';

                  const isActiveTarget =
                    nextIncomplete?.exerciseIndex === exIdx &&
                    nextIncomplete?.setIndex === sIdx;

                  return (
                    <View
                      key={s.id}
                      style={[
                        styles.setRow,
                        s.isCompleted && {
                          backgroundColor: theme.primaryContainer,
                          borderColor: theme.primary,
                        },
                        !s.isCompleted &&
                          isActiveTarget && {
                            backgroundColor: theme.surfaceContainerHigh,
                            borderColor: theme.outline,
                          },
                        !s.isCompleted &&
                          !isActiveTarget && {
                            borderColor: 'transparent',
                          },
                      ]}>
                      <Pressable
                        onPress={() => {
                          triggerSetHaptic();
                          toggleSetWarmup(exIdx, sIdx);
                        }}
                        accessibilityLabel={
                          s.isWarmup
                            ? `Set marked as warm-up. Tap to switch to working set.`
                            : `Set ${displaySetLabel}. Tap to mark as warm-up set.`
                        }
                        style={[
                          styles.colSet,
                          styles.setBadgeBtn,
                          s.isWarmup && {
                            backgroundColor: 'rgba(251, 191, 36, 0.18)',
                            borderColor: '#D97706',
                            borderWidth: 1,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.setNumberText,
                            {
                              color: s.isWarmup
                                ? settings.theme === 'light'
                                  ? '#B45309'
                                  : '#F59E0B'
                                : theme.onSurface,
                            },
                          ]}>
                          {displaySetLabel}
                        </Text>
                      </Pressable>

                      <View style={styles.colPrev}>
                        <Text
                          style={[styles.prevText, { color: theme.onSurfaceVariant }]}
                          numberOfLines={1}>
                          {prevLabel}
                        </Text>
                        {isLiveSetPr(s) ? (
                          <View style={[styles.prChip, { backgroundColor: theme.primary }]}>
                            <Trophy color={theme.onPrimary} size={10} />
                            <Text style={[styles.prChipText, { color: theme.onPrimary }]}>
                              UP
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <View style={styles.colNum}>
                        <SetNumericInput
                          value={displayWeight}
                          placeholder="0"
                          decimal
                          accessibilityLabel={`${ex.name} Set ${s.setNumber} weight`}
                          onChangeValue={(nextDisplay) => {
                            const nextKg =
                              nextDisplay !== null
                                ? toCanonicalKg(nextDisplay, weightUnit)
                                : null;
                            updateSetInput(exIdx, sIdx, { weightKg: nextKg });
                          }}
                        />
                      </View>

                      <View style={styles.colNum}>
                        <SetNumericInput
                          value={s.reps}
                          placeholder="0"
                          decimal={false}
                          accessibilityLabel={`${ex.name} Set ${s.setNumber} reps`}
                          onChangeValue={(nextReps) => {
                            updateSetInput(exIdx, sIdx, { reps: nextReps });
                          }}
                        />
                      </View>

                      <View style={styles.colDone}>
                        <Pressable
                          onPress={() => {
                            triggerSetHaptic();
                            toggleSetComplete(exIdx, sIdx);
                            setNowMs(Date.now());
                          }}
                          accessibilityLabel={`Mark ${ex.name} Set ${s.setNumber} complete`}
                          style={[
                            styles.checkBtn,
                            {
                              backgroundColor: s.isCompleted
                                ? theme.primary
                                : theme.surfaceContainerHigh,
                              borderColor: s.isCompleted
                                ? theme.primary
                                : theme.outlineVariant,
                            },
                          ]}>
                          <Check
                            color={s.isCompleted ? theme.onPrimary : theme.onSurfaceVariant}
                            size={16}
                            strokeWidth={2.5}
                          />
                        </Pressable>
                      </View>
                    </View>
                  );
                });
                })()}
              </View>

              {/* Card Set Actions */}
              <View style={styles.cardActions}>
                <Pressable
                  disabled={saving}
                  onPress={() => addSet(exIdx)}
                  style={({ pressed }) => [
                    styles.cardActionBtn,
                    {
                      backgroundColor: theme.surfaceContainerHigh,
                      borderColor: theme.outlineVariant,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}>
                  <Plus color={theme.primary} size={15} />
                  <Text style={[styles.cardActionText, { color: theme.onSurface }]}>
                    Add Set
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() =>
                    setExpandedNotes((prev) => ({
                      ...prev,
                      [ex.id]: !prev[ex.id],
                    }))
                  }
                  style={({ pressed }) => [
                    styles.noteToggleBtn,
                    {
                      backgroundColor: theme.surfaceContainerHigh,
                      borderColor: theme.outlineVariant,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.cardActionText,
                      {
                        color:
                          !expandedNotes[ex.id] && (ex.note ?? '').trim().length > 0
                            ? theme.primary
                            : theme.onSurfaceVariant,
                      },
                    ]}>
                    {expandedNotes[ex.id]
                      ? 'Hide Note'
                      : (ex.note ?? '').trim().length > 0
                        ? 'Note •'
                        : '+ Note'}
                  </Text>
                </Pressable>

                {ex.sets.length > 1 ? (
                  <Pressable
                    disabled={saving}
                    onPress={() => removeSet(exIdx, ex.sets.length - 1)}
                    accessibilityLabel={`Remove last set from ${ex.name}`}
                    style={({ pressed }) => [
                      styles.removeSetBtn,
                      {
                        backgroundColor: theme.surfaceContainerHigh,
                        borderColor: theme.outlineVariant,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}>
                    <Trash2 color={theme.onSurfaceVariant} size={15} />
                  </Pressable>
                ) : null}
              </View>
            </SurfaceCard>
          ))}

          {/* + Add Exercise */}
          <Pressable
            onPress={() => setPickerState({ visible: true, mode: 'add' })}
            style={({ pressed }) => [
              styles.addExerciseBtn,
              {
                borderColor: theme.outline,
                backgroundColor: theme.surfaceContainer,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <Plus color={theme.primary} size={18} />
            <Text style={[styles.addExerciseText, { color: theme.onSurface }]}>
              Add Exercise
            </Text>
          </Pressable>
        </ScrollView>

        {/* Sticky One-Thumb Bottom Zone (hidden while IME is open for scroll room) */}
        {!keyboardVisible ? (
        <View
          style={[
            styles.bottomDock,
            {
              backgroundColor: theme.surfaceContainer,
              borderTopColor: theme.outlineVariant,
              paddingBottom: Math.max(Spacing.three, insets.bottom + 8),
            },
          ]}>
          {/* Rest Timer Bar */}
          {remainingRestSec > 0 ? (
            <View
              style={[
                styles.restBar,
                {
                  backgroundColor: theme.surfaceContainerHigh,
                  borderColor: theme.primary,
                },
              ]}>
              <View style={styles.restLeft}>
                <Timer color={theme.primary} size={16} />
                <Text style={[styles.restClock, { color: theme.primary }]}>
                  {formatClockSec(remainingRestSec)}
                </Text>
              </View>

              <View style={styles.restControls}>
                <Pressable
                  disabled={saving}
                  onPress={() => {
                    adjustRestTimer(-15);
                    setNowMs(Date.now());
                  }}
                  style={({ pressed }) => [
                    styles.restChipBtn,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.outlineVariant,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}>
                  <Minus color={theme.onSurface} size={12} />
                  <Text style={[styles.restChipText, { color: theme.onSurface }]}>15s</Text>
                </Pressable>

                <Pressable
                  disabled={saving}
                  onPress={() => {
                    adjustRestTimer(15);
                    setNowMs(Date.now());
                  }}
                  style={({ pressed }) => [
                    styles.restChipBtn,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.outlineVariant,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}>
                  <Plus color={theme.onSurface} size={12} />
                  <Text style={[styles.restChipText, { color: theme.onSurface }]}>15s</Text>
                </Pressable>

                <Pressable
                  disabled={saving}
                  onPress={skipRestTimer}
                  style={({ pressed }) => [
                    styles.restChipBtn,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.outlineVariant,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}>
                  <SkipForward color={theme.onSurfaceVariant} size={12} />
                  <Text style={[styles.restChipText, { color: theme.onSurfaceVariant }]}>
                    Skip
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View
              style={[
                styles.restIdleBar,
                {
                  backgroundColor: theme.surfaceContainerHigh,
                  borderColor: theme.outlineVariant,
                },
              ]}>
              <View style={styles.restLeft}>
                <Timer color={theme.onSurfaceVariant} size={15} />
                <Text style={[styles.restIdleText, { color: theme.onSurfaceVariant }]}>
                  Rest Timer ({formatClockSec(draft.defaultRestSec)})
                </Text>
              </View>
              <Pressable
                disabled={saving}
                onPress={() => {
                  startRestTimer(draft.defaultRestSec);
                  setNowMs(Date.now());
                }}
                style={({ pressed }) => [
                  styles.restStartChip,
                  {
                    borderColor: theme.outlineVariant,
                    backgroundColor: theme.surface,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}>
                <Text style={[styles.restChipText, { color: theme.onSurface }]}>Start</Text>
              </Pressable>
            </View>
          )}

          {/* Extra-Large One-Thumb Primary CTA */}
          <Pressable
            disabled={saving}
            onPress={handlePrimaryCta}
            style={({ pressed }) => [
              styles.primaryCta,
              {
                backgroundColor: theme.primary,
                opacity: pressed || saving ? 0.86 : 1,
              },
            ]}>
            {totalSets === 0 ? (
              <Plus color={theme.onPrimary} size={18} strokeWidth={2.5} />
            ) : (
              <Check color={theme.onPrimary} size={18} strokeWidth={2.5} />
            )}
            <Text
              style={[styles.primaryCtaText, { color: theme.onPrimary }]}
              numberOfLines={1}>
              {totalSets === 0
                ? 'Add First Exercise'
                : nextIncomplete
                  ? nextIncomplete.isWarmup
                    ? `Complete Warm-Up • ${nextIncomplete.exerciseName}`
                    : `Complete Set ${nextIncomplete.displaySetNumber} • ${nextIncomplete.exerciseName}`
                  : 'All Sets Done • Finish Workout'}
            </Text>
          </Pressable>
        </View>
        ) : null}
      </KeyboardAvoidingView>

      <ExercisePickerModal
        visible={pickerState.visible}
        mode={pickerState.visible ? pickerState.mode : 'add'}
        onClose={() => setPickerState({ visible: false })}
        onSelect={handleSelectExercise}
      />

      <ConfirmModal
        visible={finishPrompt !== null}
        title={finishPrompt?.title ?? ''}
        message={finishPrompt?.message ?? ''}
        confirmLabel={finishPrompt?.confirmLabel}
        cancelLabel="Keep Training"
        onConfirm={() => {
          setFinishPrompt(null);
          void executeSaveWorkout();
        }}
        onCancel={() => setFinishPrompt(null)}
      />

      <ExerciseDemoModal demo={demoInfo} onClose={() => setDemoInfo(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flexOne: {
    flex: 1,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.pageMargin,
  },
  emptyTitle: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.headlineMd,
  },
  emptyDesc: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    lineHeight: 20,
  },
  emptyBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  emptyPrimaryBtn: {
    flex: 1,
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyPrimaryText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelLg,
  },
  emptySecondaryBtn: {
    flex: 1,
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySecondaryText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  workoutTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  clockMono: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.labelMd,
  },
  topMetaSep: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelSm,
  },
  finishPill: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishPillText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelMd,
  },
  scrollContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.five,
    gap: Spacing.three,
  },
  exerciseCard: {
    gap: 10,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  exerciseTitleWrap: {
    flex: 1,
    gap: 2,
  },
  exerciseName: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.headlineMd,
    lineHeight: 26,
  },
  exerciseEquip: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodySm,
  },
  swapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  swapText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelSm,
  },
  formCue: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    lineHeight: 18,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    marginTop: 2,
  },
  colLabel: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelSm,
    textAlign: 'center',
  },
  colSet: {
    width: 34,
    textAlign: 'center',
  },
  colPrevHeader: {
    flex: 1.1,
    textAlign: 'center',
  },
  colPrev: {
    flex: 1.1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  colNum: {
    flex: 1,
    paddingHorizontal: 3,
  },
  colDone: {
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setList: {
    gap: 6,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  setNumberText: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.labelMd,
  },
  setBadgeBtn: {
    minHeight: 32,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exNoteInput: {
    minHeight: 38,
    borderRadius: Radii.default,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
  noteToggleBtn: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: Radii.default,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prevText: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelSm,
    textAlign: 'center',
  },
  prChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.full,
  },
  prChipText: {
    fontFamily: Fonts.monoBold,
    fontSize: 10,
  },
  numInput: {
    minHeight: 40,
    borderRadius: Radii.default,
    borderWidth: 1,
    textAlign: 'center',
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.monoMd,
    paddingHorizontal: 4,
    paddingVertical: 6,
  },
  checkBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.default,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  cardActionBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: Radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  cardActionText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  removeSetBtn: {
    width: 42,
    minHeight: 42,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addExerciseBtn: {
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addExerciseText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelLg,
  },
  bottomDock: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  restBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: 8,
  },
  restIdleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  restLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  restClock: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.titleMd,
  },
  restIdleText: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelMd,
  },
  restControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  restChipBtn: {
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: Radii.full,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  restStartChip: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restChipText: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelSm,
  },
  primaryCta: {
    minHeight: TouchTargets.primaryCtaHeight,
    borderRadius: Radii.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
  },
  primaryCtaText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelLg,
  },
});
