import { useRouter } from 'expo-router';
import { Play, Settings, Sparkles } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/ui/screen-container';
import { SurfaceCard } from '@/components/ui/surface-card';
import {
  Fonts,
  FontSizes,
  Pillars,
  Radii,
  Spacing,
  TouchTargets,
  type PillarKey,
} from '@/constants/theme';
import { useSettings } from '@/context/settings-context';
import { useTheme } from '@/hooks/use-theme';

const PILLAR_ORDER: PillarKey[] = ['strength', 'cardio', 'mobility', 'sports'];

export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { settings } = useSettings();

  return (
    <ScreenContainer>
      {/* Header & Weekly Goal Pill */}
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={[styles.greeting, { color: theme.onSurface }]}>Ready to move</Text>
          <Text style={[styles.subGreeting, { color: theme.onSurfaceVariant }]}>
            PulseBalance • Ad-Free &amp; Offline
          </Text>
        </View>
        <View style={styles.headerRight}>
          <View
            style={[
              styles.streakPill,
              { backgroundColor: theme.primaryContainer, borderColor: theme.outlineVariant },
            ]}>
            <Text style={[styles.streakText, { color: theme.onPrimaryContainer }]}>
              0/{settings.weeklyGoal} Days
            </Text>
          </View>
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

      {/* Weekly Activity Balance Preview Card */}
      <SurfaceCard>
        <Text style={[styles.cardTitle, { color: theme.onSurface }]}>Weekly Activity Balance</Text>
        <Text style={[styles.cardSubtitle, { color: theme.onSurfaceVariant }]}>
          All 9 activities combine into your 4 weekly pillars.
        </Text>

        <View style={styles.pillarGrid}>
          {PILLAR_ORDER.map((key) => {
            const pillar = Pillars[key];
            return (
              <View key={key} style={styles.pillarItem}>
                <View style={styles.pillarLabelRow}>
                  <View style={[styles.pillarDot, { backgroundColor: pillar.color }]} />
                  <Text style={[styles.pillarName, { color: theme.onSurface }]}>
                    {pillar.label}
                  </Text>
                </View>
                <View style={[styles.barTrack, { backgroundColor: theme.surfaceContainerHigh }]}>
                  <View
                    style={[styles.barFill, { backgroundColor: pillar.color, width: '18%' }]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </SurfaceCard>

      {/* Suggested for Today Preview Card */}
      <SurfaceCard>
        <View style={styles.badgeRow}>
          <View style={[styles.badge, { backgroundColor: Pillars.mobility.container }]}>
            <View style={[styles.pillarDot, { backgroundColor: Pillars.mobility.color }]} />
            <Text style={[styles.badgeText, { color: Pillars.mobility.onContainer }]}>
              Mobility
            </Text>
          </View>
          <View style={styles.aiTag}>
            <Sparkles color={theme.primary} size={14} />
            <Text style={[styles.aiTagText, { color: theme.primary }]}>Suggested</Text>
          </View>
        </View>

        <Text style={[styles.heroCardTitle, { color: theme.onSurface }]}>
          15-Min Hip &amp; Back Recovery Flow
        </Text>
        <Text style={[styles.cardSubtitle, { color: theme.onSurfaceVariant }]}>
          Placeholder preview — smart offline suggestions arrive in Step 2.2.
        </Text>

        <Pressable
          onPress={() => router.push('/(tabs)/activities')}
          style={({ pressed }) => [
            styles.primaryBtn,
            { backgroundColor: theme.primary, opacity: pressed ? 0.88 : 1 },
          ]}>
          <Play color={theme.onPrimary} size={18} fill={theme.onPrimary} />
          <Text style={[styles.primaryBtnText, { color: theme.onPrimary }]}>
            Explore Activities
          </Text>
        </Pressable>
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
          <Text style={[styles.secondaryBtnText, { color: theme.onSurface }]}>+ Log Workout</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/(tabs)/progress')}
          style={({ pressed }) => [
            styles.secondaryBtn,
            {
              borderColor: theme.outlineVariant,
              backgroundColor: theme.surfaceContainer,
              opacity: pressed ? 0.8 : 1,
            },
          ]}>
          <Text style={[styles.secondaryBtnText, { color: theme.onSurface }]}>View Progress</Text>
        </Pressable>
      </View>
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
  barTrack: {
    height: 8,
    borderRadius: Radii.full,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
