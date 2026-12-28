import { useFocusEffect, useRouter } from 'expo-router';
import {
  Activity,
  ChevronRight,
  Dumbbell,
  Plus,
  RotateCcw,
  Timer,
} from 'lucide-react-native';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { ConfirmModal } from '@/components/ui/confirm-modal';
import { ScreenContainer } from '@/components/ui/screen-container';
import { SurfaceCard } from '@/components/ui/surface-card';
import {
  Fonts,
  FontSizes,
  Radii,
  Spacing,
  TouchTargets,
} from '@/constants/theme';
import { useSettings } from '@/context/settings-context';
import { getActiveDraft } from '@/db/sessionRepo';
import { usePillarColors, useTheme } from '@/hooks/use-theme';
import {
  formatActiveDraftSummary,
  useWorkoutStore,
} from '@/store/workoutStore';
import {
  CATEGORY_LABELS,
  type ActiveDraft,
  type Category9,
} from '@/types/workout';

const SESSION_QUICK_CATS: {
  category: Category9;
  label: string;
  pillar: 'cardio' | 'sports';
}[] = [
  { category: 'cardio', label: 'Cardio', pillar: 'cardio' },
  { category: 'running', label: 'Running', pillar: 'cardio' },
  { category: 'sports', label: 'Sports', pillar: 'sports' },
];

export default function LogHubScreen() {
  const theme = useTheme();
  const pillars = usePillarColors();
  const router = useRouter();
  const { settings } = useSettings();

  const [activeDraft, setActiveDraft] = useState<ActiveDraft | null>(null);
  const [launching, setLaunching] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => void;
  } | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getActiveDraft()
        .then((row) => {
          if (active) {
            setActiveDraft(row);
          }
        })
        .catch(() => {
          if (active) {
            setActiveDraft(null);
          }
        });
      return () => {
        active = false;
      };
    }, [])
  );

  const draftSummary = useMemo(
    () => (activeDraft ? formatActiveDraftSummary(activeDraft) : null),
    [activeDraft]
  );
  const launchLockRef = useRef(false);

  const guardAndLaunch = useCallback(
    async (action: () => Promise<void>) => {
      if (launching || launchLockRef.current) {
        return;
      }
      launchLockRef.current = true;
      try {
        const existing =
          useWorkoutStore.getState().draft ?? (await getActiveDraft().catch(() => null));
        if (existing) {
          setConfirmState({
            title: 'Replace Unfinished Workout?',
            message:
              'You already have a saved workout draft. Starting a new quick session will replace it.',
            confirmLabel: 'Start New',
            destructive: true,
            onConfirm: () => {
              setConfirmState(null);
              setLaunching(true);
              void action()
                .catch((err) => {
                  Alert.alert(
                    'Could Not Start',
                    err instanceof Error ? err.message : 'Please try again.'
                  );
                })
                .finally(() => setLaunching(false));
            },
          });
          return;
        }
        setLaunching(true);
        await action();
      } catch (err) {
        Alert.alert(
          'Could Not Start',
          err instanceof Error ? err.message : 'Please try again.'
        );
      } finally {
        setLaunching(false);
        launchLockRef.current = false;
      }
    },
    [launching]
  );

  const handleStartEmptyStrength = useCallback(() => {
    void guardAndLaunch(async () => {
      await useWorkoutStore.getState().startBlankWorkout({
        title: 'Quick Strength Session',
        category9: 'strength',
        engineType: 'set_rep',
        defaultRestSec: settings.defaultRestSec,
      });
      router.push('/workout/strength');
    });
  }, [guardAndLaunch, settings.defaultRestSec, router]);

  const handleStartQuickSession = useCallback(
    (category: Category9) => {
      void guardAndLaunch(async () => {
        await useWorkoutStore.getState().startBlankWorkout({
          title: `${CATEGORY_LABELS[category]} Session`,
          category9: category,
          engineType: 'session_log',
          defaultRestSec: settings.defaultRestSec,
        });
        router.push('/workout/session');
      });
    },
    [guardAndLaunch, settings.defaultRestSec, router]
  );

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

  return (
    <ScreenContainer>
      <View>
        <Text style={[styles.title, { color: theme.onSurface }]}>
          Start or Log a Workout
        </Text>
        <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
          Pick a workout style or build your own template
        </Text>
      </View>

      {activeDraft && draftSummary ? (
        <SurfaceCard style={[styles.resumeCard, { borderColor: theme.primary }]}>
          <View style={styles.resumeTop}>
            <RotateCcw color={theme.primary} size={18} />
            <Text style={[styles.resumeEyebrow, { color: theme.primary }]}>
              UNFINISHED WORKOUT
            </Text>
          </View>
          <Text style={[styles.resumeTitle, { color: theme.onSurface }]}>
            {draftSummary.title}
          </Text>
          <Text style={[styles.resumeMeta, { color: theme.onSurfaceVariant }]}>
            {draftSummary.progressLabel}
          </Text>
          <Pressable
            onPress={handleResumeDraft}
            style={({ pressed }) => [
              styles.resumeBtn,
              { backgroundColor: theme.primary, opacity: pressed ? 0.86 : 1 },
            ]}>
            <Text style={[styles.resumeBtnText, { color: theme.onPrimary }]}>
              Resume Workout
            </Text>
          </Pressable>
        </SurfaceCard>
      ) : null}

      <View style={styles.list}>
        {/* Engine A: Empty Strength Workout */}
        <Pressable
          disabled={launching}
          onPress={handleStartEmptyStrength}
          style={({ pressed }) => [{ opacity: pressed || launching ? 0.82 : 1 }]}>
          <SurfaceCard style={styles.rowCard}>
            <View
              style={[
                styles.iconBox,
                { backgroundColor: pillars.strength.container },
              ]}>
              <Dumbbell color={pillars.strength.color} size={22} />
            </View>
            <View style={styles.cardText}>
              <Text style={[styles.cardTitle, { color: theme.onSurface }]}>
                Empty Strength Workout
              </Text>
              <Text
                style={[styles.cardSubtitle, { color: theme.onSurfaceVariant }]}>
                Add exercises as you go with rest timers &amp; PR tracking
              </Text>
            </View>
            <ChevronRight color={theme.onSurfaceVariant} size={20} />
          </SurfaceCard>
        </Pressable>

        {/* Guided Timer Flows */}
        <Pressable
          onPress={() =>
            router.push({
              pathname: '/(tabs)/activities',
              params: { engine: 'guided_timer' },
            })
          }
          style={({ pressed }) => [{ opacity: pressed ? 0.82 : 1 }]}>
          <SurfaceCard style={styles.rowCard}>
            <View
              style={[
                styles.iconBox,
                { backgroundColor: pillars.mobility.container },
              ]}>
              <Timer color={pillars.mobility.color} size={22} />
            </View>
            <View style={styles.cardText}>
              <Text style={[styles.cardTitle, { color: theme.onSurface }]}>
                Guided Timer Flows
              </Text>
              <Text
                style={[styles.cardSubtitle, { color: theme.onSurfaceVariant }]}>
                Browse Yoga, Stretching, HIIT &amp; Home timed routines
              </Text>
            </View>
            <ChevronRight color={theme.onSurfaceVariant} size={20} />
          </SurfaceCard>
        </Pressable>

        {/* Engine C: Quick Cardio / Running / Sports Logger */}
        <SurfaceCard style={styles.sessionCard}>
          <View style={styles.sessionTop}>
            <View
              style={[
                styles.iconBox,
                { backgroundColor: pillars.cardio.container },
              ]}>
              <Activity color={pillars.cardio.color} size={22} />
            </View>
            <View style={styles.cardText}>
              <Text style={[styles.cardTitle, { color: theme.onSurface }]}>
                Cardio, Running & Sports
              </Text>
              <Text
                style={[styles.cardSubtitle, { color: theme.onSurfaceVariant }]}>
                Live stopwatch, laps, or log a past session
              </Text>
            </View>
          </View>
          <View style={styles.quickCatRow}>
            {SESSION_QUICK_CATS.map((item) => (
              <Pressable
                key={item.category}
                disabled={launching}
                onPress={() => handleStartQuickSession(item.category)}
                style={({ pressed }) => [
                  styles.quickCatBtn,
                  {
                    backgroundColor: theme.surfaceContainerHigh,
                    borderColor: theme.outlineVariant,
                    opacity: pressed || launching ? 0.78 : 1,
                  },
                ]}>
                <View
                  style={[styles.catDot, { backgroundColor: pillars[item.pillar].color }]}
                />
                <Text
                  style={[styles.quickCatText, { color: theme.onSurface }]}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </SurfaceCard>
      </View>

      {/* Create Custom Template */}
      <Pressable
        onPress={() => router.push('/builder')}
        style={({ pressed }) => [
          styles.builderBtn,
          {
            backgroundColor: theme.primaryContainer,
            borderColor: theme.primary,
            opacity: pressed ? 0.85 : 1,
          },
        ]}>
        <Plus color={theme.primary} size={22} />
        <View style={styles.builderTextWrap}>
          <Text style={[styles.builderTitle, { color: theme.onPrimaryContainer }]}>
            Create Custom Template
          </Text>
          <Text
            style={[styles.builderSubtitle, { color: theme.onSurfaceVariant }]}>
            Build & save reusable routines offline
          </Text>
        </View>
        <ChevronRight color={theme.primary} size={20} />
      </Pressable>

      <ConfirmModal
        visible={confirmState !== null}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.displayLg,
    lineHeight: 32,
  },
  subtitle: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    marginTop: 4,
  },
  resumeCard: {
    borderWidth: 1,
    gap: 6,
  },
  resumeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  resumeEyebrow: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  resumeTitle: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.headlineMd,
  },
  resumeMeta: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
  resumeBtn: {
    marginTop: Spacing.one,
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeBtnText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleSm,
  },
  list: {
    gap: 12,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  sessionCard: {
    gap: Spacing.two + 4,
  },
  sessionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  cardSubtitle: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    lineHeight: 18,
  },
  quickCatRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickCatBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  catDot: {
    width: 8,
    height: 8,
    borderRadius: Radii.full,
  },
  quickCatText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelMd,
  },
  builderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: Radii.lg,
    padding: Spacing.three,
    minHeight: 68,
  },
  builderTextWrap: {
    flex: 1,
    gap: 2,
  },
  builderTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  builderSubtitle: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
});
