import { StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/ui/screen-container';
import { SurfaceCard } from '@/components/ui/surface-card';
import {
  Fonts,
  FontSizes,
  Pillars,
  Radii,
  type PillarKey,
} from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const CATEGORIES: { name: string; pillar: PillarKey }[] = [
  { name: 'Gym', pillar: 'strength' },
  { name: 'Strength', pillar: 'strength' },
  { name: 'Bodyweight', pillar: 'strength' },
  { name: 'Home Workout', pillar: 'mobility' },
  { name: 'Cardio', pillar: 'cardio' },
  { name: 'Running', pillar: 'cardio' },
  { name: 'Yoga', pillar: 'mobility' },
  { name: 'Stretching', pillar: 'mobility' },
  { name: 'Sports', pillar: 'sports' },
];

export default function ActivitiesScreen() {
  const theme = useTheme();

  return (
    <ScreenContainer>
      <View>
        <Text style={[styles.title, { color: theme.onSurface }]}>Activities</Text>
        <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
          9 workout categories • Guided programs &amp; quick starts
        </Text>
      </View>

      <View style={styles.chipWrap}>
        {CATEGORIES.map((cat) => {
          const p = Pillars[cat.pillar];
          return (
            <View
              key={cat.name}
              style={[
                styles.chip,
                { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant },
              ]}>
              <View style={[styles.dot, { backgroundColor: p.color }]} />
              <Text style={[styles.chipText, { color: theme.onSurface }]}>{cat.name}</Text>
            </View>
          );
        })}
      </View>

      <SurfaceCard style={styles.tightCard}>
        <Text style={[styles.cardTitle, { color: theme.onSurface }]}>
          Guided Programs Library
        </Text>
        <Text style={[styles.cardBody, { color: theme.onSurfaceVariant }]}>
          Step 1.1 shell ready. In Steps 1.3 &amp; 2.4, SQLite-backed starter routines and search
          filters will populate here.
        </Text>
      </SurfaceCard>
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
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: Radii.full,
  },
  chipText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  tightCard: {
    gap: 8,
  },
  cardTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  cardBody: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    lineHeight: 21,
  },
});
