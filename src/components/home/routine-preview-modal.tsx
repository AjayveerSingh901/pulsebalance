import { X } from 'lucide-react-native';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Fonts,
  FontSizes,
  Pillars,
  Radii,
  Spacing,
  TouchTargets,
} from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatClockSec, formatDurationLabel } from '@/services/unitConverter';
import {
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  type Program,
  type ProgramWithItems,
} from '@/types/workout';

interface RoutinePreviewModalProps {
  visible: boolean;
  program: Program | null;
  details: ProgramWithItems | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onBrowseAll: () => void;
}

function formatWorkDuration(workSec: number): string {
  if (workSec > 60 && workSec % 60 !== 0) {
    return formatClockSec(workSec);
  }
  return formatDurationLabel(workSec);
}

export function RoutinePreviewModal({
  visible,
  program,
  details,
  loading,
  error,
  onClose,
  onBrowseAll,
}: RoutinePreviewModalProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const activeProgram = details ?? program;
  const pillar = activeProgram ? Pillars[activeProgram.pillar4] : Pillars.mobility;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={() => undefined}
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surfaceContainer,
              borderColor: theme.outlineVariant,
              paddingBottom: Math.max(Spacing.four, insets.bottom + 8),
            },
          ]}>
          <View style={styles.topRow}>
            {activeProgram ? (
              <View style={styles.badgeGroup}>
                <View style={[styles.badge, { backgroundColor: pillar.container }]}>
                  <View style={[styles.dot, { backgroundColor: pillar.color }]} />
                  <Text style={[styles.badgeText, { color: pillar.onContainer }]}>
                    {CATEGORY_LABELS[activeProgram.category9]}
                  </Text>
                </View>
                <View
                  style={[
                    styles.metaPill,
                    { backgroundColor: theme.surfaceContainerHigh },
                  ]}>
                  <Text style={[styles.metaMono, { color: theme.onSurface }]}>
                    {activeProgram.durationMin}m
                  </Text>
                </View>
              </View>
            ) : (
              <View />
            )}

            <Pressable
              onPress={onClose}
              accessibilityLabel="Close Routine Preview"
              style={({ pressed }) => [
                styles.closeBtn,
                {
                  backgroundColor: theme.surfaceContainerHigh,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}>
              <X color={theme.onSurface} size={18} />
            </Pressable>
          </View>

          {activeProgram ? (
            <>
              <Text style={[styles.title, { color: theme.onSurface }]}>
                {activeProgram.title}
              </Text>
              <Text style={[styles.description, { color: theme.onSurfaceVariant }]}>
                {activeProgram.description}
              </Text>
              <Text style={[styles.metaLine, { color: theme.onSurfaceVariant }]}>
                {DIFFICULTY_LABELS[activeProgram.difficulty]} • {activeProgram.equipment}
              </Text>
            </>
          ) : null}

          <View
            style={[
              styles.divider,
              { backgroundColor: theme.outlineVariant },
            ]}
          />

          <Text style={[styles.sectionHeading, { color: theme.onSurface }]}>
            Workout Movements
          </Text>

          <ScrollView
            style={styles.listScroll}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}>
            {loading ? (
              <View style={styles.centerBox}>
                <ActivityIndicator color={theme.primary} />
                <Text style={[styles.hintText, { color: theme.onSurfaceVariant }]}>
                  Loading exercises...
                </Text>
              </View>
            ) : error ? (
              <Text style={[styles.errorText, { color: Pillars.strength.color }]}>
                {error}
              </Text>
            ) : details && details.items.length > 0 ? (
              details.items.map((item, idx) => {
                const isSetRep = activeProgram?.engineType === 'set_rep';
                const prescription = isSetRep
                  ? `${item.targetSets} × ${item.targetReps} reps`
                  : item.workSec > 0
                    ? formatWorkDuration(item.workSec)
                    : `${item.targetSets} round`;
                const restSuffix =
                  item.restSec > 0 ? ` • ${item.restSec}s rest` : '';

                return (
                  <View
                    key={item.id}
                    style={[
                      styles.itemCard,
                      {
                        backgroundColor: theme.surfaceContainerHigh,
                        borderColor: theme.outlineVariant,
                      },
                    ]}>
                    <View style={styles.itemHeader}>
                      <Text style={[styles.itemIndex, { color: theme.primary }]}>
                        {String(idx + 1).padStart(2, '0')}
                      </Text>
                      <Text
                        style={[styles.itemTitle, { color: theme.onSurface }]}
                        numberOfLines={2}>
                        {item.exerciseName}
                      </Text>
                    </View>
                    <Text style={[styles.itemRx, { color: theme.onSurface }]}>
                      {prescription}
                      {restSuffix}
                    </Text>
                    {item.formCue ? (
                      <Text style={[styles.itemCue, { color: theme.onSurfaceVariant }]}>
                        {item.formCue}
                      </Text>
                    ) : null}
                  </View>
                );
              })
            ) : (
              <Text style={[styles.hintText, { color: theme.onSurfaceVariant }]}>
                Open-ended activity — log duration, distance, and effort in the Session Logger.
              </Text>
            )}
          </ScrollView>

          <View
            style={[
              styles.phaseNote,
              {
                backgroundColor: theme.surfaceContainerHigh,
                borderColor: theme.outlineVariant,
              },
            ]}>
            <Text style={[styles.hintText, { color: theme.onSurfaceVariant }]}>
              Guided &amp; Set-Rep Workout Players launch in Phases 3–4.
            </Text>
          </View>

          <View style={styles.footerRow}>
            <Pressable
              onPress={onBrowseAll}
              style={({ pressed }) => [
                styles.secondaryBtn,
                {
                  borderColor: theme.outlineVariant,
                  backgroundColor: theme.surface,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}>
              <Text style={[styles.secondaryBtnText, { color: theme.onSurface }]}>
                Browse Activities
              </Text>
            </Pressable>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: theme.primary, opacity: pressed ? 0.88 : 1 },
              ]}>
              <Text style={[styles.primaryBtnText, { color: theme.onPrimary }]}>
                Got It
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.four,
    maxHeight: '86%',
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  badgeGroup: {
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
  dot: {
    width: 8,
    height: 8,
    borderRadius: Radii.full,
  },
  badgeText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelSm,
  },
  metaPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  metaMono: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelSm,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.headlineMd,
    lineHeight: 28,
  },
  description: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    lineHeight: 20,
  },
  metaLine: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodySm,
  },
  divider: {
    height: 1,
    marginVertical: 2,
  },
  sectionHeading: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleSm,
  },
  listScroll: {
    maxHeight: 250,
  },
  listContent: {
    gap: 8,
    paddingBottom: 4,
  },
  centerBox: {
    paddingVertical: 24,
    alignItems: 'center',
    gap: 8,
  },
  itemCard: {
    padding: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: 4,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemIndex: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.labelSm,
  },
  itemTitle: {
    flex: 1,
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.bodyMd,
  },
  itemRx: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelSm,
  },
  itemCue: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    lineHeight: 17,
  },
  phaseNote: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.default,
    borderWidth: 1,
  },
  hintText: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    lineHeight: 18,
  },
  errorText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodySm,
    paddingVertical: 12,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  secondaryBtnText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  primaryBtn: {
    flex: 1,
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  primaryBtnText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelLg,
  },
});
