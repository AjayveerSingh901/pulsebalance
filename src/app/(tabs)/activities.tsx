import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/ui/screen-container';
import { SurfaceCard } from '@/components/ui/surface-card';
import { Fonts, FontSizes, Pillars, Radii, type PillarKey } from '@/constants/theme';
import { listPrograms } from '@/db/programRepo';
import { useTheme } from '@/hooks/use-theme';
import {
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  type Category9,
  type Program,
} from '@/types/workout';

const CATEGORY_CHIPS: { key: 'all' | Category9; label: string; pillar?: PillarKey }[] = [
  { key: 'all', label: 'All' },
  { key: 'gym', label: CATEGORY_LABELS.gym, pillar: 'strength' },
  { key: 'strength', label: CATEGORY_LABELS.strength, pillar: 'strength' },
  { key: 'bodyweight', label: CATEGORY_LABELS.bodyweight, pillar: 'strength' },
  { key: 'home', label: CATEGORY_LABELS.home, pillar: 'mobility' },
  { key: 'cardio', label: CATEGORY_LABELS.cardio, pillar: 'cardio' },
  { key: 'running', label: CATEGORY_LABELS.running, pillar: 'cardio' },
  { key: 'yoga', label: CATEGORY_LABELS.yoga, pillar: 'mobility' },
  { key: 'stretching', label: CATEGORY_LABELS.stretching, pillar: 'mobility' },
  { key: 'sports', label: CATEGORY_LABELS.sports, pillar: 'sports' },
];

export default function ActivitiesScreen() {
  const theme = useTheme();
  const [selectedCategory, setSelectedCategory] = useState<'all' | Category9>('all');
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listPrograms(selectedCategory === 'all' ? {} : { category9: selectedCategory })
      .then((rows) => {
        if (active) {
          setPrograms(rows);
          setLoadError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load routines.');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [selectedCategory]);

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: theme.onSurface }]}>Activities</Text>
          <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
            9 workout categories • Offline starter library
          </Text>
        </View>
        <View
          style={[
            styles.countPill,
            { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant },
          ]}>
          <Text style={[styles.countText, { color: theme.primary }]}>
            {loading ? '...' : `${programs.length} Routines`}
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}>
        {CATEGORY_CHIPS.map((chip) => {
          const active = selectedCategory === chip.key;
          const dotColor = chip.pillar ? Pillars[chip.pillar].color : theme.primary;
          return (
            <Pressable
              key={chip.key}
              onPress={() => setSelectedCategory(chip.key)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.primary : theme.surfaceContainer,
                  borderColor: active ? theme.primary : theme.outlineVariant,
                },
              ]}>
              {chip.pillar && (
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: active ? theme.onPrimary : dotColor },
                  ]}
                />
              )}
              <Text
                style={[
                  styles.chipText,
                  { color: active ? theme.onPrimary : theme.onSurface },
                ]}>
                {chip.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {loadError ? (
        <SurfaceCard style={styles.programCard}>
          <Text style={[styles.cardTitle, { color: Pillars.strength.color }]}>
            Could not load routines
          </Text>
          <Text style={[styles.cardBody, { color: theme.onSurfaceVariant }]}>{loadError}</Text>
        </SurfaceCard>
      ) : !loading && programs.length === 0 ? (
        <SurfaceCard style={styles.programCard}>
          <Text style={[styles.cardTitle, { color: theme.onSurface }]}>No routines found</Text>
          <Text style={[styles.cardBody, { color: theme.onSurfaceVariant }]}>
            Try another category chip above.
          </Text>
        </SurfaceCard>
      ) : (
        <View style={styles.list}>
          {programs.map((prog) => {
            const pillar = Pillars[prog.pillar4];
            return (
              <SurfaceCard key={prog.id} style={styles.programCard}>
                <View style={styles.cardTopRow}>
                  <View style={[styles.badge, { backgroundColor: pillar.container }]}>
                    <View style={[styles.dot, { backgroundColor: pillar.color }]} />
                    <Text style={[styles.badgeText, { color: pillar.onContainer }]}>
                      {pillar.label}
                    </Text>
                  </View>
                  <Text style={[styles.metaMono, { color: theme.onSurfaceVariant }]}>
                    {prog.durationMin} min
                  </Text>
                </View>

                <Text style={[styles.cardTitle, { color: theme.onSurface }]}>{prog.title}</Text>
                <Text style={[styles.cardBody, { color: theme.onSurfaceVariant }]}>
                  {prog.description}
                </Text>

                <Text style={[styles.cardFooter, { color: theme.onSurfaceVariant }]}>
                  {CATEGORY_LABELS[prog.category9]} • {DIFFICULTY_LABELS[prog.difficulty]} •{' '}
                  {prog.equipment}
                </Text>
              </SurfaceCard>
            );
          })}
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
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
  countPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  countText: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelMd,
  },
  chipRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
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
  list: {
    gap: 12,
  },
  programCard: {
    gap: 8,
  },
  cardTopRow: {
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
  metaMono: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelMd,
  },
  cardTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  cardBody: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    lineHeight: 20,
  },
  cardFooter: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelSm,
    marginTop: 2,
  },
});
