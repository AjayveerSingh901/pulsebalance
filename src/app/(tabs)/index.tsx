import { useFocusEffect, useRouter } from 'expo-router';
import { Play, RotateCcw, Settings, Sparkles, Trash2 } from 'lucide-react-native';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { RoutinePreviewModal } from '@/components/home/routine-preview-modal';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { ScreenContainer } from '@/components/ui/screen-container';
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
  type PillarKey,
} from '@/constants/theme';
import { useSettings } from '@/context/settings-context';
import { getProgramWithItems, listPrograms } from '@/db/programRepo';
import { getActiveDraft, listSessions } from '@/db/sessionRepo';
import { usePillarColors, useTheme } from '@/hooks/use-theme';
import {
  calculateWeeklyBalance,
  calculateWeeklyStreak,
} from '@/services/streakService';
import { getFirstName } from '@/services/profileService';
import {
  suggestWorkout,
  type EnergyLevel,
  type SuggestionTimeTarget,
} from '@/services/suggestionEngine';
import { formatDurationLabel } from '@/services/unitConverter';
import { formatActiveDraftSummary, useWorkoutStore } from '@/store/workoutStore';
import {
  CATEGORY_LABELS,
  type ActiveDraft,
  type Program,
  type ProgramWithItems,
  type WorkoutSession,
} from '@/types/workout';

const PILLAR_ORDER: PillarKey[] = ['strength', 'cardio', 'mobility', 'sports'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

type TimeOptionValue = '10' | '25' | '45';

const TIME_OPTIONS: SegmentedOption<TimeOptionValue>[] = [
  { value: '10', label: '10m' },
  { value: '25', label: '25m' },
  { value: '45', label: '45m' },
];

const ENERGY_OPTIONS: SegmentedOption<EnergyLevel>[] = [
  { value: 'high', label: 'High' },
  { value: 'normal', label: 'Normal' },
  { value: 'tired', label: 'Tired' },
];

function formatTodayLabel(ms: number): string {
  const d = new Date(ms);
  return `${WEEKDAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export default function HomeScreen() {
  const theme = useTheme();
  const pillars = usePillarColors();
  const router = useRouter();
  const { settings } = useSettings();

  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [activeDraft, setActiveDraft] = useState<ActiveDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [timeFilter, setTimeFilter] = useState<TimeOptionValue>('25');
  const [energyFilter, setEnergyFilter] = useState<EnergyLevel>('normal');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    cancelLabel?: string | null;
    destructive?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const [previewProgram, setPreviewProgram] = useState<Program | null>(null);
  const [previewDetails, setPreviewDetails] = useState<ProgramWithItems | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewStarting, setPreviewStarting] = useState(false);
  const previewReqRef = useRef(0);
  const previewLaunchLockRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void reloadTick;

      Promise.all([listSessions(), listPrograms(), getActiveDraft()])
        .then(([loadedSessions, loadedPrograms, draft]) => {
          if (!active) {
            return;
          }
          setNowMs(Date.now());
          setSessions(loadedSessions);
          setPrograms(loadedPrograms);
          setActiveDraft(draft);
          setLoadError(null);
          setLoading(false);
        })
        .catch((err) => {
          if (!active) {
            return;
          }
          setLoadError(
            err instanceof Error ? err.message : 'Unable to load dashboard data.'
          );
          setLoading(false);
        });

      return () => {
        active = false;
      };
    }, [reloadTick])
  );

  const todayLabel = useMemo(() => formatTodayLabel(nowMs), [nowMs]);

  const streak = useMemo(
    () => calculateWeeklyStreak(sessions, settings.weeklyGoal, nowMs),
    [sessions, settings.weeklyGoal, nowMs]
  );

  const balance = useMemo(
    () => calculateWeeklyBalance(sessions, settings.weeklyGoal, nowMs),
    [sessions, settings.weeklyGoal, nowMs]
  );

  const suggestion = useMemo(
    () =>
      suggestWorkout(programs, sessions, {
        favoriteCategories: settings.favoriteCategories,
        timeTargetMin: Number(timeFilter) as SuggestionTimeTarget,
        energy: energyFilter,
        nowMs,
      }),
    [programs, sessions, settings.favoriteCategories, timeFilter, energyFilter, nowMs]
  );

  const openRoutinePreview = useCallback((program: Program) => {
    const reqId = previewReqRef.current + 1;
    previewReqRef.current = reqId;
    setPreviewProgram(program);
    setPreviewDetails(null);
    setPreviewError(null);
    setPreviewLoading(true);

    getProgramWithItems(program.id)
      .then((full) => {
        if (previewReqRef.current !== reqId) {
          return;
        }
        setPreviewDetails(full);
        setPreviewLoading(false);
      })
      .catch((err) => {
        if (previewReqRef.current !== reqId) {
          return;
        }
        setPreviewError(
          err instanceof Error ? err.message : 'Could not load exercise breakdown.'
        );
        setPreviewLoading(false);
      });
  }, []);

  const closeRoutinePreview = useCallback(() => {
    previewReqRef.current += 1;
    setPreviewProgram(null);
    setPreviewDetails(null);
    setPreviewError(null);
    setPreviewLoading(false);
    setPreviewStarting(false);
  }, []);

  const launchPreviewWorkout = useCallback(
    async (fullProgram: ProgramWithItems) => {
      const targetRoute: '/workout/strength' | '/workout/timer' | '/workout/session' =
        fullProgram.engineType === 'set_rep'
          ? '/workout/strength'
          : fullProgram.engineType === 'guided_timer'
            ? '/workout/timer'
            : '/workout/session';
      setPreviewStarting(true);
      try {
        await useWorkoutStore
          .getState()
          .startFromProgram(fullProgram, settings.defaultRestSec);
        closeRoutinePreview();
        router.push(targetRoute);
      } catch (err) {
        setPreviewStarting(false);
        Alert.alert(
          'Could Not Start Workout',
          err instanceof Error ? err.message : 'Unable to start workout.'
        );
      }
    },
    [settings.defaultRestSec, closeRoutinePreview, router]
  );

  const handleStartPreviewWorkout = useCallback(async () => {
    if (!previewDetails || previewLaunchLockRef.current) {
      return;
    }
    previewLaunchLockRef.current = true;
    try {
      const existing =
        useWorkoutStore.getState().draft ?? (await getActiveDraft().catch(() => null));
      if (existing) {
        const captured = previewDetails;
        closeRoutinePreview();
        setConfirmState({
          title: 'Replace Unfinished Workout?',
          message:
            'You already have an unfinished workout draft saved. Starting this routine will replace it.',
          confirmLabel: 'Start New',
          cancelLabel: 'Cancel',
          destructive: true,
          onConfirm: () => {
            setConfirmState(null);
            void launchPreviewWorkout(captured);
          },
        });
        return;
      }
      await launchPreviewWorkout(previewDetails);
    } finally {
      previewLaunchLockRef.current = false;
    }
  }, [previewDetails, launchPreviewWorkout, closeRoutinePreview]);

  const draftSummary = useMemo(
    () => (activeDraft ? formatActiveDraftSummary(activeDraft) : null),
    [activeDraft]
  );

  const handleDiscardDraft = useCallback(() => {
    if (!activeDraft || !draftSummary) {
      return;
    }
    setConfirmState({
      title: 'Discard Unfinished Workout?',
      message: `Remove the saved draft for "${draftSummary.title}"? This cannot be undone.`,
      confirmLabel: 'Discard',
      cancelLabel: 'Keep',
      destructive: true,
      onConfirm: () => {
        setConfirmState(null);
        void useWorkoutStore
          .getState()
          .discardDraft()
          .then(() => setActiveDraft(null))
          .catch(() => {
            Alert.alert(
              'Could Not Discard',
              'Please try discarding the unfinished draft again.'
            );
          });
      },
    });
  }, [activeDraft, draftSummary]);

  const handleResumeDraft = useCallback(() => {
    if (!activeDraft) {
      return;
    }
    const restored = useWorkoutStore.getState().hydrateFromDraft(activeDraft);
    if (!restored) {
      setConfirmState({
        title: 'Corrupted Workout Draft',
        message: 'This saved draft could not be restored cleanly. Would you like to clear it?',
        confirmLabel: 'Clear Draft',
        cancelLabel: 'Cancel',
        destructive: true,
        onConfirm: () => {
          setConfirmState(null);
          void useWorkoutStore
            .getState()
            .discardDraft()
            .then(() => setActiveDraft(null))
            .catch(() => {});
        },
      });
      return;
    }
    if (restored.engineType === 'set_rep') {
      router.push('/workout/strength');
      return;
    }
    if (restored.engineType === 'guided_timer') {
      router.push('/workout/timer');
      return;
    }
    router.push('/workout/session');
  }, [activeDraft, router]);

  const primarySuggestion = suggestion.primary;
  const suggestedProgram = primarySuggestion?.program ?? null;
  const suggestedPillar = suggestedProgram
    ? pillars[suggestedProgram.pillar4]
    : pillars.mobility;
  const neededPillarLabel = pillars[balance.neededPillar].label;
  const goalPillLabel =
    streak.streakWeeks > 0
      ? `${streak.activeDaysThisWeek}/${streak.weeklyGoal} Days • ${streak.streakWeeks}w`
      : `${streak.activeDaysThisWeek}/${streak.weeklyGoal} Days`;

  const firstName = useMemo(
    () => getFirstName(settings.displayName),
    [settings.displayName]
  );

  return (
    <ScreenContainer>
      {/* Header & Weekly Goal Pill */}
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text
            style={[styles.greeting, { color: theme.onSurface }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}>
            {firstName ? `Ready to move, ${firstName}` : 'Ready to move'}
          </Text>
          <Text style={[styles.subGreeting, { color: theme.onSurfaceVariant }]}>
            {todayLabel} • Offline
          </Text>
        </View>
        <View style={styles.headerRight}>
          <Pressable
            onPress={() => router.push('/(tabs)/progress')}
            accessibilityLabel="View Weekly Streak Progress"
            style={({ pressed }) => [
              styles.streakPill,
              {
                backgroundColor: theme.primaryContainer,
                borderColor: theme.outlineVariant,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <Text
              style={[styles.streakText, { color: theme.onPrimaryContainer }]}
              numberOfLines={1}>
              {goalPillLabel}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/settings')}
            accessibilityLabel="Open Settings"
            style={({ pressed }) => [
              styles.gearBtn,
              {
                backgroundColor: theme.surfaceContainer,
                borderColor: theme.outlineVariant,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <Settings color={theme.onSurface} size={18} />
          </Pressable>
        </View>
      </View>

      {/* Error Recovery Card */}
      {loadError ? (
        <SurfaceCard>
          <Text style={[styles.cardTitle, { color: pillars.strength.color }]}>
            Dashboard Sync Issue
          </Text>
          <Text style={[styles.cardSubtitle, { color: theme.onSurfaceVariant }]}>
            {loadError}
          </Text>
          <Pressable
            onPress={() => setReloadTick((n) => n + 1)}
            style={({ pressed }) => [
              styles.inlineActionBtn,
              {
                borderColor: theme.outline,
                backgroundColor: theme.surfaceContainerHigh,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <Text style={[styles.secondaryBtnText, { color: theme.onSurface }]}>Retry</Text>
          </Pressable>
        </SurfaceCard>
      ) : null}

      {/* Conditional Recovery Banner */}
      {activeDraft && draftSummary ? (
        <SurfaceCard style={{ borderColor: theme.primary }}>
          <View style={styles.recoveryTop}>
            <View style={styles.recoveryInfo}>
              <Text style={[styles.aiTagText, { color: theme.primary }]}>
                UNFINISHED WORKOUT
              </Text>
              <Text style={[styles.cardTitle, { color: theme.onSurface }]}>
                {draftSummary.title}
              </Text>
              <Text style={[styles.cardSubtitle, { color: theme.onSurfaceVariant }]}>
                {draftSummary.progressLabel}
              </Text>
            </View>
          </View>
          <View style={styles.quickRow}>
            <Pressable
              onPress={handleResumeDraft}
              style={({ pressed }) => [
                styles.recoveryPrimaryBtn,
                { backgroundColor: theme.primary, opacity: pressed ? 0.88 : 1 },
              ]}>
              <RotateCcw color={theme.onPrimary} size={16} />
              <Text style={[styles.primaryBtnText, { color: theme.onPrimary }]}>
                Resume
              </Text>
            </Pressable>
            <Pressable
              onPress={handleDiscardDraft}
              style={({ pressed }) => [
                styles.recoveryDiscardBtn,
                {
                  borderColor: theme.outlineVariant,
                  backgroundColor: theme.surfaceContainerHigh,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}>
              <Trash2 color={theme.onSurfaceVariant} size={16} />
              <Text style={[styles.secondaryBtnText, { color: theme.onSurfaceVariant }]}>
                Discard
              </Text>
            </Pressable>
          </View>
        </SurfaceCard>
      ) : null}

      {/* Card 1: Weekly Activity Balance */}
      <SurfaceCard>
        <View style={styles.cardHeaderRow}>
          <Text
            style={[styles.cardTitle, { color: theme.onSurface, flexShrink: 1 }]}
            numberOfLines={1}>
            This Week (Mon–Sun)
          </Text>
          <View
            style={[
              styles.countChip,
              { backgroundColor: theme.surfaceContainerHigh },
            ]}>
            <Text style={[styles.countChipText, { color: theme.onSurfaceVariant }]}>
              {balance.totalSessionsThisWeek}{' '}
              {balance.totalSessionsThisWeek === 1 ? 'session' : 'sessions'} •{' '}
              {formatDurationLabel(balance.totalMinutesThisWeek * 60)}
            </Text>
          </View>
        </View>

        <Text style={[styles.cardSubtitle, { color: theme.onSurfaceVariant }]}>
          {balance.totalSessionsThisWeek === 0
            ? 'Every activity counts — log your first session to build weekly balance.'
            : `${neededPillarLabel} is lowest this week — 1 session keeps your week balanced.`}
        </Text>

        <View style={styles.pillarGrid}>
          {PILLAR_ORDER.map((key) => {
            const pillar = pillars[key];
            const stats = balance.pillars[key];
            const widthPercent =
              stats.sessionCount === 0
                ? '6%'
                : (`${Math.max(14, Math.round(stats.fillRatio * 100))}%` as const);

            return (
              <View key={key} style={styles.pillarItem}>
                <View style={styles.pillarTopRow}>
                  <View style={styles.pillarLabelRow}>
                    <View style={[styles.pillarDot, { backgroundColor: pillar.color }]} />
                    <Text style={[styles.pillarName, { color: theme.onSurface }]}>
                      {pillar.label} ({stats.sessionCount})
                    </Text>
                  </View>
                  <Text style={[styles.pillarMinutes, { color: theme.onSurfaceVariant }]}>
                    {stats.totalMinutes > 0 ? `${stats.totalMinutes}m` : '—'}
                  </Text>
                </View>
                <View style={[styles.barTrack, { backgroundColor: theme.surfaceContainerHigh }]}>
                  <View
                    style={[
                      styles.barFill,
                      { backgroundColor: pillar.color, width: widthPercent },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </SurfaceCard>

      {/* Mood & Time Quick Filters */}
      <SurfaceCard>
        <View style={styles.filterBlock}>
          <Text style={[styles.filterLabel, { color: theme.onSurfaceVariant }]}>
            Time Available
          </Text>
          <SegmentedControl
            options={TIME_OPTIONS}
            value={timeFilter}
            onChange={setTimeFilter}
            labelFont="mono"
          />
        </View>
        <View style={styles.filterBlock}>
          <Text style={[styles.filterLabel, { color: theme.onSurfaceVariant }]}>
            Energy Today
          </Text>
          <SegmentedControl
            options={ENERGY_OPTIONS}
            value={energyFilter}
            onChange={setEnergyFilter}
            labelFont="body"
          />
        </View>
      </SurfaceCard>

      {/* Card 2: Suggested for Today */}
      <SurfaceCard>
        {loading ? (
          <Text style={[styles.cardSubtitle, { color: theme.onSurfaceVariant }]}>
            Preparing your offline daily recommendation...
          </Text>
        ) : suggestedProgram && primarySuggestion ? (
          <>
            <View style={styles.badgeRow}>
              <View style={styles.badgeLeft}>
                <View
                  style={[styles.badge, { backgroundColor: suggestedPillar.container }]}>
                  <View
                    style={[styles.pillarDot, { backgroundColor: suggestedPillar.color }]}
                  />
                  <Text style={[styles.badgeText, { color: suggestedPillar.onContainer }]}>
                    {CATEGORY_LABELS[suggestedProgram.category9]}
                  </Text>
                </View>
                <View
                  style={[
                    styles.durationChip,
                    { backgroundColor: theme.surfaceContainerHigh },
                  ]}>
                  <Text style={[styles.durationText, { color: theme.onSurface }]}>
                    {suggestedProgram.durationMin}m
                  </Text>
                </View>
              </View>
              <View style={styles.aiTag}>
                <Sparkles color={theme.primary} size={14} />
                <Text style={[styles.aiTagText, { color: theme.primary }]}>Suggested</Text>
              </View>
            </View>

            <Text style={[styles.heroCardTitle, { color: theme.onSurface }]}>
              {suggestedProgram.title}
            </Text>
            <Text style={[styles.cardSubtitle, { color: theme.onSurfaceVariant }]}>
              {primarySuggestion.reason}
            </Text>

            <Pressable
              onPress={() => openRoutinePreview(suggestedProgram)}
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: theme.primary, opacity: pressed ? 0.88 : 1 },
              ]}>
              <Play color={theme.onPrimary} size={18} fill={theme.onPrimary} />
              <Text style={[styles.primaryBtnText, { color: theme.onPrimary }]}>
                Preview Routine
              </Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={[styles.cardTitle, { color: theme.onSurface }]}>
              No Routines Found
            </Text>
            <Text style={[styles.cardSubtitle, { color: theme.onSurfaceVariant }]}>
              Browse all activities or log an open session anytime.
            </Text>
            <Pressable
              onPress={() => router.push('/(tabs)/activities')}
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: theme.primary, opacity: pressed ? 0.88 : 1 },
              ]}>
              <Text style={[styles.primaryBtnText, { color: theme.onPrimary }]}>
                Browse Activities
              </Text>
            </Pressable>
          </>
        )}
      </SurfaceCard>

      {/* Quick Actions Row */}
      <View style={styles.quickRow}>
        <Pressable
          onPress={() => router.push('/(tabs)/log')}
          style={({ pressed }) => [
            styles.secondaryBtn,
            {
              borderColor: theme.outline,
              backgroundColor: theme.surface,
              opacity: pressed ? 0.8 : 1,
            },
          ]}>
          <Text style={[styles.secondaryBtnText, { color: theme.onSurface }]}>
            + Log Workout
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/(tabs)/activities')}
          style={({ pressed }) => [
            styles.secondaryBtn,
            {
              borderColor: theme.outlineVariant,
              backgroundColor: theme.surfaceContainer,
              opacity: pressed ? 0.8 : 1,
            },
          ]}>
          <Text style={[styles.secondaryBtnText, { color: theme.onSurface }]}>
            Browse Activities
          </Text>
        </Pressable>
      </View>

      <RoutinePreviewModal
        visible={previewProgram !== null}
        program={previewProgram}
        details={previewDetails}
        loading={previewLoading}
        error={previewError}
        starting={previewStarting}
        onClose={closeRoutinePreview}
        onViewDetails={() => {
          const targetId = previewProgram?.id;
          closeRoutinePreview();
          if (targetId) {
            router.push({ pathname: '/program/[id]', params: { id: targetId } });
          }
        }}
        onStartWorkout={() => void handleStartPreviewWorkout()}
      />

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
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.two,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gearBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greeting: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.displayLg,
    lineHeight: 32,
  },
  subGreeting: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    marginTop: 2,
  },
  streakPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  streakText: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelMd,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  countChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  countChipText: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelSm,
  },
  cardTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  cardSubtitle: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    lineHeight: 20,
  },
  pillarGrid: {
    gap: 12,
    marginTop: 4,
  },
  pillarItem: {
    gap: 6,
  },
  pillarTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  pillarLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pillarDot: {
    width: 8,
    height: 8,
    borderRadius: Radii.full,
  },
  pillarName: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  pillarMinutes: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelSm,
  },
  barTrack: {
    height: 8,
    borderRadius: Radii.full,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  filterBlock: {
    gap: 8,
  },
  filterLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  badgeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  badgeText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelSm,
  },
  durationChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  durationText: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelSm,
  },
  aiTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  aiTagText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelSm,
  },
  heroCardTitle: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.headlineMd,
    lineHeight: 28,
  },
  primaryBtn: {
    minHeight: TouchTargets.primaryCtaHeight,
    borderRadius: Radii.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  primaryBtnText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelLg,
  },
  recoveryTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recoveryInfo: {
    flex: 1,
    gap: 2,
  },
  recoveryPrimaryBtn: {
    flex: 1,
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  recoveryDiscardBtn: {
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.full,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
  },
  inlineActionBtn: {
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  secondaryBtnText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
});
