import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Copy, Pencil, Play, Trash2 } from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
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
  deleteCustomProgram,
  getProgramWithItems,
} from '@/db/programRepo';
import { getActiveDraft } from '@/db/sessionRepo';
import { usePillarColors, useTheme } from '@/hooks/use-theme';
import { formatWorkDuration } from '@/services/unitConverter';
import { useWorkoutStore } from '@/store/workoutStore';
import {
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  type EngineType,
  type ProgramWithItems,
} from '@/types/workout';

const ENGINE_LABELS: Record<EngineType, string> = {
  set_rep: 'Set & Rep Tracker',
  guided_timer: 'Guided Timer',
  session_log: 'Session Logger',
};

export default function ProgramPreviewScreen() {
  const theme = useTheme();
  const pillars = usePillarColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { settings } = useSettings();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const programId = Array.isArray(params.id) ? params.id[0] : params.id;

  const [program, setProgram] = useState<ProgramWithItems | null>(null);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [mutating, setMutating] = useState(false);
  const [demoInfo, setDemoInfo] = useState<ExerciseDemoInfo | null>(null);
  const startLockRef = useRef(false);
  const saveCopyLockRef = useRef(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    cancelLabel?: string;
    destructive?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const loading = Boolean(programId) && loadedId !== programId;

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void reloadTick;

      if (!programId) {
        return () => {
          active = false;
        };
      }

      getProgramWithItems(programId)
        .then((loaded) => {
          if (!active) {
            return;
          }
          setLoadedId(programId);
          if (!loaded) {
            setProgram(null);
            setLoadError('This routine could not be found.');
          } else {
            setProgram(loaded);
            setLoadError(null);
          }
        })
        .catch((err) => {
          if (!active) {
            return;
          }
          setLoadedId(programId);
          setProgram(null);
          setLoadError(err instanceof Error ? err.message : 'Unable to load routine.');
        });

      return () => {
        active = false;
      };
    }, [programId, reloadTick])
  );

  const effectiveError = !programId ? 'Missing routine ID.' : loadError;

  const handleSaveCopy = useCallback(async () => {
    if (!program || mutating || saveCopyLockRef.current) {
      return;
    }
    if (program.items.length === 0) {
      Alert.alert(
        'Cannot Copy Empty Routine',
        'Custom templates require at least one exercise or movement.'
      );
      return;
    }

    saveCopyLockRef.current = true;
    setMutating(true);
    try {
      const baseTitle = program.title.replace(/ \(Custom\)$/i, '');
      const created = await createCustomProgram({
        title: `${baseTitle} (Custom)`,
        description: program.description,
        category9: program.category9,
        pillar4: program.pillar4,
        engineType: program.engineType,
        durationMin: program.durationMin,
        difficulty: program.difficulty,
        equipment: program.equipment,
        items: program.items.map((item) => ({
          exerciseId: item.exerciseId,
          targetSets: item.targetSets,
          targetReps: item.targetReps,
          workSec: item.workSec,
          restSec: item.restSec,
          notes: item.notes,
        })),
      });

      setConfirmState({
        title: 'Saved to My Templates',
        message: `"${created.title}" is now saved under My Templates. Open it in the editor to customize sets, reps, timers, or moves.`,
        confirmLabel: 'Edit Copy',
        cancelLabel: 'Later',
        onConfirm: () => {
          setConfirmState(null);
          router.replace({
            pathname: '/builder',
            params: { editId: created.id, fromCopy: '1' },
          });
        },
      });
    } catch (err) {
      Alert.alert(
        'Could Not Save Copy',
        err instanceof Error ? err.message : 'Failed to create custom template.'
      );
    } finally {
      saveCopyLockRef.current = false;
      setMutating(false);
    }
  }, [program, mutating, router]);

  const handleDeleteCustom = useCallback(() => {
    if (!program || !program.isCustom || mutating) {
      return;
    }
    setConfirmState({
      title: 'Delete Template?',
      message: `Delete "${program.title}" from My Templates? Existing workout history stays intact.`,
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      destructive: true,
      onConfirm: () => {
        setConfirmState(null);
        setMutating(true);
        void deleteCustomProgram(program.id)
          .then(() => {
            router.back();
          })
          .catch((err) => {
            Alert.alert(
              'Could Not Delete',
              err instanceof Error ? err.message : 'Failed to delete template.'
            );
            setMutating(false);
          });
      },
    });
  }, [program, mutating, router]);

  const launchProgramWorkout = useCallback(
    async (targetRoute: '/workout/strength' | '/workout/timer' | '/workout/session') => {
      if (!program || mutating) {
        return;
      }
      setMutating(true);
      try {
        await useWorkoutStore
          .getState()
          .startFromProgram(program, settings.defaultRestSec);
        router.push(targetRoute);
      } catch (err) {
        Alert.alert(
          'Could Not Start Workout',
          err instanceof Error ? err.message : 'Unable to start workout.'
        );
      } finally {
        setMutating(false);
      }
    },
    [program, mutating, settings.defaultRestSec, router]
  );

  const handleStartWorkout = useCallback(async () => {
    if (!program || mutating || startLockRef.current) {
      return;
    }
    startLockRef.current = true;
    try {
      const targetRoute: '/workout/strength' | '/workout/timer' | '/workout/session' =
        program.engineType === 'set_rep'
          ? '/workout/strength'
          : program.engineType === 'guided_timer'
            ? '/workout/timer'
            : '/workout/session';
      const existing =
        useWorkoutStore.getState().draft ?? (await getActiveDraft().catch(() => null));
      if (existing) {
        setConfirmState({
          title: 'Replace Unfinished Workout?',
          message:
            'You already have an unfinished workout draft saved. Starting this routine will replace it.',
          confirmLabel: 'Start New',
          cancelLabel: 'Cancel',
          destructive: true,
          onConfirm: () => {
            setConfirmState(null);
            void launchProgramWorkout(targetRoute);
          },
        });
        return;
      }
      await launchProgramWorkout(targetRoute);
    } finally {
      startLockRef.current = false;
    }
  }, [program, mutating, launchProgramWorkout]);

  const pillar = program ? pillars[program.pillar4] : pillars.mobility;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.surface }]} edges={['top']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Go Back"
          style={({ pressed }) => [
            styles.backBtn,
            {
              backgroundColor: theme.surfaceContainer,
              borderColor: theme.outlineVariant,
              opacity: pressed ? 0.8 : 1,
            },
          ]}>
          <ArrowLeft color={theme.onSurface} size={20} />
        </Pressable>

        <Text style={[styles.topBarLabel, { color: theme.onSurfaceVariant }]}>
          Program Preview
        </Text>

        <View style={styles.topBarRight}>
          {program?.isCustom ? (
            <Pressable
              disabled={mutating}
              hitSlop={6}
              onPress={() =>
                router.push({ pathname: '/builder', params: { editId: program.id } })
              }
              accessibilityLabel="Edit Template"
              style={({ pressed }) => [
                styles.editTopBtn,
                {
                  backgroundColor: theme.surfaceContainer,
                  borderColor: theme.primary,
                  opacity: pressed || mutating ? 0.72 : 1,
                },
              ]}>
              <Pencil color={theme.primary} size={14} />
              <Text style={[styles.editTopBtnText, { color: theme.primary }]}>
                Edit
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={theme.primary} size="large" />
          <Text style={[styles.stateText, { color: theme.onSurfaceVariant }]}>
            Loading routine...
          </Text>
        </View>
      ) : effectiveError || !program ? (
        <View style={styles.errorWrap}>
          <SurfaceCard>
            <Text style={[styles.errorTitle, { color: pillars.strength.color }]}>
              Unable to Open Routine
            </Text>
            <Text style={[styles.description, { color: theme.onSurfaceVariant }]}>
              {effectiveError ?? 'Routine details unavailable.'}
            </Text>
            <View style={styles.errorBtnRow}>
              <Pressable
                onPress={() => {
                  setLoadedId(null);
                  setLoadError(null);
                  setReloadTick((t) => t + 1);
                }}
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  {
                    borderColor: theme.outline,
                    backgroundColor: theme.surfaceContainerHigh,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}>
                <Text style={[styles.secondaryBtnText, { color: theme.onSurface }]}>Retry</Text>
              </Pressable>
              <Pressable
                onPress={() => router.back()}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: theme.primary, opacity: pressed ? 0.88 : 1 },
                ]}>
                <Text style={[styles.primaryBtnText, { color: theme.onPrimary }]}>Go Back</Text>
              </Pressable>
            </View>
          </SurfaceCard>
        </View>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            {/* Hero Overview */}
            <SurfaceCard>
              <View style={styles.badgeRow}>
                <View style={styles.heroBadgeGroup}>
                  <View style={[styles.badge, { backgroundColor: pillar.container }]}>
                    <View style={[styles.dot, { backgroundColor: pillar.color }]} />
                    <Text style={[styles.badgeText, { color: pillar.onContainer }]}>
                      {CATEGORY_LABELS[program.category9]}
                    </Text>
                  </View>
                  {program.isCustom ? (
                    <View
                      style={[
                        styles.customPill,
                        { backgroundColor: theme.primaryContainer },
                      ]}>
                      <Text
                        style={[
                          styles.customPillText,
                          { color: theme.onPrimaryContainer },
                        ]}>
                        Custom
                      </Text>
                    </View>
                  ) : null}
                </View>
                <View
                  style={[
                    styles.metaChip,
                    { backgroundColor: theme.surfaceContainerHigh },
                  ]}>
                  <Text style={[styles.metaChipText, { color: theme.onSurface }]}>
                    {program.durationMin}m
                  </Text>
                </View>
              </View>

              <Text style={[styles.title, { color: theme.onSurface }]}>{program.title}</Text>
              <Text style={[styles.description, { color: theme.onSurfaceVariant }]}>
                {program.description}
              </Text>

              <View
                style={[styles.divider, { backgroundColor: theme.outlineVariant }]}
              />

              <Text style={[styles.metaLine, { color: theme.onSurfaceVariant }]}>
                {DIFFICULTY_LABELS[program.difficulty]} • {program.equipment}
              </Text>
              <Text style={[styles.engineLine, { color: theme.primary }]}>
                {ENGINE_LABELS[program.engineType]}
              </Text>
            </SurfaceCard>

            {/* Exercise / Step Breakdown */}
            <View style={styles.listHeader}>
              <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>
                Exercise Breakdown
              </Text>
              <Text style={[styles.sectionCount, { color: theme.onSurfaceVariant }]}>
                {program.items.length} {program.items.length === 1 ? 'step' : 'steps'}
              </Text>
            </View>

            {program.items.length > 0 ? (
              <View style={styles.itemList}>
                {program.items.map((item, idx) => {
                  const isSetRep = program.engineType === 'set_rep';
                  const rx = isSetRep
                    ? `${item.targetSets} × ${item.targetReps} reps`
                    : item.workSec > 0
                      ? formatWorkDuration(item.workSec)
                      : `${item.targetSets} ${item.targetSets === 1 ? 'round' : 'rounds'}`;
                  const restSuffix = item.restSec > 0 ? ` • ${item.restSec}s rest` : '';

                  return (
                    <SurfaceCard key={item.id} style={styles.itemCard}>
                      <View style={styles.itemTitleRow}>
                        <Text style={[styles.itemIndex, { color: theme.primary }]}>
                          {String(idx + 1).padStart(2, '0')}
                        </Text>
                        <Text style={[styles.itemTitle, { color: theme.onSurface }]}>
                          {item.exerciseName}
                        </Text>
                        <ExerciseThumbnail
                          exerciseId={item.exerciseId}
                          width={76}
                          showExpandHint
                          onPress={() =>
                            setDemoInfo({
                              exerciseId: item.exerciseId,
                              name: item.exerciseName,
                              equipment: item.equipment,
                              formCue: item.formCue,
                              note: item.notes || undefined,
                            })
                          }
                        />
                      </View>
                      <Text style={[styles.itemRx, { color: theme.onSurface }]}>
                        {rx}
                        {restSuffix}
                      </Text>
                      {item.notes ? (
                        <Text style={[styles.itemNotes, { color: theme.primary }]}>
                          Note: {item.notes}
                        </Text>
                      ) : null}
                      {item.formCue ? (
                        <Text style={[styles.itemCue, { color: theme.onSurfaceVariant }]}>
                          {item.formCue}
                        </Text>
                      ) : null}
                    </SurfaceCard>
                  );
                })}
              </View>
            ) : (
              <SurfaceCard>
                <Text style={[styles.description, { color: theme.onSurfaceVariant }]}>
                  Open-ended workout — track time, distance, and perceived effort directly.
                </Text>
              </SurfaceCard>
            )}
          </ScrollView>

          {/* Sticky Bottom Action Bar */}
          <View
            style={[
              styles.bottomBar,
              {
                backgroundColor: theme.surfaceContainer,
                borderTopColor: theme.outlineVariant,
                paddingBottom: Math.max(Spacing.three, insets.bottom + 8),
              },
            ]}>
            {program.isCustom ? (
              <Pressable
                disabled={mutating}
                onPress={handleDeleteCustom}
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  {
                    borderColor: pillars.strength.color,
                    backgroundColor: theme.surface,
                    opacity: pressed || mutating ? 0.7 : 1,
                  },
                ]}>
                <Trash2 color={pillars.strength.color} size={16} />
                <Text style={[styles.secondaryBtnText, { color: pillars.strength.color }]}>
                  Delete
                </Text>
              </Pressable>
            ) : (
              <Pressable
                disabled={mutating}
                onPress={() => void handleSaveCopy()}
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  {
                    borderColor: theme.outlineVariant,
                    backgroundColor: theme.surfaceContainerHigh,
                    opacity: pressed || mutating ? 0.7 : 1,
                  },
                ]}>
                <Copy color={theme.onSurface} size={16} />
                <Text style={[styles.secondaryBtnText, { color: theme.onSurface }]}>
                  Save Copy
                </Text>
              </Pressable>
            )}

            <Pressable
              disabled={mutating}
              onPress={() => void handleStartWorkout()}
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: theme.primary, opacity: pressed || mutating ? 0.88 : 1 },
              ]}>
              <Play color={theme.onPrimary} size={18} fill={theme.onPrimary} />
              <Text style={[styles.primaryBtnText, { color: theme.onPrimary }]}>
                Start Workout
              </Text>
            </Pressable>
          </View>
        </>
      )}

      <ConfirmModal
        visible={confirmState !== null}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        cancelLabel={confirmState?.cancelLabel}
        destructive={confirmState?.destructive}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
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
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: Spacing.two,
    gap: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.titleSm,
  },
  topBarRight: {
    minWidth: 44,
    alignItems: 'flex-end',
  },
  heroBadgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  editTopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  editTopBtnText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelMd,
  },
  customPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  customPillText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelSm,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  stateText: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
  },
  errorWrap: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.four,
  },
  errorTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  errorBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  scrollContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.five,
    gap: Spacing.three,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: Radii.full,
  },
  badgeText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelSm,
  },
  metaChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  metaChipText: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelSm,
  },
  title: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.displayLg,
    lineHeight: 34,
  },
  description: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    marginVertical: 2,
  },
  metaLine: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodySm,
  },
  engineLine: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelSm,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  sectionCount: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelMd,
  },
  itemList: {
    gap: 10,
  },
  itemCard: {
    gap: 5,
  },
  itemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemIndex: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.labelMd,
  },
  itemTitle: {
    flex: 1,
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleSm,
  },
  itemRx: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelMd,
  },
  itemNotes: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodySm,
  },
  itemCue: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    lineHeight: 18,
  },
  bottomBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: TouchTargets.primaryCtaHeight,
    borderRadius: Radii.full,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  secondaryBtnText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelLg,
  },
  primaryBtn: {
    flex: 1.3,
    minHeight: TouchTargets.primaryCtaHeight,
    borderRadius: Radii.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
  },
  primaryBtnText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelLg,
  },
});
