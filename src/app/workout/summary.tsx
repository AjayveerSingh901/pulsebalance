import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  Clock,
  Flame,
  Gauge,
  Route,
  Trophy,
} from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { SurfaceCard } from '@/components/ui/surface-card';
import {
  Fonts,
  FontSizes,
  Radii,
  Spacing,
  TouchTargets,
} from '@/constants/theme';
import { useSettings } from '@/context/settings-context';
import { listSessions } from '@/db/sessionRepo';
import { usePillarColors, useTheme } from '@/hooks/use-theme';
import {
  calculateWeeklyStreak,
  type WeeklyStreakSummary,
} from '@/services/streakService';
import {
  formatDistance,
  formatDurationLabel,
  formatWeight,
} from '@/services/unitConverter';
import { useWorkoutStore } from '@/store/workoutStore';
import { CATEGORY_LABELS } from '@/types/workout';

const EFFORT_LABELS = {
  easy: 'Easy',
  moderate: 'Moderate',
  hard: 'Hard',
} as const;

export default function WorkoutSummaryScreen() {
  const theme = useTheme();
  const pillars = usePillarColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { settings } = useSettings();

  const summary = useWorkoutStore((s) => s.lastCompletedSummary);
  const clearLastCompletedSummary = useWorkoutStore(
    (s) => s.clearLastCompletedSummary
  );

  const [streak, setStreak] = useState<WeeklyStreakSummary | null>(null);

  useEffect(() => {
    let active = true;
    listSessions({ limit: 200 })
      .then((rows) => {
        if (!active) {
          return;
        }
        setStreak(
          calculateWeeklyStreak(rows, settings.weeklyGoal, Date.now())
        );
      })
      .catch(() => {
        // Summary stays usable even if streak fetch fails
      });
    return () => {
      active = false;
    };
  }, [settings.weeklyGoal]);

  const handleDone = useCallback(() => {
    clearLastCompletedSummary();
    if (router.canDismiss()) {
      router.dismissAll();
    }
    router.replace('/(tabs)');
  }, [clearLastCompletedSummary, router]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleDone();
      return true;
    });
    return () => sub.remove();
  }, [handleDone]);

  if (!summary) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.surface }]}>
        <View style={styles.emptyWrap}>
          <SurfaceCard>
            <Text style={[styles.emptyTitle, { color: theme.onSurface }]}>
              No Recent Summary
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.onSurfaceVariant }]}>
              Complete a workout to see your session breakdown and personal records here.
            </Text>
            <Pressable
              onPress={handleDone}
              style={({ pressed }) => [
                styles.primaryCta,
                { backgroundColor: theme.primary, opacity: pressed ? 0.88 : 1 },
              ]}>
              <Text style={[styles.primaryCtaText, { color: theme.onPrimary }]}>
                Back to Home
              </Text>
            </Pressable>
          </SurfaceCard>
        </View>
      </SafeAreaView>
    );
  }

  const { session, sets, prHighlights } = summary;
  const pillar = pillars[session.pillar4];
  const completedSets = sets.filter((s) => s.isCompleted).length;
  const hasDistance =
    typeof session.distanceMeters === 'number' && session.distanceMeters > 0;

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.surface }]}
      edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Hero Celebration */}
        <View style={styles.hero}>
          <View
            style={[
              styles.heroIconWrap,
              { backgroundColor: theme.primaryContainer, borderColor: theme.primary },
            ]}>
            <CheckCircle2 color={theme.primary} size={42} />
          </View>
          <View
            style={[
              styles.pillarPill,
              { backgroundColor: pillar.container },
            ]}>
            <View
              style={[styles.pillarDot, { backgroundColor: pillar.color }]}
            />
            <Text style={[styles.pillarPillText, { color: pillar.onContainer }]}>
              {CATEGORY_LABELS[session.category9]}
            </Text>
          </View>
          <Text style={[styles.heroTitle, { color: theme.onSurface }]}>
            Workout Complete
          </Text>
          <Text style={[styles.sessionTitle, { color: theme.onSurfaceVariant }]}>
            {session.title}
          </Text>
        </View>

        {/* Key Stats Grid */}
        <View style={styles.statsGrid}>
          <SurfaceCard style={styles.statCard}>
            <Clock color={theme.primary} size={20} />
            <Text style={[styles.statValue, { color: theme.onSurface }]}>
              {formatDurationLabel(session.durationSec)}
            </Text>
            <Text style={[styles.statLabel, { color: theme.onSurfaceVariant }]}>
              Duration
            </Text>
          </SurfaceCard>

          {session.engineType === 'session_log' ? (
            <SurfaceCard style={styles.statCard}>
              <Route color={pillar.color} size={20} />
              <Text style={[styles.statValue, { color: theme.onSurface }]}>
                {hasDistance
                  ? formatDistance(session.distanceMeters!, settings.distanceUnit)
                  : session.effort
                    ? EFFORT_LABELS[session.effort]
                    : 'Logged'}
              </Text>
              <Text style={[styles.statLabel, { color: theme.onSurfaceVariant }]}>
                {hasDistance ? 'Distance' : session.effort ? 'Effort' : 'Status'}
              </Text>
            </SurfaceCard>
          ) : (
            <SurfaceCard style={styles.statCard}>
              <Flame color={pillar.color} size={20} />
              <Text style={[styles.statValue, { color: theme.onSurface }]}>
                {completedSets}
              </Text>
              <Text style={[styles.statLabel, { color: theme.onSurfaceVariant }]}>
                {session.engineType === 'guided_timer'
                  ? completedSets === 1
                    ? 'Step Done'
                    : 'Steps Done'
                  : completedSets === 1
                    ? 'Set Logged'
                    : 'Sets Logged'}
              </Text>
            </SurfaceCard>
          )}
        </View>

        {session.engineType === 'session_log' && hasDistance && session.effort ? (
          <SurfaceCard style={styles.effortRowCard}>
            <View style={styles.effortLeft}>
              <Gauge color={pillar.color} size={18} />
              <Text style={[styles.effortText, { color: theme.onSurface }]}>
                Perceived Effort
              </Text>
            </View>
            <Text style={[styles.effortValue, { color: theme.primary }]}>
              {EFFORT_LABELS[session.effort]}
            </Text>
          </SurfaceCard>
        ) : null}

        {/* New Personal Records */}
        {prHighlights.length > 0 ? (
          <SurfaceCard
            style={[
              styles.prCard,
              { borderColor: theme.primary },
            ]}>
            <View style={styles.prHeader}>
              <Trophy color={theme.primary} size={20} />
              <Text style={[styles.prTitle, { color: theme.primary }]}>
                New Personal {prHighlights.length === 1 ? 'Record' : 'Records'} (
                {prHighlights.length})
              </Text>
            </View>
            {prHighlights.map((pr, idx) => {
              const valueLabel =
                pr.weightKg !== null && pr.weightKg > 0
                  ? `${formatWeight(pr.weightKg, settings.weightUnit)}${
                      pr.reps ? ` × ${pr.reps}` : ''
                    }`
                  : pr.reps
                    ? `${pr.reps} reps`
                    : 'New PR';
              return (
                <View
                  key={`${pr.exerciseName}-${idx}`}
                  style={[
                    styles.prRow,
                    idx > 0 && { borderTopWidth: 1, borderTopColor: theme.outlineVariant },
                  ]}>
                  <Text style={[styles.prName, { color: theme.onSurface }]}>
                    {pr.exerciseName}
                  </Text>
                  <Text style={[styles.prValue, { color: theme.primary }]}>
                    {valueLabel}
                  </Text>
                </View>
              );
            })}
          </SurfaceCard>
        ) : null}

        {/* Updated Weekly Goal Progress */}
        {streak ? (
          <SurfaceCard style={styles.goalCard}>
            <View style={styles.goalTop}>
              <Text style={[styles.goalTitle, { color: theme.onSurface }]}>
                This Week&apos;s Goal
              </Text>
              <Text style={[styles.goalBadge, { color: theme.primary }]}>
                {streak.activeDaysThisWeek}/{streak.weeklyGoal} Days
              </Text>
            </View>
            <View style={styles.weekDotsRow}>
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, idx) => {
                const done = streak.weekDayCompleted[idx];
                return (
                  <View key={`${day}-${idx}`} style={styles.dayCol}>
                    <View
                      style={[
                        styles.dayDot,
                        {
                          backgroundColor: done
                            ? theme.primary
                            : theme.surfaceContainerHigh,
                          borderColor: done
                            ? theme.primary
                            : theme.outlineVariant,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.dayText,
                          {
                            color: done
                              ? theme.onPrimary
                              : theme.onSurfaceVariant,
                          },
                        ]}>
                        {day}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
            <Text style={[styles.streakSub, { color: theme.onSurfaceVariant }]}>
              {streak.streakWeeks > 0
                ? `${streak.streakWeeks}-week streak active — keep moving at your pace!`
                : 'Every active day builds momentum — zero guilt, 100% yours.'}
            </Text>
          </SurfaceCard>
        ) : null}
      </ScrollView>

      {/* Bottom Primary Action */}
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
          onPress={handleDone}
          style={({ pressed }) => [
            styles.primaryCta,
            { backgroundColor: theme.primary, opacity: pressed ? 0.88 : 1 },
          ]}>
          <Text style={[styles.primaryCtaText, { color: theme.onPrimary }]}>
            Done — Back to Home
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.pageMargin,
    gap: Spacing.three,
    paddingBottom: Spacing.five,
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.two,
  },
  heroIconWrap: {
    width: 80,
    height: 80,
    borderRadius: Radii.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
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
  heroTitle: {
    fontFamily: Fonts.display,
    fontSize: 32,
    lineHeight: 36,
    textAlign: 'center',
  },
  sessionTitle: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.titleMd,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: Spacing.four,
  },
  statValue: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.headlineMd,
  },
  statLabel: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
  effortRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  effortLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  effortText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodyMd,
  },
  effortValue: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.bodyMd,
  },
  prCard: {
    gap: Spacing.two,
    borderWidth: 1,
  },
  prHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  prTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  prRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingTop: Spacing.two,
  },
  prName: {
    flex: 1,
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodyMd,
  },
  prValue: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.bodyMd,
  },
  goalCard: {
    gap: Spacing.three,
  },
  goalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  goalTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  goalBadge: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.titleMd,
  },
  weekDotsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayCol: {
    alignItems: 'center',
  },
  dayDot: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelMd,
  },
  streakSub: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    textAlign: 'center',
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
});
