import { useFocusEffect, useRouter } from 'expo-router';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Clock,
  Route,
  Trophy,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  ExerciseTrendLineChart,
  WeeklyMinutesBarChart,
} from '@/components/progress/progress-charts';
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
import {
  getExerciseHistorySets,
  getPersonalRecordCount,
  listPersonalRecords,
  listSessions,
  listTrackedStrengthExercises,
  type ExerciseHistorySetRow,
  type PersonalRecordItem,
  type TrackedExerciseOption,
} from '@/db/sessionRepo';
import { usePillarColors, useTheme } from '@/hooks/use-theme';
import {
  buildExerciseTrendSeries,
  buildWeeklyMinutesSeries,
} from '@/services/chartService';
import {
  formatHeight,
  formatWeightGoalDelta,
  formatWeightShort,
  hasBodyGoalData,
} from '@/services/profileService';
import {
  calculateWeeklyStreak,
  toLocalDateKey,
} from '@/services/streakService';
import {
  formatDistance,
  formatDurationLabel,
  formatWeight,
} from '@/services/unitConverter';
import {
  CATEGORY_LABELS,
  DIET_LABELS,
  type Pillar4,
  type WorkoutSession,
} from '@/types/workout';

const WEEK_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const PILLAR_ORDER: Pillar4[] = ['strength', 'cardio', 'mobility', 'sports'];
const EFFORT_LABELS = {
  easy: 'Easy',
  moderate: 'Moderate',
  hard: 'Hard',
} as const;

interface MonthCursor {
  year: number;
  month: number; // 0-indexed (0 = Jan, 11 = Dec)
}

interface CalendarCell {
  key: string;
  day: number | null;
  dateKey: string | null;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatMonthLabel(cursor: MonthCursor): string {
  return new Date(cursor.year, cursor.month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

function formatShortDate(ms: number): string {
  return new Date(ms).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function formatDateKeyLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) {
    return dateKey;
  }
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function buildMonthRows(cursor: MonthCursor): CalendarCell[][] {
  const firstDay = new Date(cursor.year, cursor.month, 1);
  // Convert JS Sun=0..Sat=6 -> Mon=0..Sun=6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();

  const cells: CalendarCell[] = [];
  for (let i = 0; i < startOffset; i += 1) {
    cells.push({ key: `lead-${i}`, day: null, dateKey: null });
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateKey = `${cursor.year}-${pad2(cursor.month + 1)}-${pad2(day)}`;
    cells.push({ key: dateKey, day, dateKey });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ key: `trail-${cells.length}`, day: null, dateKey: null });
  }

  const rows: CalendarCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    rows.push(cells.slice(i, i + 7));
  }
  return rows;
}

export default function ProgressScreen() {
  const theme = useTheme();
  const pillars = usePillarColors();
  const router = useRouter();
  const { settings } = useSettings();

  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [prs, setPrs] = useState<PersonalRecordItem[]>([]);
  const [prTotalCount, setPrTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [monthCursor, setMonthCursor] = useState<MonthCursor>(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [backupReminderDismissed, setBackupReminderDismissed] = useState(false);
  const [trackedExercises, setTrackedExercises] = useState<TrackedExerciseOption[]>([]);
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [exerciseHistoryState, setExerciseHistoryState] = useState<{
    exerciseId: string | null;
    rows: ExerciseHistorySetRow[];
  }>({ exerciseId: null, rows: [] });

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void reloadTick;
      setNowMs(Date.now());

      Promise.all([
        listSessions(),
        listPersonalRecords(20),
        getPersonalRecordCount(),
        listTrackedStrengthExercises(),
      ])
        .then(([sessionRows, prRows, totalPrs, exOptions]) => {
          if (!active) {
            return;
          }
          setSessions(sessionRows);
          setPrs(prRows);
          setPrTotalCount(totalPrs);
          setTrackedExercises(exOptions);
          setSelectedExerciseId((prev) => {
            if (prev && exOptions.some((o) => o.exerciseId === prev)) {
              return prev;
            }
            return exOptions[0]?.exerciseId ?? null;
          });
          setLoadError(null);
          setLoading(false);
        })
        .catch((err) => {
          if (!active) {
            return;
          }
          setLoadError(
            err instanceof Error ? err.message : 'Unable to load progress history.'
          );
          setLoading(false);
        });

      return () => {
        active = false;
      };
    }, [reloadTick])
  );

  useEffect(() => {
    if (!selectedExerciseId) {
      return;
    }
    let active = true;
    getExerciseHistorySets(selectedExerciseId)
      .then((rows) => {
        if (active) {
          setExerciseHistoryState({ exerciseId: selectedExerciseId, rows });
        }
      })
      .catch(() => {
        if (active) {
          setExerciseHistoryState({ exerciseId: selectedExerciseId, rows: [] });
        }
      });
    return () => {
      active = false;
    };
  }, [selectedExerciseId, sessions]);

  const weeklyMinutesSeries = useMemo(
    () => buildWeeklyMinutesSeries(sessions, 8, nowMs),
    [sessions, nowMs]
  );

  const exerciseTrendSeries = useMemo(
    () =>
      buildExerciseTrendSeries(
        selectedExerciseId && exerciseHistoryState.exerciseId === selectedExerciseId
          ? exerciseHistoryState.rows
          : []
      ),
    [selectedExerciseId, exerciseHistoryState]
  );

  const todayKey = useMemo(() => toLocalDateKey(nowMs), [nowMs]);

  const streak = useMemo(
    () => calculateWeeklyStreak(sessions, settings.weeklyGoal, nowMs),
    [sessions, settings.weeklyGoal, nowMs]
  );

  // Map each local date key -> unique pillars trained on that day
  const pillarsByDate = useMemo(() => {
    const map = new Map<string, Set<Pillar4>>();
    for (const s of sessions) {
      const key = toLocalDateKey(s.startedAt);
      let set = map.get(key);
      if (!set) {
        set = new Set<Pillar4>();
        map.set(key, set);
      }
      set.add(s.pillar4);
    }
    return map;
  }, [sessions]);

  const monthRows = useMemo(() => buildMonthRows(monthCursor), [monthCursor]);

  const stats = useMemo(() => {
    let totalDurationSec = 0;
    let totalDistanceMeters = 0;
    for (const s of sessions) {
      if (Number.isFinite(s.durationSec) && s.durationSec > 0) {
        totalDurationSec += s.durationSec;
      }
      if (
        typeof s.distanceMeters === 'number' &&
        Number.isFinite(s.distanceMeters) &&
        s.distanceMeters > 0
      ) {
        totalDistanceMeters += s.distanceMeters;
      }
    }
    return {
      totalWorkouts: sessions.length,
      totalDurationSec,
      totalDistanceMeters,
      totalPrs: prTotalCount,
    };
  }, [sessions, prTotalCount]);

  const visibleSessions = useMemo(() => {
    if (!selectedDateKey) {
      return sessions.slice(0, 20);
    }
    return sessions.filter((s) => toLocalDateKey(s.startedAt) === selectedDateKey);
  }, [sessions, selectedDateKey]);

  const shiftMonth = useCallback((delta: -1 | 1) => {
    setSelectedDateKey(null);
    setMonthCursor((prev) => {
      const nextDate = new Date(prev.year, prev.month + delta, 1);
      return { year: nextDate.getFullYear(), month: nextDate.getMonth() };
    });
  }, []);

  const handlePressSession = useCallback(
    (session: WorkoutSession) => {
      router.push({ pathname: '/session/[id]', params: { id: session.id } });
    },
    [router]
  );

  const streakLabel =
    streak.streakWeeks === 1 ? '1 Week' : `${streak.streakWeeks} Weeks`;

  const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
  const needsBackupReminder =
    !backupReminderDismissed &&
    stats.totalWorkouts >= 5 &&
    (settings.lastBackupAt === null || nowMs - settings.lastBackupAt >= THIRTY_DAYS_MS);

  const showBodyGoalCard = hasBodyGoalData(settings);

  return (
    <ScreenContainer>
      <View>
        <Text style={[styles.title, { color: theme.onSurface }]}>
          Your Progress
        </Text>
        <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
          Zero-guilt weekly streaks &amp; unified workout history
        </Text>
      </View>

      {loading ? (
        <SurfaceCard style={styles.stateCard}>
          <ActivityIndicator color={theme.primary} />
          <Text style={[styles.stateText, { color: theme.onSurfaceVariant }]}>
            Loading workout history...
          </Text>
        </SurfaceCard>
      ) : loadError ? (
        <SurfaceCard style={styles.stateCard}>
          <Text style={[styles.stateTitle, { color: theme.onSurface }]}>
            Could Not Load Progress
          </Text>
          <Text style={[styles.stateText, { color: theme.onSurfaceVariant }]}>
            {loadError}
          </Text>
          <Pressable
            onPress={() => {
              setLoading(true);
              setReloadTick((t) => t + 1);
            }}
            style={[styles.retryBtn, { backgroundColor: theme.primary }]}>
            <Text style={[styles.retryText, { color: theme.onPrimary }]}>
              Try Again
            </Text>
          </Pressable>
        </SurfaceCard>
      ) : (
        <>
          {needsBackupReminder ? (
            <SurfaceCard style={[styles.backupBanner, { borderColor: theme.primary }]}>
              <Text style={[styles.backupBannerTitle, { color: theme.onSurface }]}>
                Keep your history safe
              </Text>
              <Text style={[styles.backupBannerText, { color: theme.onSurfaceVariant }]}>
                {settings.lastBackupAt === null
                  ? `You have ${stats.totalWorkouts} workouts saved only on this device. Export a quick JSON backup anytime.`
                  : 'It has been over 30 days since your last JSON backup.'}
              </Text>
              <View style={styles.backupBannerBtns}>
                <Pressable
                  onPress={() => router.push('/settings')}
                  style={({ pressed }) => [
                    styles.backupBannerPrimary,
                    { backgroundColor: theme.primary, opacity: pressed ? 0.85 : 1 },
                  ]}>
                  <Text
                    style={[styles.backupBannerPrimaryText, { color: theme.onPrimary }]}>
                    Open Backup
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setBackupReminderDismissed(true)}
                  style={({ pressed }) => [
                    styles.backupBannerLater,
                    {
                      backgroundColor: theme.surfaceContainerHigh,
                      borderColor: theme.outlineVariant,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}>
                  <Text style={[styles.backupBannerLaterText, { color: theme.onSurface }]}>
                    Later
                  </Text>
                </Pressable>
              </View>
            </SurfaceCard>
          ) : null}

          {/* Weekly Streak Card */}
          <SurfaceCard style={styles.streakCard}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.streakTitleWrap}>
                <Text style={[styles.cardTitle, { color: theme.onSurface }]}>
                  Weekly Streak
                </Text>
                <Text
                  style={[styles.streakMeta, { color: theme.onSurfaceVariant }]}>
                  {streak.activeDaysThisWeek}/{streak.weeklyGoal} days this week
                </Text>
              </View>
              <View
                style={[
                  styles.streakBadge,
                  {
                    backgroundColor: theme.primaryContainer,
                    borderColor: theme.primary,
                  },
                ]}>
                <Text
                  style={[styles.streakBadgeText, { color: theme.primary }]}>
                  {streakLabel}
                </Text>
              </View>
            </View>

            <View style={styles.daysRow}>
              {WEEK_DAYS.map((day, idx) => {
                const done = streak.weekDayCompleted[idx];
                return (
                  <View
                    key={`${day}-${idx}`}
                    style={[
                      styles.dayBox,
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
                );
              })}
            </View>
          </SurfaceCard>

          {/* Optional Body & Goal Snapshot (hidden when empty; zero BMI) */}
          {showBodyGoalCard ? (
            <SurfaceCard style={styles.bodyGoalCard}>
              <View style={styles.cardHeaderRow}>
                <Text style={[styles.cardTitle, { color: theme.onSurface }]}>
                  Body &amp; Goal
                </Text>
                <Pressable
                  onPress={() => router.push('/settings')}
                  hitSlop={8}
                  style={styles.bodyGoalEditBtn}>
                  <Text style={[styles.bodyGoalEditText, { color: theme.primary }]}>
                    Edit
                  </Text>
                </Pressable>
              </View>

              <View style={styles.bodyGoalStatsRow}>
                {settings.heightCm !== null ? (
                  <View style={styles.bodyGoalChip}>
                    <Text style={[styles.bodyGoalLabel, { color: theme.onSurfaceVariant }]}>
                      Height
                    </Text>
                    <Text style={[styles.bodyGoalValue, { color: theme.onSurface }]}>
                      {formatHeight(settings.heightCm, settings.heightUnit)}
                    </Text>
                  </View>
                ) : null}
                {settings.currentWeightKg !== null ? (
                  <View style={styles.bodyGoalChip}>
                    <Text style={[styles.bodyGoalLabel, { color: theme.onSurfaceVariant }]}>
                      Current
                    </Text>
                    <Text style={[styles.bodyGoalValue, { color: theme.onSurface }]}>
                      {formatWeightShort(settings.currentWeightKg, settings.weightUnit)}
                    </Text>
                  </View>
                ) : null}
                {settings.targetWeightKg !== null ? (
                  <View style={styles.bodyGoalChip}>
                    <Text style={[styles.bodyGoalLabel, { color: theme.onSurfaceVariant }]}>
                      Target
                    </Text>
                    <Text style={[styles.bodyGoalValue, { color: theme.onSurface }]}>
                      {formatWeightShort(settings.targetWeightKg, settings.weightUnit)}
                    </Text>
                  </View>
                ) : null}
                {settings.dietType && settings.dietType !== 'prefer_not_to_say' ? (
                  <View style={styles.bodyGoalChip}>
                    <Text style={[styles.bodyGoalLabel, { color: theme.onSurfaceVariant }]}>
                      Diet
                    </Text>
                    <Text style={[styles.bodyGoalValue, { color: theme.onSurface }]}>
                      {DIET_LABELS[settings.dietType]}
                    </Text>
                  </View>
                ) : null}
              </View>

              {settings.currentWeightKg !== null && settings.targetWeightKg !== null ? (
                <Text style={[styles.bodyGoalDelta, { color: theme.primary }]}>
                  {formatWeightGoalDelta(
                    settings.currentWeightKg,
                    settings.targetWeightKg,
                    settings.weightUnit
                  )}
                </Text>
              ) : null}
            </SurfaceCard>
          ) : null}

          {/* 2x2 All-Time Stats Grid */}
          <View style={styles.statsGrid}>
            <View style={styles.statsRow}>
              <SurfaceCard style={styles.statCard}>
                <Activity color={pillars.strength.color} size={18} />
                <Text
                  style={[styles.statValue, { color: theme.onSurface }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}>
                  {stats.totalWorkouts}
                </Text>
                <Text
                  style={[styles.statLabel, { color: theme.onSurfaceVariant }]}>
                  Workouts
                </Text>
              </SurfaceCard>

              <SurfaceCard style={styles.statCard}>
                <Clock color={theme.primary} size={18} />
                <Text
                  style={[styles.statValue, { color: theme.onSurface }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}>
                  {formatDurationLabel(stats.totalDurationSec)}
                </Text>
                <Text
                  style={[styles.statLabel, { color: theme.onSurfaceVariant }]}>
                  Active Time
                </Text>
              </SurfaceCard>
            </View>

            <View style={styles.statsRow}>
              <SurfaceCard style={styles.statCard}>
                <Route color={pillars.cardio.color} size={18} />
                <Text
                  style={[styles.statValue, { color: theme.onSurface }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}>
                  {formatDistance(
                    stats.totalDistanceMeters,
                    settings.distanceUnit
                  )}
                </Text>
                <Text
                  style={[styles.statLabel, { color: theme.onSurfaceVariant }]}>
                  Distance
                </Text>
              </SurfaceCard>

              <SurfaceCard style={styles.statCard}>
                <Trophy color={pillars.sports.color} size={18} />
                <Text
                  style={[styles.statValue, { color: theme.onSurface }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}>
                  {stats.totalPrs}
                </Text>
                <Text
                  style={[styles.statLabel, { color: theme.onSurfaceVariant }]}>
                  Records
                </Text>
              </SurfaceCard>
            </View>
          </View>

          {/* Lightweight SVG Progress Charts */}
          <WeeklyMinutesBarChart points={weeklyMinutesSeries} />
          <ExerciseTrendLineChart
            exercises={trackedExercises}
            selectedExerciseId={selectedExerciseId}
            onSelectExercise={setSelectedExerciseId}
            series={exerciseTrendSeries}
            weightUnit={settings.weightUnit}
          />

          {/* Monthly Pillar-Dot Calendar */}
          <SurfaceCard style={styles.calendarCard}>
            <View style={styles.calendarHeader}>
              <Pressable
                onPress={() => shiftMonth(-1)}
                accessibilityLabel="Previous Month"
                style={({ pressed }) => [
                  styles.monthNavBtn,
                  {
                    backgroundColor: theme.surfaceContainerHigh,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}>
                <ChevronLeft color={theme.onSurface} size={18} />
              </Pressable>
              <Text style={[styles.monthLabel, { color: theme.onSurface }]}>
                {formatMonthLabel(monthCursor)}
              </Text>
              <Pressable
                onPress={() => shiftMonth(1)}
                accessibilityLabel="Next Month"
                style={({ pressed }) => [
                  styles.monthNavBtn,
                  {
                    backgroundColor: theme.surfaceContainerHigh,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}>
                <ChevronRight color={theme.onSurface} size={18} />
              </Pressable>
            </View>

            <View style={styles.calWeekdayRow}>
              {WEEK_DAYS.map((day, idx) => (
                <Text
                  key={`wk-${idx}`}
                  style={[
                    styles.calWeekdayText,
                    { color: theme.onSurfaceVariant },
                  ]}>
                  {day}
                </Text>
              ))}
            </View>

            <View style={styles.calGrid}>
              {monthRows.map((row, rowIdx) => (
                <View key={`row-${rowIdx}`} style={styles.calRow}>
                  {row.map((cell) => {
                    if (cell.day === null || !cell.dateKey) {
                      return <View key={cell.key} style={styles.calCellEmpty} />;
                    }
                    const dayPillars = pillarsByDate.get(cell.dateKey);
                    const orderedDots = dayPillars
                      ? PILLAR_ORDER.filter((p) => dayPillars.has(p))
                      : [];
                    const isToday = cell.dateKey === todayKey;
                    const isSelected = cell.dateKey === selectedDateKey;
                    return (
                      <Pressable
                        key={cell.key}
                        onPress={() =>
                          setSelectedDateKey((prev) =>
                            prev === cell.dateKey ? null : cell.dateKey
                          )
                        }
                        style={[
                          styles.calCell,
                          {
                            backgroundColor: isSelected
                              ? theme.primary
                              : 'transparent',
                            borderColor: isSelected
                              ? theme.primary
                              : isToday
                                ? theme.primary
                                : 'transparent',
                          },
                        ]}>
                        <Text
                          style={[
                            styles.calDayNum,
                            {
                              color: isSelected
                                ? theme.onPrimary
                                : orderedDots.length > 0 || isToday
                                  ? theme.onSurface
                                  : theme.onSurfaceVariant,
                              fontFamily:
                                orderedDots.length > 0 || isToday
                                  ? Fonts.bodySemiBold
                                  : Fonts.body,
                            },
                          ]}>
                          {cell.day}
                        </Text>
                        <View style={styles.calDotsRow}>
                          {orderedDots.map((p) => (
                            <View
                              key={p}
                              style={[
                                styles.calDot,
                                {
                                  backgroundColor: isSelected
                                    ? theme.onPrimary
                                    : pillars[p].color,
                                },
                              ]}
                            />
                          ))}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>

            <View style={styles.legendRow}>
              {PILLAR_ORDER.map((p) => (
                <View key={p} style={styles.legendItem}>
                  <View
                    style={[
                      styles.legendDot,
                      { backgroundColor: pillars[p].color },
                    ]}
                  />
                  <Text
                    style={[
                      styles.legendText,
                      { color: theme.onSurfaceVariant },
                    ]}>
                    {pillars[p].label}
                  </Text>
                </View>
              ))}
            </View>
          </SurfaceCard>

          {/* Personal Records Strip */}
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>
                Personal Records
              </Text>
              <Text
                style={[styles.sectionCount, { color: theme.onSurfaceVariant }]}>
                {prTotalCount}
              </Text>
            </View>

            {prs.length === 0 ? (
              <SurfaceCard>
                <Text
                  style={[styles.emptyHint, { color: theme.onSurfaceVariant }]}>
                  Beat a previous weight or rep count in Strength workouts to earn PR trophies here.
                </Text>
              </SurfaceCard>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.prStrip}>
                {prs.map((pr) => {
                  const valueLabel =
                    pr.weightKg !== null && pr.weightKg > 0
                      ? `${formatWeight(pr.weightKg, settings.weightUnit)}${
                          pr.reps ? ` × ${pr.reps}` : ''
                        }`
                      : pr.reps
                        ? `${pr.reps} reps`
                        : 'New PR';
                  return (
                    <Pressable
                      key={pr.id}
                      onPress={() =>
                        router.push({
                          pathname: '/session/[id]',
                          params: { id: pr.sessionId },
                        })
                      }
                      style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}>
                      <SurfaceCard
                        style={[
                          styles.prCard,
                          { borderColor: theme.outlineVariant },
                        ]}>
                        <View style={styles.prTop}>
                          <Trophy color={theme.primary} size={14} />
                          <Text
                            style={[
                              styles.prDate,
                              { color: theme.onSurfaceVariant },
                            ]}>
                            {formatShortDate(pr.achievedAt)}
                          </Text>
                        </View>
                        <Text
                          style={[styles.prName, { color: theme.onSurface }]}
                          numberOfLines={1}>
                          {pr.exerciseName}
                        </Text>
                        <Text style={[styles.prValue, { color: theme.primary }]}>
                          {valueLabel}
                        </Text>
                      </SurfaceCard>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {/* Recent Sessions List */}
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>
                {selectedDateKey
                  ? formatDateKeyLabel(selectedDateKey)
                  : 'Recent Sessions'}
              </Text>
              {selectedDateKey ? (
                <Pressable
                  onPress={() => setSelectedDateKey(null)}
                  style={[
                    styles.clearPill,
                    {
                      backgroundColor: theme.surfaceContainerHigh,
                      borderColor: theme.outlineVariant,
                    },
                  ]}>
                  <X color={theme.onSurface} size={12} />
                  <Text
                    style={[styles.clearPillText, { color: theme.onSurface }]}>
                    Clear
                  </Text>
                </Pressable>
              ) : (
                <Text
                  style={[
                    styles.sectionCount,
                    { color: theme.onSurfaceVariant },
                  ]}>
                  {!selectedDateKey && sessions.length > visibleSessions.length
                    ? `${visibleSessions.length} of ${sessions.length}`
                    : visibleSessions.length}
                </Text>
              )}
            </View>

            {visibleSessions.length === 0 ? (
              <SurfaceCard>
                <Text
                  style={[styles.emptyHint, { color: theme.onSurfaceVariant }]}>
                  {selectedDateKey
                    ? 'No workouts logged on this date.'
                    : 'Complete your first workout from Home, Activities, or Log to build your history.'}
                </Text>
              </SurfaceCard>
            ) : (
              <View style={styles.sessionsList}>
                {visibleSessions.map((session) => {
                  const pillar = pillars[session.pillar4];
                  const hasDist =
                    typeof session.distanceMeters === 'number' &&
                    session.distanceMeters > 0;
                  const metaParts = [
                    formatShortDate(session.startedAt),
                    CATEGORY_LABELS[session.category9],
                    hasDist
                      ? formatDistance(
                          session.distanceMeters!,
                          settings.distanceUnit
                        )
                      : session.effort
                        ? EFFORT_LABELS[session.effort]
                        : null,
                  ].filter(Boolean);

                  return (
                    <Pressable
                      key={session.id}
                      onPress={() => handlePressSession(session)}
                      style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}>
                      <SurfaceCard style={styles.sessionRow}>
                        <View
                          style={[
                            styles.sessionDotWrap,
                            { backgroundColor: pillar.container },
                          ]}>
                          <View
                            style={[
                              styles.sessionDot,
                              { backgroundColor: pillar.color },
                            ]}
                          />
                        </View>
                        <View style={styles.sessionCenter}>
                          <Text
                            style={[
                              styles.sessionTitle,
                              { color: theme.onSurface },
                            ]}
                            numberOfLines={2}>
                            {session.title}
                          </Text>
                          <Text
                            style={[
                              styles.sessionMeta,
                              { color: theme.onSurfaceVariant },
                            ]}
                            numberOfLines={1}>
                            {metaParts.join(' • ')}
                          </Text>
                        </View>
                        <View style={styles.sessionRight}>
                          <Text
                            style={[
                              styles.sessionDur,
                              { color: theme.onSurface },
                            ]}>
                            {formatDurationLabel(session.durationSec)}
                          </Text>
                          <ChevronRight
                            color={theme.onSurfaceVariant}
                            size={16}
                          />
                        </View>
                      </SurfaceCard>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        </>
      )}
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
  stateCard: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.five,
  },
  stateTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  stateText: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: Spacing.one,
    minHeight: TouchTargets.minTap,
    paddingHorizontal: Spacing.four,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleSm,
  },
  streakCard: {
    gap: 14,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.two,
  },
  streakTitleWrap: {
    gap: 2,
  },
  cardTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  streakMeta: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
  streakBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  streakBadgeText: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.labelMd,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  dayBox: {
    flex: 1,
    height: 36,
    borderRadius: Radii.default,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelMd,
  },
  statsGrid: {
    gap: 10,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: Spacing.three,
  },
  statValue: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.headlineMd,
  },
  statLabel: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
  calendarCard: {
    gap: 10,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthNavBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  calWeekdayRow: {
    flexDirection: 'row',
    marginTop: 2,
  },
  calWeekdayText: {
    flex: 1,
    textAlign: 'center',
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
  },
  calGrid: {
    gap: 4,
  },
  calRow: {
    flexDirection: 'row',
    gap: 2,
  },
  calCellEmpty: {
    flex: 1,
    height: 40,
  },
  calCell: {
    flex: 1,
    height: 40,
    borderRadius: Radii.default,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  calDayNum: {
    fontSize: FontSizes.labelMd,
    lineHeight: 15,
  },
  calDotsRow: {
    flexDirection: 'row',
    gap: 2,
    height: 5,
    alignItems: 'center',
  },
  calDot: {
    width: 5,
    height: 5,
    borderRadius: Radii.full,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    paddingTop: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: Radii.full,
  },
  legendText: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
  sectionWrap: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.headlineMd,
  },
  sectionCount: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.bodyMd,
  },
  emptyHint: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    lineHeight: 19,
  },
  prStrip: {
    gap: 10,
    paddingRight: Spacing.two,
  },
  prCard: {
    width: 164,
    gap: 4,
    borderWidth: 1,
  },
  prTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  prDate: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
  prName: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleSm,
  },
  prValue: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.titleMd,
  },
  clearPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  clearPillText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  sessionsList: {
    gap: 8,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sessionDotWrap: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionDot: {
    width: 10,
    height: 10,
    borderRadius: Radii.full,
  },
  sessionCenter: {
    flex: 1,
    gap: 2,
  },
  sessionTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  sessionMeta: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
  sessionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sessionDur: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.bodyMd,
  },
  backupBanner: {
    gap: 8,
  },
  backupBannerTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  backupBannerText: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    lineHeight: 19,
  },
  backupBannerBtns: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  backupBannerPrimary: {
    flex: 1,
    minHeight: 42,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backupBannerPrimaryText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelMd,
  },
  backupBannerLater: {
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backupBannerLaterText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  bodyGoalCard: {
    gap: 12,
  },
  bodyGoalEditBtn: {
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  bodyGoalEditText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelMd,
  },
  bodyGoalStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 20,
    rowGap: 12,
  },
  bodyGoalChip: {
    gap: 2,
    minWidth: 72,
  },
  bodyGoalLabel: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.labelSm,
  },
  bodyGoalValue: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.titleSm,
  },
  bodyGoalDelta: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodySm,
  },
});
