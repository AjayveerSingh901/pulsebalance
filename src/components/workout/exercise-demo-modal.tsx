import { ArrowRight, Maximize2, X } from 'lucide-react-native';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  Fonts,
  FontSizes,
  Radii,
  Spacing,
  TouchTargets,
} from '@/constants/theme';
import { getExerciseIllustration } from '@/constants/exerciseMedia';
import { useOptionalSettings } from '@/context/settings-context';
import { useTheme } from '@/hooks/use-theme';
import type { AthleteStyle } from '@/types/workout';

export interface ExerciseDemoInfo {
  exerciseId: string | null;
  name: string;
  equipment?: string;
  formCue?: string;
  note?: string;
}

interface ExerciseThumbnailProps {
  exerciseId: string | null | undefined;
  width?: number;
  fill?: boolean;
  onPress?: () => void;
  showExpandHint?: boolean;
  styleOverride?: AthleteStyle;
}

/**
 * Crisp 16:9 OLED-framed exercise illustration thumbnail.
 * Renders null when no artwork is registered yet (zero empty placeholder boxes).
 */
export function ExerciseThumbnail({
  exerciseId,
  width = 88,
  fill = false,
  onPress,
  showExpandHint = false,
  styleOverride,
}: ExerciseThumbnailProps) {
  const theme = useTheme();
  const settingsCtx = useOptionalSettings();
  const athleteStyle = styleOverride ?? settingsCtx?.settings.athleteStyle ?? 'male';
  const source = getExerciseIllustration(exerciseId, athleteStyle);
  if (!source) {
    return null;
  }
  const height = Math.round((width * 9) / 16);

  const frame = (
    <View
      style={[
        styles.thumbFrame,
        fill ? styles.thumbFill : { width, height },
        { borderColor: theme.outlineVariant },
      ]}>
      <Image source={source} style={styles.thumbImage} resizeMode="cover" />
      {showExpandHint ? (
        <View style={styles.expandBadge}>
          <Maximize2 color="#C8F550" size={11} />
        </View>
      ) : null}
    </View>
  );

  if (!onPress) {
    return frame;
  }

  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel="View form demonstration"
      style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}>
      {frame}
    </Pressable>
  );
}

interface ExerciseDemoModalProps {
  demo: ExerciseDemoInfo | null;
  onClose: () => void;
}

/**
 * Full-width tap-to-zoom form demo modal displaying the 16:9 Start -> End diagram
 * alongside clean Lexend labels, equipment, optional round note, and form cue.
 */
export function ExerciseDemoModal({ demo, onClose }: ExerciseDemoModalProps) {
  const theme = useTheme();
  const settingsCtx = useOptionalSettings();
  const athleteStyle = settingsCtx?.settings.athleteStyle ?? 'male';
  const source = demo ? getExerciseIllustration(demo.exerciseId, athleteStyle) : null;

  return (
    <Modal
      visible={demo !== null && source !== null}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close form demo"
        />
        {demo && source ? (
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.surfaceContainer,
                borderColor: theme.outlineVariant,
              },
            ]}>
            <View style={styles.headerRow}>
              <View style={styles.headerText}>
                <Text
                  style={[styles.title, { color: theme.onSurface }]}
                  numberOfLines={2}>
                  {demo.name}
                </Text>
                {demo.equipment ? (
                  <Text
                    style={[styles.equip, { color: theme.onSurfaceVariant }]}>
                    {demo.equipment}
                  </Text>
                ) : null}
              </View>
              <Pressable
                onPress={onClose}
                accessibilityLabel="Close"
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

            <View
              style={[
                styles.heroFrame,
                { borderColor: theme.outlineVariant },
              ]}>
              <Image
                source={source}
                style={styles.heroImage}
                resizeMode="contain"
              />
            </View>

            <View style={styles.legendRow}>
              <View
                style={[
                  styles.legendPill,
                  {
                    backgroundColor: theme.surfaceContainerHigh,
                    borderColor: theme.outlineVariant,
                  },
                ]}>
                <Text style={[styles.legendText, { color: theme.primary }]}>START</Text>
              </View>
              <ArrowRight color={theme.primary} size={14} />
              <View
                style={[
                  styles.legendPill,
                  {
                    backgroundColor: theme.surfaceContainerHigh,
                    borderColor: theme.outlineVariant,
                  },
                ]}>
                <Text style={[styles.legendText, { color: theme.primary }]}>END</Text>
              </View>
            </View>

            {demo.note ? (
              <Text style={[styles.noteText, { color: theme.primary }]}>
                {demo.note}
              </Text>
            ) : null}

            {demo.formCue ? (
              <Text style={[styles.cueText, { color: theme.onSurfaceVariant }]}>
                {demo.formCue}
              </Text>
            ) : null}

            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.doneBtn,
                {
                  backgroundColor: theme.primary,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}>
              <Text style={[styles.doneText, { color: theme.onPrimary }]}>
                Got It
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  thumbFrame: {
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#0F1115',
    borderWidth: 1,
  },
  thumbFill: {
    flex: 1,
    aspectRatio: 16 / 9,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  expandBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(15, 17, 21, 0.82)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.four,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.headlineMd,
    lineHeight: 28,
  },
  equip: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodySm,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroFrame: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: Radii.md,
    overflow: 'hidden',
    backgroundColor: '#0F1115',
    borderWidth: 1,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  legendPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  legendText: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.labelSm,
    letterSpacing: 0.6,
  },
  noteText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodySm,
    textAlign: 'center',
  },
  cueText: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    lineHeight: 21,
    textAlign: 'center',
  },
  doneBtn: {
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  doneText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelLg,
  },
});
