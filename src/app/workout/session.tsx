import { useRouter } from 'expo-router';
import {
  ChevronDown,
  Flag,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  AppState,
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
import {
  SegmentedControl,
  type SegmentedOption,
} from '@/components/ui/segmented-control';
import { SurfaceCard } from '@/components/ui/surface-card';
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
  getElapsedMs,
  getElapsedSec,
  setKeepAwake,
  triggerHaptic,
} from '@/services/timerService';
import {
  formatClockSec,
  toCanonicalMeters,
  toDisplayDistance,
} from '@/services/unitConverter';
import { useWorkoutStore } from '@/store/workoutStore';
import {
  CATEGORY_LABELS,
  type DistanceUnit,
  type EffortLevel,
} from '@/types/workout';

const KEEP_AWAKE_TAG = 'pulsebalance-engine-c';

type SessionMode = 'live' | 'manual';

const MODE_OPTIONS: SegmentedOption<SessionMode>[] = [
  { value: 'live', label: 'Live Stopwatch' },
  { value: 'manual', label: 'Log Past Session' },
];

const EFFORT_OPTIONS: { value: EffortLevel; label: string }[] = [
  { value: 'easy', label: 'Easy' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'hard', label: 'Hard' },
];

function sanitizeNumeric(raw: string, allowDecimal: boolean): string {
  if (!allowDecimal) {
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

function formatPaceLabel(
  durationSec: number,
  distanceMeters: number | null,
  unit: DistanceUnit
): string | null {
  if (
    !Number.isFinite(durationSec) ||
    durationSec <= 0 ||
    distanceMeters === null ||
    !Number.isFinite(distanceMeters) ||
    distanceMeters < 50
  ) {
    return null;
  }
  const divisor = unit === 'miles' ? 1609.344 : 1000;
  const distUnits = distanceMeters / divisor;
  if (distUnits <= 0) {
    return null;
  }
  const secPerUnit = Math.round(durationSec / distUnits);
  if (secPerUnit <= 0 || secPerUnit >= 36000) {
    return null;
  }
  const mins = Math.floor(secPerUnit / 60);
  const secs = secPerUnit % 60;
  const unitLabel = unit === 'miles' ? 'mi' : 'km';
  return `${mins}:${String(secs).padStart(2, '0')} / ${unitLabel}`;
}

export default function SessionLoggerScreen() {
  const theme = useTheme();
  const pillars = usePillarColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { settings } = useSettings();

  const draft = useWorkoutStore((s) => s.draft);
  const saving = useWorkoutStore((s) => s.saving);
  const updateSessionMeta = useWorkoutStore((s) => s.updateSessionMeta);
  const flushDraftPersistence = useWorkoutStore((s) => s.flushDraftPersistence);
  const finishWorkout = useWorkoutStore((s) => s.finishWorkout);

  const isSessionDraft = draft !== null && draft.engineType === 'session_log';
  const distanceUnit = settings.distanceUnit;
  const distanceLabel = distanceUnit === 'miles' ? 'mi' : 'km';

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [resetConfirmVisible, setResetConfirmVisible] = useState(false);
  const [mode, setMode] = useState<SessionMode>(() => {
    const current = useWorkoutStore.getState().draft;
    if (
      current?.engineType === 'session_log' &&
      current.stopwatch.manualDurationSec !== null &&
      current.stopwatch.manualDurationSec > 0
    ) {
      return 'manual';
    }
    return 'live';
  });

  const [distanceFocused, setDistanceFocused] = useState(false);
  const [distanceText, setDistanceText] = useState('');

  const [manualMinText, setManualMinText] = useState(() => {
    const current = useWorkoutStore.getState().draft;
    const sec =
      current?.engineType === 'session_log'
        ? current.stopwatch.manualDurationSec
        : null;
    if (sec !== null && sec > 0) {
      return String(Math.floor(sec / 60));
    }
    return '';
  });

  const [manualSecText, setManualSecText] = useState(() => {
    const current = useWorkoutStore.getState().draft;
    const sec =
      current?.engineType === 'session_log'
        ? current.stopwatch.manualDurationSec
        : null;
    if (sec !== null && sec > 0) {
      const rem = sec % 60;
      return rem > 0 ? String(rem) : '';
    }
    return '';
  });

  const stopwatch = isSessionDraft ? draft.stopwatch : null;
  const isStopwatchRunning = stopwatch !== null && stopwatch.startedAtMs !== null;

  // Keep screen awake only while stopwatch is actively running
  useEffect(() => {
    if (!isSessionDraft || mode !== 'live' || !isStopwatchRunning || !settings.keepAwakeEnabled) {
      return;
    }
    setKeepAwake(KEEP_AWAKE_TAG, true);
    return () => {
      setKeepAwake(KEEP_AWAKE_TAG, false);
    };
  }, [isSessionDraft, mode, isStopwatchRunning, settings.keepAwakeEnabled]);

  // 250ms tick (active only while live stopwatch is running) + AppState background flush / foreground resync
  useEffect(() => {
    const interval =
      mode === 'live' && isStopwatchRunning
        ? setInterval(() => {
            setNowMs(Date.now());
          }, 250)
        : null;

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setNowMs(Date.now());
      } else {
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
  }, [flushDraftPersistence, mode, isStopwatchRunning]);

  const liveElapsedMs = stopwatch
    ? getElapsedMs(stopwatch.startedAtMs, stopwatch.accumulatedMs, nowMs)
    : 0;
  const liveElapsedSec = stopwatch
    ? getElapsedSec(stopwatch.startedAtMs, stopwatch.accumulatedMs, nowMs)
    : 0;

  const manualTotalSec = useMemo(() => {
    const mins = manualMinText ? Number(manualMinText) : 0;
    const secs = manualSecText ? Number(manualSecText) : 0;
    const safeM = Number.isFinite(mins) && mins >= 0 ? Math.floor(mins) : 0;
    const safeS = Number.isFinite(secs) && secs >= 0 ? Math.floor(secs) : 0;
    return safeM * 60 + safeS;
  }, [manualMinText, manualSecText]);

  const activeDurationSec = mode === 'manual' ? manualTotalSec : liveElapsedSec;
  const distanceMeters = isSessionDraft ? draft.distanceMeters : null;

  const paceLabel = useMemo(
    () => formatPaceLabel(activeDurationSec, distanceMeters, distanceUnit),
    [activeDurationSec, distanceMeters, distanceUnit]
  );

  const displayedDistance = distanceFocused
    ? distanceText
    : distanceMeters !== null && distanceMeters > 0
      ? String(toDisplayDistance(distanceMeters, distanceUnit))
      : '';

  const handleModeChange = useCallback(
    (nextMode: SessionMode) => {
      if (!stopwatch || nextMode === mode) {
        return;
      }
      setMode(nextMode);
      if (nextMode === 'manual') {
        const runningMs = getElapsedMs(
          stopwatch.startedAtMs,
          stopwatch.accumulatedMs,
          Date.now()
        );
        const meaningfulElapsedSec =
          runningMs >= 60_000 ? Math.floor(runningMs / 1000) : 0;
        const suggestedSec =
          manualTotalSec > 0 ? manualTotalSec : meaningfulElapsedSec;
        if (manualTotalSec === 0 && suggestedSec > 0) {
          setManualMinText(String(Math.floor(suggestedSec / 60)));
          const rem = suggestedSec % 60;
          setManualSecText(rem > 0 ? String(rem) : '');
        }
        updateSessionMeta(
          {
            stopwatch: {
              ...stopwatch,
              startedAtMs: null,
              accumulatedMs: runningMs,
              manualDurationSec: suggestedSec > 0 ? suggestedSec : null,
            },
          },
          true
        );
      } else {
        updateSessionMeta(
          {
            stopwatch: {
              ...stopwatch,
              manualDurationSec: null,
            },
          },
          true
        );
      }
      setNowMs(Date.now());
    },
    [stopwatch, mode, manualTotalSec, updateSessionMeta]
  );

  const handleToggleStopwatch = useCallback(() => {
    if (!stopwatch || saving) {
      return;
    }
    const now = Date.now();
    triggerHaptic('tap', settings.hapticsEnabled);
    if (stopwatch.startedAtMs !== null) {
      const accumulated = getElapsedMs(
        stopwatch.startedAtMs,
        stopwatch.accumulatedMs,
        now
      );
      updateSessionMeta(
        {
          stopwatch: {
            ...stopwatch,
            startedAtMs: null,
            accumulatedMs: accumulated,
            manualDurationSec: null,
          },
        },
        true
      );
    } else {
      updateSessionMeta(
        {
          stopwatch: {
            ...stopwatch,
            startedAtMs: now,
            manualDurationSec: null,
          },
        },
        true
      );
    }
    setNowMs(now);
  }, [stopwatch, saving, settings.hapticsEnabled, updateSessionMeta]);

  const handleAddLap = useCallback(() => {
    if (
      !stopwatch ||
      saving ||
      stopwatch.startedAtMs === null ||
      liveElapsedMs <= 0
    ) {
      return;
    }
    triggerHaptic('tap', settings.hapticsEnabled);
    const now = Date.now();
    const lapMs = getElapsedMs(
      stopwatch.startedAtMs,
      stopwatch.accumulatedMs,
      now
    );
    updateSessionMeta(
      {
        stopwatch: {
          ...stopwatch,
          lapsMs: [...stopwatch.lapsMs, lapMs],
        },
      },
      true
    );
    setNowMs(now);
  }, [stopwatch, saving, liveElapsedMs, settings.hapticsEnabled, updateSessionMeta]);

  const handleResetStopwatch = useCallback(() => {
    if (!stopwatch || saving) {
      return;
    }
    if (liveElapsedMs <= 0 && stopwatch.lapsMs.length === 0) {
      return;
    }
    setResetConfirmVisible(true);
  }, [stopwatch, saving, liveElapsedMs]);

  const confirmResetStopwatch = useCallback(() => {
    if (!stopwatch || saving) {
      return;
    }
    setResetConfirmVisible(false);
    triggerHaptic('warning', settings.hapticsEnabled);
    updateSessionMeta(
      {
        stopwatch: {
          startedAtMs: null,
          accumulatedMs: 0,
          lapsMs: [],
          manualDurationSec: null,
        },
      },
      true
    );
    setNowMs(Date.now());
  }, [stopwatch, saving, settings.hapticsEnabled, updateSessionMeta]);

  const handleManualChange = useCallback(
    (nextMins: string, nextSecs: string) => {
      if (!stopwatch) {
        return;
      }
      const cleanM = sanitizeNumeric(nextMins, false).slice(0, 4);
      const cleanS = sanitizeNumeric(nextSecs, false).slice(0, 2);
      setManualMinText(cleanM);
      setManualSecText(cleanS);
      const mVal = cleanM ? Number(cleanM) : 0;
      const sVal = cleanS ? Number(cleanS) : 0;
      const total = Math.floor(mVal) * 60 + Math.floor(sVal);
      updateSessionMeta(
        {
          stopwatch: {
            ...stopwatch,
            startedAtMs: null,
            manualDurationSec: total > 0 ? total : null,
          },
        },
        false
      );
    },
    [stopwatch, updateSessionMeta]
  );

  const handleManualBlur = useCallback(() => {
    if (!stopwatch || manualTotalSec <= 0) {
      return;
    }
    const normMins = Math.floor(manualTotalSec / 60);
    const normSecs = manualTotalSec % 60;
    setManualMinText(normMins > 0 ? String(normMins) : '0');
    setManualSecText(normSecs > 0 ? String(normSecs) : '');
    updateSessionMeta(
      {
        stopwatch: {
          ...stopwatch,
          startedAtMs: null,
          manualDurationSec: manualTotalSec,
        },
      },
      true
    );
  }, [stopwatch, manualTotalSec, updateSessionMeta]);
  const handleDistanceChange = useCallback(
    (raw: string) => {
      const cleaned = sanitizeNumeric(raw, true);
      setDistanceText(cleaned);
      if (!cleaned || cleaned === '.') {
        updateSessionMeta({ distanceMeters: null }, false);
        return;
      }
      const val = Number(cleaned);
      if (Number.isFinite(val) && val >= 0) {
        updateSessionMeta(
          { distanceMeters: val > 0 ? toCanonicalMeters(val, distanceUnit) : null },
          false
        );
      }
    },
    [distanceUnit, updateSessionMeta]
  );

  const handleMinimize = useCallback(() => {
    void flushDraftPersistence().finally(() => {
      router.back();
    });
  }, [flushDraftPersistence, router]);

  const handleFinishSession = useCallback(async () => {
    if (!isSessionDraft || !stopwatch || saving || useWorkoutStore.getState().saving) {
      return;
    }
    if (mode === 'manual' && manualTotalSec <= 0) {
      Alert.alert(
        'Enter Session Duration',
        'Add at least 1 minute or second to log your past session.'
      );
      return;
    }
    if (mode === 'live' && liveElapsedSec <= 0) {
      Alert.alert(
        'Timer Is at 00:00',
        'Start the stopwatch or switch to "Log Past Session" to enter your duration manually.'
      );
      return;
    }

    if (mode === 'manual') {
      updateSessionMeta(
        {
          stopwatch: {
            ...stopwatch,
            startedAtMs: null,
            manualDurationSec: manualTotalSec,
          },
        },
        true
      );
    }

    try {
      await finishWorkout();
      triggerHaptic('complete', settings.hapticsEnabled);
      router.replace('/workout/summary');
    } catch (err) {
      Alert.alert(
        'Could Not Save Session',
        err instanceof Error ? err.message : 'Please try saving again.'
      );
    }
  }, [
    isSessionDraft,
    stopwatch,
    saving,
    mode,
    manualTotalSec,
    liveElapsedSec,
    updateSessionMeta,
    finishWorkout,
    settings.hapticsEnabled,
    router,
  ]);

  if (!isSessionDraft || !stopwatch) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.surface }]}>
        <View style={styles.emptyWrap}>
          <SurfaceCard>
            <Text style={[styles.emptyTitle, { color: theme.onSurface }]}>
              No Session Active
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.onSurfaceVariant }]}>
              Start a Cardio, Running, or Sports session from Activities, or resume a saved draft from Home.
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
  const canSave = mode === 'manual' ? manualTotalSec > 0 : liveElapsedSec > 0;
  const lapRows = [...stopwatch.lapsMs]
    .map((totalMs, idx) => {
      const prevMs = idx > 0 ? stopwatch.lapsMs[idx - 1] : 0;
      return {
        lapNumber: idx + 1,
        totalMs,
        splitMs: Math.max(0, totalMs - prevMs),
      };
    })
    .reverse();

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.surface }]}
      edges={['top']}>
      {/* Top Bar */}
      <View style={[styles.topBar, { borderBottomColor: theme.outlineVariant }]}>
        <Pressable
          onPress={handleMinimize}
          accessibilityLabel="Minimize Session"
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
            <View
              style={[styles.pillarDot, { backgroundColor: pillar.color }]}
            />
            <Text style={[styles.topMetaText, { color: theme.onSurfaceVariant }]}>
              {CATEGORY_LABELS[draft.category9]} • Session Logger
            </Text>
          </View>
        </View>

        <Pressable
          disabled={saving || !canSave}
          onPress={() => void handleFinishSession()}
          style={({ pressed }) => [
            styles.finishPill,
            {
              backgroundColor: canSave
                ? theme.primaryContainer
                : theme.surfaceContainerHigh,
              borderColor: canSave ? theme.primary : theme.outlineVariant,
              opacity: pressed || saving || !canSave ? 0.65 : 1,
            },
          ]}>
          <Text
            style={[
              styles.finishPillText,
              {
                color: canSave
                  ? theme.onPrimaryContainer
                  : theme.onSurfaceVariant,
              },
            ]}>
            {saving ? 'Saving...' : 'Save'}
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
          <SegmentedControl
            options={MODE_OPTIONS}
            value={mode}
            onChange={handleModeChange}
            labelFont="body"
            disabled={saving}
          />

          {/* Timer / Manual Duration Card */}
          {mode === 'live' ? (
            <SurfaceCard style={styles.clockCard}>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: isStopwatchRunning
                      ? pillar.container
                      : theme.surfaceContainerHigh,
                  },
                ]}>
                <Text
                  style={[
                    styles.statusBadgeText,
                    {
                      color: isStopwatchRunning
                        ? pillar.onContainer
                        : theme.onSurfaceVariant,
                    },
                  ]}>
                  {isStopwatchRunning ? 'STOPWATCH RUNNING' : 'PAUSED'}
                </Text>
              </View>

              <Text style={[styles.clockDigits, { color: theme.onSurface }]}>
                {formatClockSec(liveElapsedSec)}
              </Text>

              {paceLabel ? (
                <Text style={[styles.pacePreview, { color: pillar.color }]}>
                  Pace: {paceLabel}
                </Text>
              ) : (
                <Text
                  style={[styles.paceHint, { color: theme.onSurfaceVariant }]}>
                  Add distance below to calculate live pace
                </Text>
              )}

              <View style={styles.stopwatchControls}>
                <Pressable
                  disabled={saving || (liveElapsedMs <= 0 && stopwatch.lapsMs.length === 0)}
                  onPress={handleResetStopwatch}
                  accessibilityLabel="Reset Stopwatch"
                  style={({ pressed }) => [
                    styles.secondaryCtrlBtn,
                    {
                      backgroundColor: theme.surfaceContainerHigh,
                      borderColor: theme.outlineVariant,
                      opacity:
                        pressed ||
                        saving ||
                        (liveElapsedMs <= 0 && stopwatch.lapsMs.length === 0)
                          ? 0.45
                          : 1,
                    },
                  ]}>
                  <RotateCcw color={theme.onSurface} size={20} />
                  <Text
                    style={[styles.secondaryCtrlText, { color: theme.onSurface }]}>
                    Reset
                  </Text>
                </Pressable>

                <Pressable
                  disabled={saving}
                  onPress={handleToggleStopwatch}
                  accessibilityLabel={
                    isStopwatchRunning ? 'Pause Stopwatch' : 'Start Stopwatch'
                  }
                  style={({ pressed }) => [
                    styles.primaryCtrlBtn,
                    {
                      backgroundColor: theme.primary,
                      opacity: pressed || saving ? 0.85 : 1,
                    },
                  ]}>
                  {isStopwatchRunning ? (
                    <Pause
                      color={theme.onPrimary}
                      size={26}
                      fill={theme.onPrimary}
                    />
                  ) : (
                    <Play
                      color={theme.onPrimary}
                      size={26}
                      fill={theme.onPrimary}
                    />
                  )}
                </Pressable>

                <Pressable
                  disabled={saving || !isStopwatchRunning || liveElapsedMs <= 0}
                  onPress={handleAddLap}
                  accessibilityLabel="Record Lap"
                  style={({ pressed }) => [
                    styles.secondaryCtrlBtn,
                    {
                      backgroundColor: theme.surfaceContainerHigh,
                      borderColor: theme.outlineVariant,
                      opacity:
                        pressed || saving || !isStopwatchRunning || liveElapsedMs <= 0
                          ? 0.45
                          : 1,
                    },
                  ]}>
                  <Flag color={theme.onSurface} size={20} />
                  <Text
                    style={[styles.secondaryCtrlText, { color: theme.onSurface }]}>
                    Lap
                  </Text>
                </Pressable>
              </View>
            </SurfaceCard>
          ) : (
            <SurfaceCard style={styles.manualCard}>
              <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>
                Duration
              </Text>
              <View style={styles.manualRow}>
                <View style={styles.manualField}>
                  <Text
                    style={[styles.fieldLabel, { color: theme.onSurfaceVariant }]}>
                    Minutes
                  </Text>
                  <TextInput
                    value={manualMinText}
                    onChangeText={(raw) => handleManualChange(raw, manualSecText)}
                    onBlur={handleManualBlur}
                    keyboardType="number-pad"
                    placeholder="30"
                    placeholderTextColor={theme.onSurfaceVariant}
                    style={[
                      styles.manualInput,
                      {
                        backgroundColor: theme.surfaceContainerHigh,
                        borderColor: theme.outlineVariant,
                        color: theme.onSurface,
                      },
                    ]}
                  />
                </View>

                <View style={styles.manualField}>
                  <Text
                    style={[styles.fieldLabel, { color: theme.onSurfaceVariant }]}>
                    Seconds (optional)
                  </Text>
                  <TextInput
                    value={manualSecText}
                    onChangeText={(raw) => handleManualChange(manualMinText, raw)}
                    onBlur={handleManualBlur}
                    keyboardType="number-pad"
                    placeholder="00"
                    placeholderTextColor={theme.onSurfaceVariant}
                    style={[
                      styles.manualInput,
                      {
                        backgroundColor: theme.surfaceContainerHigh,
                        borderColor: theme.outlineVariant,
                        color: theme.onSurface,
                      },
                    ]}
                  />
                </View>
              </View>

              <View style={styles.manualFooter}>
                <Text
                  style={[styles.manualSummary, { color: theme.onSurfaceVariant }]}>
                  Total: {formatClockSec(manualTotalSec)}
                </Text>
                {paceLabel ? (
                  <Text style={[styles.pacePreview, { color: pillar.color }]}>
                    {paceLabel}
                  </Text>
                ) : null}
              </View>
            </SurfaceCard>
          )}

          {/* Recorded Laps */}
          {mode === 'live' && lapRows.length > 0 ? (
            <SurfaceCard style={styles.lapsCard}>
              <View style={styles.lapsHeader}>
                <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>
                  Laps ({lapRows.length})
                </Text>
                <Text
                  style={[styles.lapsColMeta, { color: theme.onSurfaceVariant }]}>
                  Split • Total
                </Text>
              </View>
              {lapRows.map((lap) => (
                <View
                  key={lap.lapNumber}
                  style={[
                    styles.lapRow,
                    { borderTopColor: theme.outlineVariant },
                  ]}>
                  <Text style={[styles.lapNum, { color: pillar.color }]}>
                    Lap {lap.lapNumber}
                  </Text>
                  <View style={styles.lapTimes}>
                    <Text style={[styles.lapSplit, { color: theme.onSurface }]}>
                      +{formatClockSec(Math.floor(lap.splitMs / 1000))}
                    </Text>
                    <Text
                      style={[
                        styles.lapTotal,
                        { color: theme.onSurfaceVariant },
                      ]}>
                      {formatClockSec(Math.floor(lap.totalMs / 1000))}
                    </Text>
                  </View>
                </View>
              ))}
            </SurfaceCard>
          ) : null}

          {/* Session Details (Distance, Effort, Notes) */}
          <SurfaceCard style={styles.detailsCard}>
            <View style={styles.fieldGroup}>
              <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>
                Distance ({distanceLabel}) — Optional
              </Text>
              <TextInput
                value={displayedDistance}
                onFocus={() => {
                  setDistanceFocused(true);
                  setDistanceText(
                    distanceMeters !== null && distanceMeters > 0
                      ? String(toDisplayDistance(distanceMeters, distanceUnit))
                      : ''
                  );
                }}
                onChangeText={handleDistanceChange}
                onBlur={() => setDistanceFocused(false)}
                keyboardType="decimal-pad"
                placeholder={`e.g. ${distanceUnit === 'miles' ? '3.10' : '5.00'}`}
                placeholderTextColor={theme.onSurfaceVariant}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: theme.surfaceContainerHigh,
                    borderColor: distanceFocused
                      ? theme.primary
                      : theme.outlineVariant,
                    color: theme.onSurface,
                  },
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>
                Perceived Effort
              </Text>
              <View style={styles.effortRow}>
                {EFFORT_OPTIONS.map((opt) => {
                  const active = draft.effort === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => {
                        triggerHaptic('tap', settings.hapticsEnabled);
                        updateSessionMeta(
                          { effort: active ? null : opt.value },
                          true
                        );
                      }}
                      style={[
                        styles.effortPill,
                        {
                          backgroundColor: active
                            ? theme.primary
                            : theme.surfaceContainerHigh,
                          borderColor: active
                            ? theme.primary
                            : theme.outlineVariant,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.effortPillText,
                          {
                            color: active ? theme.onPrimary : theme.onSurface,
                          },
                        ]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>
                Notes
              </Text>
              <TextInput
                value={draft.notes}
                onChangeText={(text) =>
                  updateSessionMeta({ notes: text }, false)
                }
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                placeholder="How did it feel? Route, opponent, weather, cues..."
                placeholderTextColor={theme.onSurfaceVariant}
                style={[
                  styles.notesInput,
                  {
                    backgroundColor: theme.surfaceContainerHigh,
                    borderColor: theme.outlineVariant,
                    color: theme.onSurface,
                  },
                ]}
              />
            </View>
          </SurfaceCard>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Sticky Bottom Save CTA */}
      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: theme.surfaceContainer,
            borderTopColor: theme.outlineVariant,
            paddingBottom: Math.max(insets.bottom, Spacing.three),
          },
        ]}>
        <Pressable
          disabled={saving || !canSave}
          onPress={() => void handleFinishSession()}
          style={({ pressed }) => [
            styles.primaryCta,
            {
              backgroundColor: canSave
                ? theme.primary
                : theme.surfaceContainerHigh,
              opacity: pressed || saving || !canSave ? 0.68 : 1,
            },
          ]}>
          <Text
            style={[
              styles.primaryCtaText,
              {
                color: canSave ? theme.onPrimary : theme.onSurfaceVariant,
              },
            ]}>
            {saving ? 'Saving Session...' : 'Finish & Save Session'}
          </Text>
        </Pressable>
      </View>

      <ConfirmModal
        visible={resetConfirmVisible}
        title="Reset Stopwatch?"
        message="Clear the elapsed timer and all recorded laps for this session?"
        confirmLabel="Reset"
        cancelLabel="Cancel"
        destructive
        onConfirm={confirmResetStopwatch}
        onCancel={() => setResetConfirmVisible(false)}
      />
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
  pillarDot: {
    width: 8,
    height: 8,
    borderRadius: Radii.full,
  },
  topMetaText: {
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
  scrollContent: {
    padding: Spacing.three,
    gap: Spacing.three,
    paddingBottom: Spacing.five,
  },
  clockCard: {
    alignItems: 'center',
    gap: Spacing.two + 4,
    paddingVertical: Spacing.four,
  },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: Radii.full,
  },
  statusBadgeText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  clockDigits: {
    fontFamily: Fonts.monoBold,
    fontSize: 52,
    lineHeight: 58,
  },
  pacePreview: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.titleSm,
  },
  paceHint: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
  stopwatchControls: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingTop: Spacing.one,
  },
  secondaryCtrlBtn: {
    minWidth: 74,
    minHeight: 56,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: Spacing.two,
  },
  secondaryCtrlText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
  },
  primaryCtrlBtn: {
    width: 72,
    height: 72,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manualCard: {
    gap: Spacing.three,
  },
  manualRow: {
    flexDirection: 'row',
    gap: Spacing.two + 4,
  },
  manualField: {
    flex: 1,
    gap: 6,
  },
  fieldLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  manualInput: {
    minHeight: 52,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.headlineMd,
  },
  manualFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  manualSummary: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.bodyMd,
  },
  lapsCard: {
    gap: Spacing.two,
  },
  lapsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lapsColMeta: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.labelMd,
  },
  lapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.two,
    borderTopWidth: 1,
  },
  lapNum: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.bodyMd,
  },
  lapTimes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  lapSplit: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.bodyMd,
  },
  lapTotal: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.bodySm,
  },
  detailsCard: {
    gap: Spacing.three,
  },
  fieldGroup: {
    gap: Spacing.two,
  },
  sectionTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleSm,
  },
  textInput: {
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    fontFamily: Fonts.mono,
    fontSize: FontSizes.titleMd,
  },
  effortRow: {
    flexDirection: 'row',
    gap: 10,
  },
  effortPill: {
    flex: 1,
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  effortPillText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelLg,
  },
  notesInput: {
    minHeight: 88,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 4,
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    lineHeight: 20,
  },
  bottomBar: {
    borderTopWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two + 4,
  },
  primaryCta: {
    minHeight: TouchTargets.primaryCtaHeight,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCtaText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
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
