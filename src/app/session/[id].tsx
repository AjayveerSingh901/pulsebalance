import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  BookmarkPlus,
  Clock,
  Gauge,
  Pencil,
  RotateCcw,
  Route,
  Trash2,
  Trophy,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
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
  Fonts,
  FontSizes,
  Radii,
  Spacing,
  TouchTargets,
} from '@/constants/theme';
import { useSettings } from '@/context/settings-context';
import {
  createCustomProgram,
  getProgramWithItems,
  listExercises,
} from '@/db/programRepo';
import {
  deleteSession,
  getActiveDraft,
  getSessionWithSets,
  updateSessionAndSets,
  type EditedSetLogPatch,
} from '@/db/sessionRepo';
import { usePillarColors, useTheme } from '@/hooks/use-theme';
import { useWorkoutStore } from '@/store/workoutStore';
import {
  formatClockSec,
  formatDistance,
  formatDurationLabel,
  formatWeight,
  toCanonicalKg,
  toCanonicalMeters,
  toDisplayDistance,
  toDisplayWeight,
} from '@/services/unitConverter';
import {
  CATEGORY_LABELS,
  type DistanceUnit,
  type EffortLevel,
  type EngineType,
  type SetLog,
  type WorkoutSessionWithSets,
} from '@/types/workout';

const ENGINE_LABELS: Record<EngineType, string> = {
  set_rep: 'Set & Rep Tracker',
  guided_timer: 'Guided Timer',
  session_log: 'Session Logger',
};

const EFFORT_OPTIONS: { value: EffortLevel; label: string }[] = [
  { value: 'easy', label: 'Easy' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'hard', label: 'Hard' },
];

const EFFORT_LABELS: Record<EffortLevel, string> = {
  easy: 'Easy',
  moderate: 'Moderate',
  hard: 'Hard',
};

function sanitizeDecimal(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const dotIdx = cleaned.indexOf('.');
  if (dotIdx === -1) {
    return cleaned;
  }
  return `${cleaned.slice(0, dotIdx + 1)}${cleaned
    .slice(dotIdx + 1)
    .replace(/\./g, '')
    .slice(0, 2)}`;
}

function formatFullDateTime(ms: number): string {
  const d = new Date(ms);
  const datePart = d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart} • ${timePart}`;
}

function formatPace(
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
  const dist = distanceMeters / divisor;
  if (dist <= 0) {
    return null;
  }
  const secPerUnit = Math.round(durationSec / dist);
  if (secPerUnit <= 0 || secPerUnit >= 36000) {
    return null;
  }
  const mins = Math.floor(secPerUnit / 60);
  const secs = secPerUnit % 60;
  return `${mins}:${String(secs).padStart(2, '0')} / ${unit === 'miles' ? 'mi' : 'km'}`;
}

interface GroupedExerciseSets {
  name: string;
  sets: SetLog[];
}

function groupSetsByExercise(
  sets: SetLog[],
  engineType?: EngineType
): GroupedExerciseSets[] {
  const isGuided = engineType === 'guided_timer';
  const groups: GroupedExerciseSets[] = [];
  for (const s of sets) {
    const last = groups[groups.length - 1];
    if (
      !isGuided &&
      last &&
      last.sets[0]?.exerciseId === s.exerciseId &&
      last.name === s.exerciseNameSnap
    ) {
      last.sets.push(s);
    } else {
      groups.push({ name: s.exerciseNameSnap, sets: [s] });
    }
  }
  return groups;
}

async function loadSessionExerciseContext(session: WorkoutSessionWithSets) {
  const [allExercises, linkedProgram] = await Promise.all([
    listExercises(),
    session.programId
      ? getProgramWithItems(session.programId).catch(() => null)
      : Promise.resolve(null),
  ]);
  const validExercises = new Map(allExercises.map((ex) => [ex.id, ex]));
  const programRestByExerciseId = new Map<string, number>();
  if (linkedProgram) {
    for (const item of linkedProgram.items) {
      programRestByExerciseId.set(item.exerciseId, item.restSec);
    }
  }
  return { validExercises, programRestByExerciseId };
}

export default function SessionDetailScreen() {
  const theme = useTheme();
  const pillars = usePillarColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { settings } = useSettings();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const sessionId = Array.isArray(params.id) ? params.id[0] : params.id;

  const [session, setSession] = useState<WorkoutSessionWithSets | null>(null);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [editing, setEditing] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
  const [repeatConfirmVisible, setRepeatConfirmVisible] = useState(false);
  const [discardEditConfirmVisible, setDiscardEditConfirmVisible] = useState(false);
  const [savedTemplateTitle, setSavedTemplateTitle] = useState<string | null>(null);
  const [noticeModal, setNoticeModal] = useState<{
    title: string;
    message: string;
    onDone?: () => void;
  } | null>(null);

  const [titleDraft, setTitleDraft] = useState('');
  const [durationMinDraft, setDurationMinDraft] = useState('');
  const [initialDurationMinStr, setInitialDurationMinStr] = useState('');
  const [distanceDraft, setDistanceDraft] = useState('');
  const [initialDistanceStr, setInitialDistanceStr] = useState('');
  const [effortDraft, setEffortDraft] = useState<EffortLevel | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [setDrafts, setSetDrafts] = useState<
    Record<
      string,
      {
        weightStr: string;
        initialWeightStr: string;
        originalWeightKg: number | null;
        repsStr: string;
        originalReps: number | null;
        durationSec: number | null;
        isCompleted: boolean;
      }
    >
  >({});

  const loading = Boolean(sessionId) && loadedId !== sessionId;
  const distanceUnit = settings.distanceUnit;
  const distanceUnitLabel = distanceUnit === 'miles' ? 'mi' : 'km';
  const weightUnit = settings.weightUnit;

  useEffect(() => {
    let active = true;
    void reloadTick;

    if (!sessionId) {
      return () => {
        active = false;
      };
    }

    getSessionWithSets(sessionId)
      .then((loaded) => {
        if (!active) {
          return;
        }
        setLoadedId(sessionId);
        if (!loaded) {
          setSession(null);
          setLoadError('This workout session could not be found.');
        } else {
          setSession(loaded);
          setLoadError(null);
        }
      })
      .catch((err) => {
        if (!active) {
          return;
        }
        setLoadedId(sessionId);
        setSession(null);
        setLoadError(
          err instanceof Error ? err.message : 'Unable to load session.'
        );
      });

    return () => {
      active = false;
    };
  }, [sessionId, reloadTick]);

  const enterEditMode = useCallback(() => {
    if (!session) {
      return;
    }
    const initDur =
      session.durationSec > 0
        ? String(Math.max(1, Math.round(session.durationSec / 60)))
        : '';
    const initDist =
      session.distanceMeters !== null && session.distanceMeters > 0
        ? String(toDisplayDistance(session.distanceMeters, distanceUnit))
        : '';
    setTitleDraft(session.title);
    setDurationMinDraft(initDur);
    setInitialDurationMinStr(initDur);
    setDistanceDraft(initDist);
    setInitialDistanceStr(initDist);
    setEffortDraft(session.effort);
    setNotesDraft(session.notes);
    if (session.engineType === 'set_rep') {
      const nextDrafts: typeof setDrafts = {};
      for (const s of session.sets) {
        const initWeight =
          s.weightKg !== null && s.weightKg > 0
            ? String(toDisplayWeight(s.weightKg, weightUnit))
            : '';
        nextDrafts[s.id] = {
          weightStr: initWeight,
          initialWeightStr: initWeight,
          originalWeightKg: s.weightKg,
          repsStr: s.reps !== null ? String(s.reps) : '',
          originalReps: s.reps,
          durationSec: s.durationSec,
          isCompleted: s.isCompleted,
        };
      }
      setSetDrafts(nextDrafts);
    } else {
      setSetDrafts({});
    }
    setEditing(true);
  }, [session, distanceUnit, weightUnit]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (editing) {
        setDiscardEditConfirmVisible(true);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [editing]);

  const handleSaveEdits = useCallback(async () => {
    if (!session || mutating) {
      return;
    }
    const trimmedTitle = titleDraft.trim();
    if (!trimmedTitle) {
      setNoticeModal({ title: 'Title Required', message: 'Enter a name for this workout session.' });
      return;
    }

    let nextDurationSec = session.durationSec;
    const trimmedDur = durationMinDraft.trim();
    if (trimmedDur !== initialDurationMinStr) {
      if (!trimmedDur || trimmedDur === '.') {
        setNoticeModal({ title: 'Invalid Duration', message: 'Enter at least 1 minute.' });
        return;
      }
      const parsedMin = Number(trimmedDur);
      if (!Number.isFinite(parsedMin) || parsedMin <= 0) {
        setNoticeModal({ title: 'Invalid Duration', message: 'Enter at least 1 minute.' });
        return;
      }
      nextDurationSec = Math.round(parsedMin * 60);
    }

    let nextDistanceMeters: number | null = session.distanceMeters;
    const trimmedDist = distanceDraft.trim();
    if (trimmedDist !== initialDistanceStr) {
      if (trimmedDist === '.') {
        setNoticeModal({ title: 'Invalid Distance', message: 'Enter a valid non-negative distance.' });
        return;
      }
      if (trimmedDist) {
        const parsedDist = Number(trimmedDist);
        if (!Number.isFinite(parsedDist) || parsedDist < 0) {
          setNoticeModal({ title: 'Invalid Distance', message: 'Enter a valid non-negative distance.' });
          return;
        }
        nextDistanceMeters =
          parsedDist > 0 ? toCanonicalMeters(parsedDist, distanceUnit) : null;
      } else {
        nextDistanceMeters = null;
      }
    }

    const editedSets: EditedSetLogPatch[] = [];
    if (session.engineType === 'set_rep') {
      for (const s of session.sets) {
        const d = setDrafts[s.id];
        if (!d) {
          continue;
        }
        const trimmedW = d.weightStr.trim();
        let nextWeightKg: number | null = d.originalWeightKg;
        if (trimmedW !== d.initialWeightStr) {
          if (trimmedW === '.') {
            setNoticeModal({
              title: 'Invalid Weight',
              message: `Enter a valid non-negative weight for ${s.exerciseNameSnap} set ${s.setNumber}.`,
            });
            return;
          }
          if (trimmedW) {
            const parsedW = Number(trimmedW);
            if (!Number.isFinite(parsedW) || parsedW < 0) {
              setNoticeModal({
                title: 'Invalid Weight',
                message: `Enter a valid non-negative weight for ${s.exerciseNameSnap} set ${s.setNumber}.`,
              });
              return;
            }
            nextWeightKg = parsedW > 0 ? toCanonicalKg(parsedW, weightUnit) : null;
          } else {
            nextWeightKg = null;
          }
        }

        const isTimedHoldOnly =
          d.originalReps === null &&
          typeof d.durationSec === 'number' &&
          d.durationSec > 0;
        let nextReps: number | null = d.originalReps;
        if (!isTimedHoldOnly) {
          const trimmedR = d.repsStr.trim();
          if (!trimmedR) {
            if (d.isCompleted) {
              setNoticeModal({
                title: 'Invalid Reps',
                message: `Enter at least 1 rep for completed set ${s.setNumber} of ${s.exerciseNameSnap}.`,
              });
              return;
            }
            nextReps = null;
          } else {
            const parsedR = Number(trimmedR);
            const minReps = d.isCompleted ? 1 : 0;
            if (!Number.isFinite(parsedR) || parsedR < minReps) {
              setNoticeModal({
                title: 'Invalid Reps',
                message: d.isCompleted
                  ? `Enter at least 1 rep for completed set ${s.setNumber} of ${s.exerciseNameSnap}.`
                  : `Enter a valid rep count for ${s.exerciseNameSnap} set ${s.setNumber}.`,
              });
              return;
            }
            nextReps = Math.round(parsedR);
          }
        }

        editedSets.push({
          id: s.id,
          weightKg: nextWeightKg,
          reps: nextReps,
          isCompleted: d.isCompleted,
        });
      }
    }

    setMutating(true);
    try {
      await updateSessionAndSets(
        session.id,
        {
          title: trimmedTitle,
          durationSec: nextDurationSec,
          distanceMeters: nextDistanceMeters,
          effort: effortDraft,
          notes: notesDraft,
        },
        editedSets
      );
      const updated = await getSessionWithSets(session.id);
      if (updated) {
        setSession(updated);
      }
      setEditing(false);
    } catch (err) {
      Alert.alert(
        'Could Not Save Changes',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setMutating(false);
    }
  }, [
    session,
    mutating,
    titleDraft,
    durationMinDraft,
    initialDurationMinStr,
    distanceDraft,
    initialDistanceStr,
    effortDraft,
    notesDraft,
    distanceUnit,
    weightUnit,
    setDrafts,
  ]);

  const handleDelete = useCallback(() => {
    if (!session || mutating) {
      return;
    }
    setDeleteConfirmVisible(true);
  }, [session, mutating]);

  const confirmDeleteSession = useCallback(() => {
    if (!session || mutating) {
      return;
    }
    setDeleteConfirmVisible(false);
    setMutating(true);
    void deleteSession(session.id)
      .then(() => {
        router.back();
      })
      .catch((err) => {
        Alert.alert(
          'Could Not Delete',
          err instanceof Error ? err.message : 'Failed to delete session.'
        );
        setMutating(false);
      });
  }, [session, mutating, router]);

  const runRepeatWorkout = useCallback(async () => {
    if (!session) {
      return;
    }
    const { validExercises, programRestByExerciseId } =
      await loadSessionExerciseContext(session);

    const { skippedCount } = await useWorkoutStore
      .getState()
      .startFromSession(session, {
        validExercises,
        defaultRestSec: settings.defaultRestSec,
        programRestByExerciseId,
      });

    const targetRoute =
      session.engineType === 'guided_timer'
        ? '/workout/timer'
        : session.engineType === 'session_log'
          ? '/workout/session'
          : '/workout/strength';

    if (skippedCount > 0) {
      setNoticeModal({
        title: 'Some Exercises Skipped',
        message: `${skippedCount} removed ${skippedCount === 1 ? 'exercise was' : 'exercises were'} skipped because ${skippedCount === 1 ? 'it is' : 'they are'} no longer in your library.`,
        onDone: () => router.push(targetRoute),
      });
      return;
    }

    router.push(targetRoute);
  }, [session, settings.defaultRestSec, router]);

  const executeRepeatWorkout = useCallback(async () => {
    if (!session || mutating) {
      return;
    }
    setRepeatConfirmVisible(false);
    setMutating(true);
    try {
      await runRepeatWorkout();
    } catch (err) {
      Alert.alert(
        'Could Not Repeat Workout',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setMutating(false);
    }
  }, [session, mutating, runRepeatWorkout]);

  const handleRepeatPress = useCallback(async () => {
    if (!session || mutating) {
      return;
    }
    setMutating(true);
    try {
      const existingDraft =
        useWorkoutStore.getState().draft ?? (await getActiveDraft().catch(() => null));
      if (existingDraft) {
        setRepeatConfirmVisible(true);
        return;
      }
      await runRepeatWorkout();
    } catch (err) {
      Alert.alert(
        'Could Not Repeat Workout',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setMutating(false);
    }
  }, [session, mutating, runRepeatWorkout]);

  const handleSaveAsTemplate = useCallback(async () => {
    if (!session || mutating) {
      return;
    }
    setMutating(true);
    try {
      const { validExercises, programRestByExerciseId } =
        await loadSessionExerciseContext(session);

      const groups = groupSetsByExercise(session.sets, session.engineType);
      const isGuided = session.engineType === 'guided_timer';
      const items: {
        exerciseId: string;
        targetSets: number;
        targetReps: number;
        workSec: number;
        restSec: number;
        notes?: string;
      }[] = [];

      let firstEquipment = 'Custom';
      for (const group of groups) {
        const exId = group.sets.find((s) => Boolean(s.exerciseId))?.exerciseId;
        const ex = exId ? validExercises.get(exId) : undefined;
        if (!ex) {
          continue;
        }
        if (items.length === 0 && ex.equipment.trim()) {
          firstEquipment = ex.equipment;
        }
        const groupNote =
          group.sets
            .map((s) => (s.note ?? '').trim())
            .find((n) => n.length > 0)
            ?.slice(0, 240) ?? '';
        const restFromProg = programRestByExerciseId.get(ex.id);
        if (isGuided) {
          const workSec = group.sets[0]?.durationSec ?? 30;
          items.push({
            exerciseId: ex.id,
            targetSets: 1,
            targetReps: 1,
            workSec: workSec > 0 ? workSec : 30,
            restSec:
              typeof restFromProg === 'number' && restFromProg >= 0
                ? restFromProg
                : settings.defaultRestSec,
            notes: groupNote,
          });
        } else {
          const workingSets = group.sets.filter((s) => !s.isWarmup);
          const sourceSets = workingSets.length > 0 ? workingSets : group.sets;
          const targetReps =
            sourceSets.find((s) => typeof s.reps === 'number' && s.reps > 0)?.reps ??
            10;
          items.push({
            exerciseId: ex.id,
            targetSets: Math.max(1, sourceSets.length),
            targetReps: Math.max(1, targetReps),
            workSec: 0,
            restSec:
              typeof restFromProg === 'number' && restFromProg > 0
                ? restFromProg
                : settings.defaultRestSec,
            notes: groupNote,
          });
        }
      }

      if (items.length === 0) {
        Alert.alert(
          'Cannot Save Template',
          'None of the exercises from this session remain in your library.'
        );
        return;
      }

      const templateTitle = session.title.trim() || 'Saved Workout';
      const durationMin =
        session.durationSec > 0
          ? Math.max(5, Math.round(session.durationSec / 60))
          : 20;

      await createCustomProgram({
        title: templateTitle,
        description: 'Saved from your completed workout history.',
        category9: session.category9,
        pillar4: session.pillar4,
        engineType: session.engineType,
        durationMin,
        difficulty: 'all',
        equipment: firstEquipment,
        items,
      });

      setSavedTemplateTitle(templateTitle);
    } catch (err) {
      Alert.alert(
        'Could Not Save Template',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setMutating(false);
    }
  }, [session, mutating, settings.defaultRestSec]);

  const canSaveTemplate =
    session !== null &&
    session.engineType !== 'session_log' &&
    session.sets.some((s) => Boolean(s.exerciseId));

  const groupedSets = useMemo(
    () => (session ? groupSetsByExercise(session.sets, session.engineType) : []),
    [session]
  );

  const effectiveError = !sessionId ? 'Missing session ID.' : loadError;
  const pillar = session ? pillars[session.pillar4] : pillars.strength;
  const hasDistance =
    session !== null &&
    typeof session.distanceMeters === 'number' &&
    session.distanceMeters > 0;
  const paceLabel = session
    ? formatPace(session.durationSec, session.distanceMeters, distanceUnit)
    : null;
  const prCount = session ? session.sets.filter((s) => s.isPr).length : 0;

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.surface }]}
      edges={['top']}>
      {/* Top Bar */}
      <View style={[styles.topBar, { borderBottomColor: theme.outlineVariant }]}>
        <Pressable
          onPress={() =>
            editing ? setDiscardEditConfirmVisible(true) : router.back()
          }
          accessibilityLabel="Go Back"
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: theme.surfaceContainer,
              borderColor: theme.outlineVariant,
              opacity: pressed ? 0.78 : 1,
            },
          ]}>
          <ArrowLeft color={theme.onSurface} size={20} />
        </Pressable>

        <Text style={[styles.topBarTitle, { color: theme.onSurfaceVariant }]}>
          {editing ? 'Edit Session' : 'Session Detail'}
        </Text>

        {session ? (
          <Pressable
            disabled={mutating}
            onPress={() =>
              editing ? setDiscardEditConfirmVisible(true) : enterEditMode()
            }
            accessibilityLabel={editing ? 'Cancel Editing' : 'Edit Session'}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: editing
                  ? theme.surfaceContainerHigh
                  : theme.primaryContainer,
                borderColor: editing ? theme.outlineVariant : theme.primary,
                opacity: pressed || mutating ? 0.72 : 1,
              },
            ]}>
            {editing ? (
              <X color={theme.onSurface} size={18} />
            ) : (
              <Pencil color={theme.primary} size={18} />
            )}
          </Pressable>
        ) : (
          <View style={styles.topSpacer} />
        )}
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={theme.primary} />
          <Text style={[styles.stateText, { color: theme.onSurfaceVariant }]}>
            Loading workout session...
          </Text>
        </View>
      ) : effectiveError || !session ? (
        <View style={styles.centerState}>
          <SurfaceCard style={styles.errorCard}>
            <Text style={[styles.errorTitle, { color: theme.onSurface }]}>
              Session Unavailable
            </Text>
            <Text style={[styles.stateText, { color: theme.onSurfaceVariant }]}>
              {effectiveError ?? 'This workout could not be loaded.'}
            </Text>
            {sessionId ? (
              <Pressable
                onPress={() => {
                  setLoadedId(null);
                  setReloadTick((t) => t + 1);
                }}
                style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
                <Text style={[styles.primaryBtnText, { color: theme.onPrimary }]}>
                  Retry
                </Text>
              </Pressable>
            ) : null}
          </SurfaceCard>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            style={styles.flexOne}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {editing ? (
              <>
              <SurfaceCard style={styles.editCard}>
                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: theme.onSurface }]}>
                    Title
                  </Text>
                  <TextInput
                    value={titleDraft}
                    onChangeText={setTitleDraft}
                    placeholder="Workout name"
                    placeholderTextColor={theme.onSurfaceVariant}
                    style={[
                      styles.textInput,
                      {
                        backgroundColor: theme.surfaceContainerHigh,
                        borderColor: theme.outlineVariant,
                        color: theme.onSurface,
                      },
                    ]}
                  />
                </View>

                <View style={styles.editRow}>
                  <View style={styles.editCol}>
                    <Text
                      style={[styles.fieldLabel, { color: theme.onSurface }]}>
                      Duration (min)
                    </Text>
                    <TextInput
                      value={durationMinDraft}
                      onChangeText={(raw) =>
                        setDurationMinDraft(raw.replace(/[^0-9]/g, '').slice(0, 4))
                      }
                      keyboardType="number-pad"
                      placeholder="30"
                      placeholderTextColor={theme.onSurfaceVariant}
                      style={[
                        styles.textInput,
                        styles.monoInput,
                        {
                          backgroundColor: theme.surfaceContainerHigh,
                          borderColor: theme.outlineVariant,
                          color: theme.onSurface,
                        },
                      ]}
                    />
                  </View>
                  <View style={styles.editCol}>
                    <Text
                      style={[styles.fieldLabel, { color: theme.onSurface }]}>
                      Distance ({distanceUnitLabel})
                    </Text>
                    <TextInput
                      value={distanceDraft}
                      onChangeText={(raw) =>
                        setDistanceDraft(sanitizeDecimal(raw))
                      }
                      keyboardType="decimal-pad"
                      placeholder="Optional"
                      placeholderTextColor={theme.onSurfaceVariant}
                      style={[
                        styles.textInput,
                        styles.monoInput,
                        {
                          backgroundColor: theme.surfaceContainerHigh,
                          borderColor: theme.outlineVariant,
                          color: theme.onSurface,
                        },
                      ]}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: theme.onSurface }]}>
                    Perceived Effort
                  </Text>
                  <View style={styles.effortRow}>
                    {EFFORT_OPTIONS.map((opt) => {
                      const active = effortDraft === opt.value;
                      return (
                        <Pressable
                          key={opt.value}
                          onPress={() =>
                            setEffortDraft(active ? null : opt.value)
                          }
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
                                color: active
                                  ? theme.onPrimary
                                  : theme.onSurface,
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
                  <Text style={[styles.fieldLabel, { color: theme.onSurface }]}>
                    Notes
                  </Text>
                  <TextInput
                    value={notesDraft}
                    onChangeText={setNotesDraft}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                    placeholder="Add workout notes..."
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

              {session.engineType === 'set_rep' && groupedSets.length > 0 ? (
                <View style={styles.sectionWrap}>
                  <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>
                    Edit Logged Sets
                  </Text>
                  <Text
                    style={[styles.editSetsHint, { color: theme.onSurfaceVariant }]}>
                    Saving recalculates Personal Records automatically across your history.
                  </Text>
                  {groupedSets.map((group, groupIdx) => {
                    const groupNote =
                      group.sets
                        .map((item) => item.note?.trim() ?? '')
                        .find((n) => n.length > 0) ?? '';
                    let editWorkingCounter = 0;
                    return (
                    <SurfaceCard
                      key={`edit-${group.name}-${groupIdx}`}
                      style={styles.exCard}>
                      <Text style={[styles.exName, { color: theme.onSurface }]}>
                        {group.name}
                      </Text>
                      {groupNote ? (
                        <Text
                          style={[
                            styles.exNoteText,
                            { color: theme.onSurfaceVariant },
                          ]}>
                          {groupNote}
                        </Text>
                      ) : null}
                      <View style={styles.setHeaderRow}>
                        <Text
                          style={[
                            styles.colSet,
                            styles.setHeaderText,
                            { color: theme.onSurfaceVariant },
                          ]}>
                          SET
                        </Text>
                        <Text
                          style={[
                            styles.colVal,
                            styles.setHeaderText,
                            { color: theme.onSurfaceVariant },
                          ]}>
                          {weightUnit.toUpperCase()}
                        </Text>
                        <Text
                          style={[
                            styles.colVal,
                            styles.setHeaderText,
                            { color: theme.onSurfaceVariant },
                          ]}>
                          REPS
                        </Text>
                        <Text
                          style={[
                            styles.colStatus,
                            styles.setHeaderText,
                            { color: theme.onSurfaceVariant },
                          ]}>
                          STATUS
                        </Text>
                      </View>
                      {group.sets.map((s) => {
                        const d = setDrafts[s.id];
                        if (!d) {
                          return null;
                        }
                        const displaySetLabel = s.isWarmup
                          ? 'W'
                          : String(++editWorkingCounter);
                        const isTimedHoldOnly =
                          d.originalReps === null &&
                          typeof d.durationSec === 'number' &&
                          d.durationSec > 0;
                        return (
                          <View
                            key={`edit-row-${s.id}`}
                            style={[
                              styles.setRow,
                              { borderTopColor: theme.outlineVariant },
                            ]}>
                            <View style={styles.colSet}>
                              {s.isWarmup ? (
                                <View
                                  style={[
                                    styles.warmupBadge,
                                    {
                                      backgroundColor: 'rgba(251, 191, 36, 0.18)',
                                      borderColor: '#D97706',
                                    },
                                  ]}>
                                  <Text
                                    style={[
                                      styles.warmupBadgeText,
                                      {
                                        color:
                                          settings.theme === 'light'
                                            ? '#B45309'
                                            : '#F59E0B',
                                      },
                                    ]}>
                                    W
                                  </Text>
                                </View>
                              ) : (
                                <Text
                                  style={[
                                    styles.setTextMono,
                                    { color: theme.onSurface },
                                  ]}>
                                  {displaySetLabel}
                                </Text>
                              )}
                            </View>
                            <View style={styles.colInputWrap}>
                              <TextInput
                                value={d.weightStr}
                                onChangeText={(raw) =>
                                  setSetDrafts((prev) => ({
                                    ...prev,
                                    [s.id]: {
                                      ...prev[s.id],
                                      weightStr: sanitizeDecimal(raw),
                                    },
                                  }))
                                }
                                keyboardType="decimal-pad"
                                placeholder="BW"
                                placeholderTextColor={theme.onSurfaceVariant}
                                style={[
                                  styles.setEditInput,
                                  {
                                    backgroundColor: theme.surfaceContainerHigh,
                                    borderColor: theme.outlineVariant,
                                    color: theme.onSurface,
                                  },
                                ]}
                              />
                            </View>
                            <View style={styles.colInputWrap}>
                              {isTimedHoldOnly ? (
                                <Text
                                  style={[
                                    styles.setTextMono,
                                    {
                                      color: theme.onSurfaceVariant,
                                      textAlign: 'center',
                                    },
                                  ]}>
                                  {formatDurationLabel(d.durationSec!)}
                                </Text>
                              ) : (
                                <TextInput
                                  value={d.repsStr}
                                  onChangeText={(raw) =>
                                    setSetDrafts((prev) => ({
                                      ...prev,
                                      [s.id]: {
                                        ...prev[s.id],
                                        repsStr: raw
                                          .replace(/[^0-9]/g, '')
                                          .slice(0, 4),
                                      },
                                    }))
                                  }
                                  keyboardType="number-pad"
                                  placeholder="0"
                                  placeholderTextColor={theme.onSurfaceVariant}
                                  style={[
                                    styles.setEditInput,
                                    {
                                      backgroundColor: theme.surfaceContainerHigh,
                                      borderColor: theme.outlineVariant,
                                      color: theme.onSurface,
                                    },
                                  ]}
                                />
                              )}
                            </View>
                            <View style={styles.colStatusWrap}>
                              <Pressable
                                onPress={() =>
                                  setSetDrafts((prev) => ({
                                    ...prev,
                                    [s.id]: {
                                      ...prev[s.id],
                                      isCompleted: !prev[s.id].isCompleted,
                                    },
                                  }))
                                }
                                style={[
                                  styles.statusToggleBtn,
                                  {
                                    backgroundColor: d.isCompleted
                                      ? theme.primaryContainer
                                      : theme.surfaceContainerHigh,
                                    borderColor: d.isCompleted
                                      ? theme.primary
                                      : theme.outlineVariant,
                                  },
                                ]}>
                                <Text
                                  style={[
                                    styles.statusToggleText,
                                    {
                                      color: d.isCompleted
                                        ? theme.primary
                                        : theme.onSurfaceVariant,
                                    },
                                  ]}>
                                  {d.isCompleted ? 'Done' : 'Open'}
                                </Text>
                              </Pressable>
                            </View>
                          </View>
                        );
                      })}
                    </SurfaceCard>
                    );
                  })}
                </View>
              ) : null}
            </>
            ) : (
              <>
                {/* Summary Header Card */}
                <SurfaceCard style={styles.heroCard}>
                  <View style={styles.heroTopRow}>
                    <View
                      style={[
                        styles.pillarPill,
                        { backgroundColor: pillar.container },
                      ]}>
                      <View
                        style={[
                          styles.pillarDot,
                          { backgroundColor: pillar.color },
                        ]}
                      />
                      <Text
                        style={[
                          styles.pillarPillText,
                          { color: pillar.onContainer },
                        ]}>
                        {CATEGORY_LABELS[session.category9]}
                      </Text>
                    </View>
                    {prCount > 0 ? (
                      <View
                        style={[
                          styles.prBadge,
                          { backgroundColor: theme.primaryContainer },
                        ]}>
                        <Trophy color={theme.primary} size={12} />
                        <Text
                          style={[styles.prBadgeText, { color: theme.primary }]}>
                          {prCount} PR{prCount === 1 ? '' : 's'}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <Text style={[styles.sessionTitle, { color: theme.onSurface }]}>
                    {session.title}
                  </Text>
                  <Text
                    style={[
                      styles.dateText,
                      { color: theme.onSurfaceVariant },
                    ]}>
                    {formatFullDateTime(session.startedAt)}
                  </Text>
                  <Text style={[styles.engineTag, { color: theme.primary }]}>
                    {ENGINE_LABELS[session.engineType]}
                  </Text>

                  <View
                    style={[
                      styles.divider,
                      { backgroundColor: theme.outlineVariant },
                    ]}
                  />

                  <View style={styles.metaGrid}>
                    <View style={styles.metaItem}>
                      <Clock color={theme.primary} size={16} />
                      <Text
                        style={[styles.metaValue, { color: theme.onSurface }]}>
                        {formatDurationLabel(session.durationSec)}
                      </Text>
                      <Text
                        style={[
                          styles.metaLabel,
                          { color: theme.onSurfaceVariant },
                        ]}>
                        Duration
                      </Text>
                    </View>

                    {hasDistance ? (
                      <View style={styles.metaItem}>
                        <Route color={pillar.color} size={16} />
                        <Text
                          style={[
                            styles.metaValue,
                            { color: theme.onSurface },
                          ]}>
                          {formatDistance(session.distanceMeters!, distanceUnit)}
                        </Text>
                        <Text
                          style={[
                            styles.metaLabel,
                            { color: theme.onSurfaceVariant },
                          ]}>
                          {paceLabel ? paceLabel : 'Distance'}
                        </Text>
                      </View>
                    ) : null}

                    {session.effort ? (
                      <View style={styles.metaItem}>
                        <Gauge color={pillar.color} size={16} />
                        <Text
                          style={[
                            styles.metaValue,
                            { color: theme.onSurface },
                          ]}>
                          {EFFORT_LABELS[session.effort]}
                        </Text>
                        <Text
                          style={[
                            styles.metaLabel,
                            { color: theme.onSurfaceVariant },
                          ]}>
                          Effort
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </SurfaceCard>

                {/* Exercise / Set Breakdown (Engine A & B) */}
                {groupedSets.length > 0 ? (
                  <View style={styles.sectionWrap}>
                    <Text
                      style={[styles.sectionTitle, { color: theme.onSurface }]}>
                      Logged Exercises
                    </Text>
                    {groupedSets.map((group, groupIdx) => {
                      const groupNote =
                        group.sets
                          .map((item) => item.note?.trim() ?? '')
                          .find((n) => n.length > 0) ?? '';
                      let workingCounter = 0;
                      return (
                      <SurfaceCard
                        key={`${group.name}-${groupIdx}`}
                        style={styles.exCard}>
                        <Text
                          style={[styles.exName, { color: theme.onSurface }]}>
                          {group.name}
                        </Text>
                        {groupNote ? (
                          <Text
                            style={[
                              styles.exNoteText,
                              { color: theme.onSurfaceVariant },
                            ]}>
                            {groupNote}
                          </Text>
                        ) : null}
                        {session.engineType === 'guided_timer' ? (
                          <View style={styles.guidedRow}>
                            <Text
                              style={[
                                styles.guidedMeta,
                                { color: theme.onSurfaceVariant },
                              ]}>
                              {group.sets[0]?.isCompleted
                                ? 'Completed'
                                : 'Skipped'}
                            </Text>
                            <Text
                              style={[
                                styles.guidedDur,
                                { color: pillar.color },
                              ]}>
                              {formatClockSec(
                                group.sets[0]?.durationSec ?? 0
                              )}
                            </Text>
                          </View>
                        ) : (
                          <>
                            <View style={styles.setHeaderRow}>
                              <Text
                                style={[
                                  styles.colSet,
                                  styles.setHeaderText,
                                  { color: theme.onSurfaceVariant },
                                ]}>
                                SET
                              </Text>
                              <Text
                                style={[
                                  styles.colVal,
                                  styles.setHeaderText,
                                  { color: theme.onSurfaceVariant },
                                ]}>
                                WEIGHT
                              </Text>
                              <Text
                                style={[
                                  styles.colVal,
                                  styles.setHeaderText,
                                  { color: theme.onSurfaceVariant },
                                ]}>
                                REPS
                              </Text>
                              <Text
                                style={[
                                  styles.colStatus,
                                  styles.setHeaderText,
                                  { color: theme.onSurfaceVariant },
                                ]}>
                                STATUS
                              </Text>
                            </View>
                            {group.sets.map((s) => {
                              const displaySetLabel = s.isWarmup
                                ? 'W'
                                : String(++workingCounter);
                              return (
                              <View
                                key={s.id}
                                style={[
                                  styles.setRow,
                                  { borderTopColor: theme.outlineVariant },
                                ]}>
                                <View style={styles.colSet}>
                                  {s.isWarmup ? (
                                    <View
                                      style={[
                                        styles.warmupBadge,
                                        {
                                          backgroundColor:
                                            'rgba(251, 191, 36, 0.18)',
                                          borderColor: '#D97706',
                                        },
                                      ]}>
                                      <Text
                                        style={[
                                          styles.warmupBadgeText,
                                          {
                                            color:
                                              settings.theme === 'light'
                                                ? '#B45309'
                                                : '#F59E0B',
                                          },
                                        ]}>
                                        W
                                      </Text>
                                    </View>
                                  ) : (
                                    <Text
                                      style={[
                                        styles.setTextMono,
                                        { color: theme.onSurface },
                                      ]}>
                                      {displaySetLabel}
                                    </Text>
                                  )}
                                </View>
                                <Text
                                  style={[
                                    styles.colVal,
                                    styles.setTextMono,
                                    { color: theme.onSurface },
                                  ]}>
                                  {s.weightKg !== null && s.weightKg > 0
                                    ? formatWeight(
                                        s.weightKg,
                                        settings.weightUnit
                                      )
                                    : 'BW'}
                                </Text>
                                <Text
                                  style={[
                                    styles.colVal,
                                    styles.setTextMono,
                                    { color: theme.onSurface },
                                  ]}>
                                  {s.reps !== null
                                    ? s.reps
                                    : s.durationSec !== null && s.durationSec > 0
                                      ? formatDurationLabel(s.durationSec)
                                      : '—'}
                                </Text>
                                <View style={styles.colStatusWrap}>
                                  {s.isPr ? (
                                    <View
                                      style={[
                                        styles.rowPrChip,
                                        { backgroundColor: theme.primary },
                                      ]}>
                                      <Trophy
                                        color={theme.onPrimary}
                                        size={10}
                                      />
                                      <Text
                                        style={[
                                          styles.rowPrText,
                                          { color: theme.onPrimary },
                                        ]}>
                                        PR
                                      </Text>
                                    </View>
                                  ) : (
                                    <Text
                                      style={[
                                        styles.statusLabel,
                                        {
                                          color: s.isCompleted
                                            ? theme.primary
                                            : theme.onSurfaceVariant,
                                        },
                                      ]}>
                                      {s.isCompleted ? 'Done' : 'Open'}
                                    </Text>
                                  )}
                                </View>
                              </View>
                              );
                            })}
                          </>
                        )}
                      </SurfaceCard>
                      );
                    })}
                  </View>
                ) : null}

                {/* Notes Card (includes Laps for Engine C) */}
                {session.notes.trim() ? (
                  <SurfaceCard style={styles.notesCard}>
                    <Text
                      style={[styles.sectionTitle, { color: theme.onSurface }]}>
                      Notes
                    </Text>
                    <Text
                      style={[
                        styles.notesBody,
                        { color: theme.onSurfaceVariant },
                      ]}>
                      {session.notes}
                    </Text>
                  </SurfaceCard>
                ) : null}

                {/* Secondary Actions Row */}
                <View style={styles.secondaryActionRow}>
                  {canSaveTemplate ? (
                    <Pressable
                      disabled={mutating}
                      onPress={() => void handleSaveAsTemplate()}
                      style={({ pressed }) => [
                        styles.secondaryBtn,
                        {
                          backgroundColor: theme.surfaceContainer,
                          borderColor: theme.outlineVariant,
                          opacity: pressed || mutating ? 0.72 : 1,
                        },
                      ]}>
                      <BookmarkPlus color={theme.primary} size={16} />
                      <Text
                        style={[
                          styles.secondaryBtnText,
                          { color: theme.onSurface },
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.85}>
                        Save as Template
                      </Text>
                    </Pressable>
                  ) : null}

                  <Pressable
                    disabled={mutating}
                    onPress={handleDelete}
                    style={({ pressed }) => [
                      styles.secondaryBtn,
                      {
                        borderColor: pillars.strength.color,
                        opacity: pressed || mutating ? 0.72 : 1,
                      },
                    ]}>
                    <Trash2 color={pillars.strength.color} size={16} />
                    <Text
                      style={[
                        styles.secondaryBtnText,
                        { color: pillars.strength.color },
                      ]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.85}>
                      Delete Session
                    </Text>
                  </Pressable>
                </View>
              </>
            )}
          </ScrollView>

          {/* Bottom Action Bar */}
          <View
            style={[
              styles.bottomBar,
              {
                backgroundColor: theme.surfaceContainer,
                borderTopColor: theme.outlineVariant,
                paddingBottom: Math.max(insets.bottom, Spacing.three),
              },
            ]}>
            {editing ? (
              <Pressable
                disabled={mutating}
                onPress={() => void handleSaveEdits()}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  {
                    backgroundColor: theme.primary,
                    opacity: pressed || mutating ? 0.72 : 1,
                  },
                ]}>
                <Text
                  style={[styles.primaryBtnText, { color: theme.onPrimary }]}>
                  {mutating ? 'Saving...' : 'Save Changes'}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                disabled={mutating}
                onPress={() => void handleRepeatPress()}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  styles.primaryBtnRow,
                  {
                    backgroundColor: theme.primary,
                    opacity: pressed || mutating ? 0.72 : 1,
                  },
                ]}>
                <RotateCcw color={theme.onPrimary} size={18} strokeWidth={2.3} />
                <Text
                  style={[styles.primaryBtnText, { color: theme.onPrimary }]}>
                  Repeat Workout
                </Text>
              </Pressable>
            )}
          </View>
        </KeyboardAvoidingView>
      )}

      <ConfirmModal
        visible={deleteConfirmVisible}
        title="Delete Workout Session?"
        message={
          session
            ? `Permanently remove "${session.title}" and its logged sets? This updates your streak and weekly balance.`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={confirmDeleteSession}
        onCancel={() => setDeleteConfirmVisible(false)}
      />

      <ConfirmModal
        visible={repeatConfirmVisible}
        title="Replace Active Workout?"
        message={
          session
            ? `Starting "${session.title}" will replace your current unfinished workout draft.`
            : ''
        }
        confirmLabel="Replace & Start"
        cancelLabel="Cancel"
        destructive
        onConfirm={() => void executeRepeatWorkout()}
        onCancel={() => setRepeatConfirmVisible(false)}
      />

      <ConfirmModal
        visible={savedTemplateTitle !== null}
        title="Saved to My Templates"
        message={
          savedTemplateTitle
            ? `"${savedTemplateTitle}" is now available under Activities → My Templates.`
            : ''
        }
        confirmLabel="View Templates"
        cancelLabel="Done"
        onConfirm={() => {
          setSavedTemplateTitle(null);
          router.push('/(tabs)/activities');
        }}
        onCancel={() => setSavedTemplateTitle(null)}
      />

      <ConfirmModal
        visible={discardEditConfirmVisible}
        title="Discard Unsaved Edits?"
        message="Your changes to this session haven't been saved yet."
        confirmLabel="Discard"
        cancelLabel="Keep Editing"
        destructive
        onConfirm={() => {
          setDiscardEditConfirmVisible(false);
          setEditing(false);
        }}
        onCancel={() => setDiscardEditConfirmVisible(false)}
      />

      <ConfirmModal
        visible={noticeModal !== null}
        title={noticeModal?.title ?? ''}
        message={noticeModal?.message ?? ''}
        confirmLabel="OK"
        cancelLabel={null}
        onConfirm={() => {
          const done = noticeModal?.onDone;
          setNoticeModal(null);
          done?.();
        }}
        onCancel={() => {
          const done = noticeModal?.onDone;
          setNoticeModal(null);
          done?.();
        }}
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
    justifyContent: 'space-between',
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
  topBarTitle: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.titleSm,
  },
  topSpacer: {
    width: TouchTargets.minTap,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.two,
  },
  errorCard: {
    width: '100%',
    gap: Spacing.two,
  },
  errorTitle: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.headlineMd,
  },
  stateText: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
  },
  scrollContent: {
    padding: Spacing.three,
    gap: Spacing.three,
    paddingBottom: Spacing.five,
  },
  heroCard: {
    gap: Spacing.two,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  pillarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radii.full,
  },
  pillarDot: {
    width: 8,
    height: 8,
    borderRadius: Radii.full,
  },
  pillarPillText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelMd,
  },
  prBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  prBadgeText: {
    fontFamily: Fonts.monoBold,
    fontSize: 11,
  },
  sessionTitle: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.displayLg,
    lineHeight: 32,
  },
  dateText: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
  engineTag: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelMd,
  },
  divider: {
    height: 1,
    marginVertical: Spacing.one,
  },
  metaGrid: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  metaItem: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  metaValue: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.titleMd,
  },
  metaLabel: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
  sectionWrap: {
    gap: Spacing.two,
  },
  sectionTitle: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.headlineMd,
  },
  exCard: {
    gap: Spacing.two,
  },
  exName: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  exNoteText: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    lineHeight: 18,
    marginTop: -2,
  },
  warmupBadge: {
    width: 26,
    height: 24,
    borderRadius: Radii.default,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  warmupBadgeText: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.labelMd,
  },
  guidedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  guidedMeta: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
  guidedDur: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.bodyMd,
  },
  setHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 2,
  },
  setHeaderText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Spacing.two,
    borderTopWidth: 1,
  },
  colSet: {
    width: 40,
  },
  colVal: {
    flex: 1,
  },
  colStatus: {
    width: 60,
    textAlign: 'right',
  },
  colStatusWrap: {
    width: 60,
    alignItems: 'flex-end',
  },
  setTextMono: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.bodyMd,
  },
  rowPrChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  rowPrText: {
    fontFamily: Fonts.monoBold,
    fontSize: 10,
  },
  statusLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  notesCard: {
    gap: Spacing.two,
  },
  notesBody: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    lineHeight: 21,
  },
  editCard: {
    gap: Spacing.three,
  },
  editRow: {
    flexDirection: 'row',
    gap: Spacing.two + 4,
  },
  editCol: {
    flex: 1,
    gap: Spacing.one + 2,
  },
  fieldGroup: {
    gap: Spacing.one + 2,
  },
  fieldLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleSm,
  },
  textInput: {
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
  },
  monoInput: {
    fontFamily: Fonts.monoBold,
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
    minHeight: 112,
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
  primaryBtn: {
    minHeight: TouchTargets.primaryCtaHeight,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  primaryBtnText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  secondaryActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: Spacing.one,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryBtnText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleSm,
  },
  editSetsHint: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    marginTop: -4,
    marginBottom: 4,
  },
  colInputWrap: {
    flex: 1,
    paddingHorizontal: 4,
  },
  setEditInput: {
    minHeight: 38,
    borderRadius: Radii.default,
    borderWidth: 1,
    textAlign: 'center',
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.monoMd,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  statusToggleBtn: {
    minWidth: 56,
    minHeight: 34,
    paddingHorizontal: 8,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusToggleText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelSm,
  },
});
