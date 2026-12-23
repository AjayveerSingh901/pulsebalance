import { useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { SurfaceCard } from '@/components/ui/surface-card';
import { Fonts, FontSizes, Radii, Spacing } from '@/constants/theme';
import type { TrackedExerciseOption } from '@/db/sessionRepo';
import { usePillarColors, useTheme } from '@/hooks/use-theme';
import type {
  ExerciseTrendSeries,
  WeeklyMinutesPoint,
} from '@/services/chartService';
import { toDisplayWeight } from '@/services/unitConverter';
import type { WeightUnit } from '@/types/workout';

const BAR_CHART_HEIGHT = 132;
const LINE_CHART_HEIGHT = 148;

interface WeeklyMinutesBarChartProps {
  points: WeeklyMinutesPoint[];
}

export function WeeklyMinutesBarChart({ points }: WeeklyMinutesBarChartProps) {
  const theme = useTheme();
  const [chartWidth, setChartWidth] = useState(290);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 120) {
      setChartWidth(w);
    }
  };

  const hasAny = points.some((p) => p.totalMinutes > 0);
  const maxMin = Math.max(
    10,
    ...points.map((p) => p.totalMinutes)
  );
  const niceMax = Math.ceil(maxMin / 10) * 10;

  const padTop = 14;
  const padBottom = 26;
  const plotH = BAR_CHART_HEIGHT - padTop - padBottom;
  const count = Math.max(1, points.length);
  const slotW = chartWidth / count;
  const barW = Math.min(26, Math.max(12, slotW - 10));

  const defaultSelected =
    points.find((p) => p.weekStartKey === selectedKey) ??
    [...points].reverse().find((p) => p.totalMinutes > 0) ??
    points[points.length - 1] ??
    null;

  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: theme.onSurface }]}>
            Weekly Activity
          </Text>
          <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
            {defaultSelected
              ? `${defaultSelected.rangeLabel}: ${defaultSelected.totalMinutes}m • ${defaultSelected.sessionCount} ${
                  defaultSelected.sessionCount === 1 ? 'session' : 'sessions'
                }`
              : 'Last 8 weeks'}
          </Text>
        </View>
        <View
          style={[
            styles.unitPill,
            { backgroundColor: theme.surfaceContainerHigh },
          ]}>
          <Text style={[styles.unitPillText, { color: theme.onSurfaceVariant }]}>
            8w • min
          </Text>
        </View>
      </View>

      {!hasAny ? (
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyText, { color: theme.onSurfaceVariant }]}>
            Complete your first workout to see your 8-week active minutes chart.
          </Text>
        </View>
      ) : (
        <View style={styles.chartWrap} onLayout={handleLayout}>
          <Svg width={chartWidth} height={BAR_CHART_HEIGHT}>
            <Line
              x1={0}
              y1={padTop}
              x2={chartWidth}
              y2={padTop}
              stroke={theme.outlineVariant}
              strokeDasharray="4 4"
              strokeWidth={1}
            />
            <Line
              x1={0}
              y1={padTop + plotH}
              x2={chartWidth}
              y2={padTop + plotH}
              stroke={theme.outlineVariant}
              strokeWidth={1}
            />

            {points.map((p, idx) => {
              const ratio = p.totalMinutes > 0 ? p.totalMinutes / niceMax : 0;
              const h = p.totalMinutes > 0 ? Math.max(6, Math.round(ratio * plotH)) : 4;
              const x = idx * slotW + (slotW - barW) / 2;
              const y = padTop + plotH - h;
              const isSelected = defaultSelected?.weekStartKey === p.weekStartKey;
              const fill =
                p.totalMinutes === 0
                  ? theme.surfaceContainerHigh
                  : isSelected
                    ? theme.primary
                    : theme.outline;

              return (
                <Rect
                  key={p.weekStartKey}
                  x={x}
                  y={y}
                  width={barW}
                  height={h}
                  rx={5}
                  ry={5}
                  fill={fill}
                  opacity={p.totalMinutes === 0 ? 0.65 : isSelected ? 1 : 0.72}
                />
              );
            })}

            {points.map((p, idx) => {
              const cx = idx * slotW + slotW / 2;
              const isSelected = defaultSelected?.weekStartKey === p.weekStartKey;
              return (
                <SvgText
                  key={`lbl-${p.weekStartKey}`}
                  x={cx}
                  y={BAR_CHART_HEIGHT - 6}
                  fill={isSelected ? theme.onSurface : theme.onSurfaceVariant}
                  fontSize={10}
                  fontFamily={isSelected ? Fonts.bodySemiBold : Fonts.body}
                  textAnchor="middle">
                  {p.label}
                </SvgText>
              );
            })}
          </Svg>

          {/* Accessible tap targets overlay */}
          <View style={styles.tapOverlay}>
            {points.map((p) => (
              <Pressable
                key={`tap-${p.weekStartKey}`}
                style={styles.tapCol}
                onPress={() => setSelectedKey(p.weekStartKey)}
                accessibilityLabel={`${p.rangeLabel}: ${p.totalMinutes} minutes`}
              />
            ))}
          </View>
        </View>
      )}
    </SurfaceCard>
  );
}

interface ExerciseTrendLineChartProps {
  exercises: TrackedExerciseOption[];
  selectedExerciseId: string | null;
  onSelectExercise: (exerciseId: string) => void;
  series: ExerciseTrendSeries;
  weightUnit: WeightUnit;
}

function formatTrendValue(
  value: number | null,
  metric: 'weight' | 'reps',
  unit: WeightUnit
): string {
  if (value === null || !Number.isFinite(value)) {
    return '—';
  }
  if (metric === 'reps') {
    return `${Math.round(value)} reps`;
  }
  return `${toDisplayWeight(value, unit)} ${unit}`;
}

export function ExerciseTrendLineChart({
  exercises,
  selectedExerciseId,
  onSelectExercise,
  series,
  weightUnit,
}: ExerciseTrendLineChartProps) {
  const theme = useTheme();
  const pillars = usePillarColors();
  const [chartWidth, setChartWidth] = useState(290);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 120) {
      setChartWidth(w);
    }
  };

  const accent = pillars.strength.color;
  const pts = series.points;
  const displayValues = pts.map((p) =>
    series.metric === 'weight' ? toDisplayWeight(p.value, weightUnit) : p.value
  );

  const padX = 24;
  const padTop = 22;
  const padBottom = 28;
  const plotW = Math.max(40, chartWidth - padX * 2);
  const plotH = LINE_CHART_HEIGHT - padTop - padBottom;

  const minVal = displayValues.length > 0 ? Math.min(...displayValues) : 0;
  const maxVal = displayValues.length > 0 ? Math.max(...displayValues) : 10;
  const span = Math.max(1, maxVal - minVal);
  const lowBound = Math.max(0, minVal - span * 0.25);
  const highBound = maxVal + span * 0.25;
  const ySpan = Math.max(1, highBound - lowBound);

  const coords = pts.map((p, idx) => {
    const val = displayValues[idx];
    const x =
      pts.length === 1
        ? chartWidth / 2
        : padX + (idx / (pts.length - 1)) * plotW;
    const y = padTop + plotH - ((val - lowBound) / ySpan) * plotH;
    return { x, y, val, label: p.label, key: p.sessionId };
  });

  const linePath =
    coords.length > 1
      ? coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ')
      : '';

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x} ${padTop + plotH} L ${coords[0].x} ${padTop + plotH} Z`
      : '';

  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: theme.onSurface }]}>
            Exercise Trend
          </Text>
          <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
            {series.metric === 'weight'
              ? `Best weight per session (${weightUnit})`
              : 'Best reps per session'}
          </Text>
        </View>
        {series.bestValue !== null ? (
          <View
            style={[
              styles.bestPill,
              {
                backgroundColor: theme.primaryContainer,
                borderColor: theme.primary,
              },
            ]}>
            <Text style={[styles.bestPillText, { color: theme.primary }]}>
              Best {formatTrendValue(series.bestValue, series.metric, weightUnit)}
            </Text>
          </View>
        ) : null}
      </View>

      {exercises.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyText, { color: theme.onSurfaceVariant }]}>
            Log a Strength workout to track weight and rep trends over time.
          </Text>
        </View>
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pillRow}>
            {exercises.map((ex) => {
              const active = ex.exerciseId === selectedExerciseId;
              return (
                <Pressable
                  key={ex.exerciseId}
                  onPress={() => onSelectExercise(ex.exerciseId)}
                  style={[
                    styles.exPill,
                    {
                      backgroundColor: active
                        ? theme.primary
                        : theme.surfaceContainerHigh,
                      borderColor: active ? theme.primary : theme.outlineVariant,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.exPillText,
                      { color: active ? theme.onPrimary : theme.onSurface },
                    ]}
                    numberOfLines={1}>
                    {ex.exerciseName}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {coords.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyText, { color: theme.onSurfaceVariant }]}>
                No completed sets logged for this exercise yet.
              </Text>
            </View>
          ) : (
            <View style={styles.chartWrap} onLayout={handleLayout}>
              <Svg width={chartWidth} height={LINE_CHART_HEIGHT}>
                <Line
                  x1={padX}
                  y1={padTop}
                  x2={chartWidth - padX}
                  y2={padTop}
                  stroke={theme.outlineVariant}
                  strokeDasharray="4 4"
                  strokeWidth={1}
                />
                <Line
                  x1={padX}
                  y1={padTop + plotH}
                  x2={chartWidth - padX}
                  y2={padTop + plotH}
                  stroke={theme.outlineVariant}
                  strokeWidth={1}
                />

                {areaPath ? (
                  <Path d={areaPath} fill={accent} fillOpacity={0.14} />
                ) : null}
                {linePath ? (
                  <Path
                    d={linePath}
                    fill="none"
                    stroke={accent}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ) : null}

                {coords.map((c, idx) => {
                  const isLast = idx === coords.length - 1;
                  return (
                    <Circle
                      key={`dot-${c.key}`}
                      cx={c.x}
                      cy={c.y}
                      r={isLast ? 5 : 4}
                      fill={isLast ? theme.primary : accent}
                      stroke={theme.surfaceContainer}
                      strokeWidth={2}
                    />
                  );
                })}

                {coords.map((c, idx) => {
                  const isLast = idx === coords.length - 1;
                  const showValLabel =
                    coords.length <= 6 || idx === 0 || isLast;
                  return showValLabel ? (
                    <SvgText
                      key={`val-${c.key}`}
                      x={c.x}
                      y={c.y - 10}
                      fill={isLast ? theme.primary : theme.onSurface}
                      fontSize={10}
                      fontFamily={Fonts.monoBold}
                      textAnchor="middle">
                      {String(c.val)}
                    </SvgText>
                  ) : null;
                })}

                {coords.map((c, idx) => {
                  const showDate =
                    coords.length <= 6 ||
                    idx === 0 ||
                    idx === coords.length - 1 ||
                    idx === Math.floor(coords.length / 2);
                  return showDate ? (
                    <SvgText
                      key={`dt-${c.key}`}
                      x={c.x}
                      y={LINE_CHART_HEIGHT - 8}
                      fill={theme.onSurfaceVariant}
                      fontSize={10}
                      fontFamily={Fonts.body}
                      textAnchor="middle">
                      {c.label}
                    </SvgText>
                  ) : null;
                })}
              </Svg>
            </View>
          )}

          {coords.length === 1 ? (
            <Text style={[styles.singleHint, { color: theme.onSurfaceVariant }]}>
              Log 2+ sessions of this exercise to draw a progression trend line.
            </Text>
          ) : null}
        </>
      )}
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.two + 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  headerTextWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  subtitle: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
  unitPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  unitPillText: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelSm,
  },
  bestPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  bestPillText: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.labelSm,
  },
  chartWrap: {
    width: '100%',
    position: 'relative',
  },
  tapOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  tapCol: {
    flex: 1,
  },
  pillRow: {
    gap: 8,
    paddingVertical: 2,
  },
  exPill: {
    maxWidth: 180,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  exPillText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  emptyBox: {
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    textAlign: 'center',
    lineHeight: 19,
  },
  singleHint: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    textAlign: 'center',
    marginTop: -4,
  },
});
