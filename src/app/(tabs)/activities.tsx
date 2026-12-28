import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronRight, Dumbbell, Flame, Footprints, Search, Trophy, X } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/ui/screen-container';
import { SurfaceCard } from '@/components/ui/surface-card';
import {
  Fonts,
  FontSizes,
  Radii,
  TouchTargets,
  type PillarKey,
} from '@/constants/theme';
import { listPrograms } from '@/db/programRepo';
import { usePillarColors, useTheme } from '@/hooks/use-theme';
import {
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  type Category9,
  type EngineType,
  type Pillar4,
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

interface QuickStartTile {
  key: Pillar4;
  title: string;
  subtitle: string;
  pillar: PillarKey;
}

const QUICK_START_TILES: QuickStartTile[] = [
  { key: 'strength', title: 'Gym & Strength', subtitle: 'Sets, reps & weights', pillar: 'strength' },
  { key: 'cardio', title: 'Cardio & Run', subtitle: 'Timer & steady pace', pillar: 'cardio' },
  { key: 'mobility', title: 'Yoga & Mobility', subtitle: 'Guided recovery flow', pillar: 'mobility' },
  { key: 'sports', title: 'Sports & Agility', subtitle: 'Court, field & drills', pillar: 'sports' },
];

function QuickTileIcon({ pillar, color }: { pillar: PillarKey; color: string }) {
  if (pillar === 'strength') {
    return <Dumbbell color={color} size={18} />;
  }
  if (pillar === 'cardio') {
    return <Footprints color={color} size={18} />;
  }
  if (pillar === 'mobility') {
    return <Flame color={color} size={18} />;
  }
  return <Trophy color={color} size={18} />;
}

function ProgramListCard({
  prog,
  onPress,
}: {
  prog: Program;
  onPress: () => void;
}) {
  const theme = useTheme();
  const pillars = usePillarColors();
  const pillar = pillars[prog.pillar4];

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [{ opacity: pressed ? 0.84 : 1 }]}>
      <SurfaceCard style={styles.programCard}>
        <View style={styles.cardTopRow}>
          <View style={styles.cardBadgeGroup}>
            <View style={[styles.badge, { backgroundColor: pillar.container }]}>
              <View style={[styles.dot, { backgroundColor: pillar.color }]} />
              <Text style={[styles.badgeText, { color: pillar.onContainer }]}>
                {pillar.label}
              </Text>
            </View>
            {prog.isCustom ? (
              <View
                style={[
                  styles.customTag,
                  { backgroundColor: theme.primaryContainer },
                ]}>
                <Text style={[styles.customTagText, { color: theme.onPrimaryContainer }]}>
                  Custom
                </Text>
              </View>
            ) : null}
          </View>
          <View style={styles.cardRightMeta}>
            <Text style={[styles.metaMono, { color: theme.onSurfaceVariant }]}>
              {prog.durationMin} min
            </Text>
            <ChevronRight color={theme.onSurfaceVariant} size={16} />
          </View>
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
    </Pressable>
  );
}

export default function ActivitiesScreen() {
  const theme = useTheme();
  const pillars = usePillarColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ engine?: string | string[] }>();
  const rawEngineParam = Array.isArray(params.engine) ? params.engine[0] : params.engine;

  const [selectedCategory, setSelectedCategory] = useState<'all' | Category9>('all');
  const [selectedPillar, setSelectedPillar] = useState<Pillar4 | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [lastEngineParam, setLastEngineParam] = useState<string | undefined>(rawEngineParam);

  if (lastEngineParam !== rawEngineParam) {
    setLastEngineParam(rawEngineParam);
    if (rawEngineParam) {
      setSelectedCategory('all');
      setSelectedPillar(null);
      setSearchQuery('');
    }
  }

  const selectedEngine: EngineType | null =
    rawEngineParam === 'guided_timer' ||
    rawEngineParam === 'set_rep' ||
    rawEngineParam === 'session_log'
      ? rawEngineParam
      : null;
  const [allPrograms, setAllPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void reloadTick;

      listPrograms()
        .then((rows) => {
          if (!active) {
            return;
          }
          setAllPrograms(rows);
          setLoadError(null);
          setLoading(false);
        })
        .catch((err) => {
          if (!active) {
            return;
          }
          setLoadError(err instanceof Error ? err.message : 'Unable to load routines.');
          setLoading(false);
        });

      return () => {
        active = false;
      };
    }, [reloadTick])
  );

  const filteredPrograms = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allPrograms.filter((prog) => {
      if (selectedEngine && prog.engineType !== selectedEngine) {
        return false;
      }
      if (selectedPillar && prog.pillar4 !== selectedPillar) {
        return false;
      }
      if (selectedCategory !== 'all' && prog.category9 !== selectedCategory) {
        return false;
      }
      if (!query) {
        return true;
      }
      const catLabel = CATEGORY_LABELS[prog.category9].toLowerCase();
      return (
        prog.title.toLowerCase().includes(query) ||
        prog.description.toLowerCase().includes(query) ||
        prog.equipment.toLowerCase().includes(query) ||
        catLabel.includes(query)
      );
    });
  }, [allPrograms, selectedEngine, selectedCategory, selectedPillar, searchQuery]);

  const customTemplates = useMemo(
    () => filteredPrograms.filter((p) => p.isCustom),
    [filteredPrograms]
  );

  const guidedPrograms = useMemo(
    () => filteredPrograms.filter((p) => !p.isCustom),
    [filteredPrograms]
  );

  const isDefaultBrowse =
    selectedCategory === 'all' &&
    selectedPillar === null &&
    selectedEngine === null &&
    searchQuery.trim().length === 0;

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: theme.onSurface }]}>Activities</Text>
          <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
            9 categories • Offline library
          </Text>
        </View>
        <View
          style={[
            styles.countPill,
            { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant },
          ]}>
          <Text style={[styles.countText, { color: theme.primary }]}>
            {loading
              ? '...'
              : `${filteredPrograms.length} ${
                  filteredPrograms.length === 1 ? 'Routine' : 'Routines'
                }`}
          </Text>
        </View>
      </View>

      {/* Search Input */}
      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: theme.surfaceContainer,
            borderColor: theme.outlineVariant,
          },
        ]}>
        <Search color={theme.onSurfaceVariant} size={18} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search gym, yoga, running, sports..."
          placeholderTextColor={theme.onSurfaceVariant}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
          style={[styles.searchInput, { color: theme.onSurface }]}
        />
        {searchQuery.length > 0 ? (
          <Pressable
            onPress={() => setSearchQuery('')}
            accessibilityLabel="Clear Search"
            hitSlop={8}
            style={styles.clearBtn}>
            <X color={theme.onSurfaceVariant} size={16} />
          </Pressable>
        ) : null}
      </View>

      {/* 9 Category Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}>
        {CATEGORY_CHIPS.map((chip) => {
          const active = selectedPillar === null && selectedCategory === chip.key;
          const dotColor = chip.pillar ? pillars[chip.pillar].color : theme.primary;
          return (
            <Pressable
              key={chip.key}
              onPress={() => {
                setSelectedPillar(null);
                setSelectedCategory(chip.key);
                if (selectedEngine) {
                  router.setParams({ engine: undefined });
                }
              }}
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

      {/* Section A: Quick-Start 2x2 Grid */}
      {isDefaultBrowse && !loadError ? (
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>Quick Focus</Text>
          <View style={styles.quickGrid}>
            {QUICK_START_TILES.map((tile) => {
              const p = pillars[tile.pillar];
              return (
                <Pressable
                  key={tile.key}
                  onPress={() => {
                    setSelectedCategory('all');
                    setSelectedPillar(tile.key);
                    if (selectedEngine) {
                      router.setParams({ engine: undefined });
                    }
                  }}
                  style={({ pressed }) => [
                    styles.quickTile,
                    {
                      backgroundColor: theme.surfaceContainer,
                      borderColor: theme.outlineVariant,
                      opacity: pressed ? 0.82 : 1,
                    },
                  ]}>
                  <View style={[styles.quickIconCircle, { backgroundColor: p.container }]}>
                    <QuickTileIcon pillar={tile.pillar} color={p.color} />
                  </View>
                  <Text style={[styles.quickTitle, { color: theme.onSurface }]}>
                    {tile.title}
                  </Text>
                  <Text style={[styles.quickSubtitle, { color: theme.onSurfaceVariant }]}>
                    {tile.subtitle}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : selectedPillar ? (
        <View
          style={[
            styles.pillarBanner,
            {
              backgroundColor: pillars[selectedPillar].container,
              borderColor: pillars[selectedPillar].color,
            },
          ]}>
          <View style={styles.pillarBannerLeft}>
            <View
              style={[styles.dot, { backgroundColor: pillars[selectedPillar].color }]}
            />
            <Text
              style={[
                styles.pillarBannerText,
                { color: pillars[selectedPillar].onContainer },
              ]}>
              {pillars[selectedPillar].label} Focus
            </Text>
          </View>
          <Pressable
            onPress={() => setSelectedPillar(null)}
            hitSlop={8}
            style={styles.pillarClearBtn}>
            <X color={pillars[selectedPillar].onContainer} size={14} />
            <Text
              style={[
                styles.pillarBannerText,
                { color: pillars[selectedPillar].onContainer },
              ]}>
              Clear
            </Text>
          </Pressable>
        </View>
      ) : selectedEngine ? (
        <View
          style={[
            styles.pillarBanner,
            {
              backgroundColor: theme.primaryContainer,
              borderColor: theme.primary,
            },
          ]}>
          <View style={styles.pillarBannerLeft}>
            <Text
              style={[
                styles.pillarBannerText,
                { color: theme.onPrimaryContainer },
              ]}>
              {selectedEngine === 'guided_timer'
                ? 'Guided Timer Flows'
                : selectedEngine === 'set_rep'
                  ? 'Set & Rep Routines'
                  : 'Session Logger Activities'}
            </Text>
          </View>
          <Pressable
            onPress={() => router.setParams({ engine: undefined })}
            hitSlop={8}
            style={styles.pillarClearBtn}>
            <X color={theme.onPrimaryContainer} size={14} />
            <Text
              style={[
                styles.pillarBannerText,
                { color: theme.onPrimaryContainer },
              ]}>
              Clear
            </Text>
          </Pressable>
        </View>
      ) : null}

      {loadError ? (
        <SurfaceCard style={styles.programCard}>
          <Text style={[styles.cardTitle, { color: pillars.strength.color }]}>
            Could not load routines
          </Text>
          <Text style={[styles.cardBody, { color: theme.onSurfaceVariant }]}>{loadError}</Text>
          <Pressable
            onPress={() => setReloadTick((t) => t + 1)}
            style={({ pressed }) => [
              styles.resetBtn,
              {
                borderColor: theme.outline,
                backgroundColor: theme.surfaceContainerHigh,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <Text style={[styles.resetBtnText, { color: theme.onSurface }]}>Retry</Text>
          </Pressable>
        </SurfaceCard>
      ) : !loading && filteredPrograms.length === 0 ? (
        <SurfaceCard style={styles.programCard}>
          <Text style={[styles.cardTitle, { color: theme.onSurface }]}>No routines found</Text>
          <Text style={[styles.cardBody, { color: theme.onSurfaceVariant }]}>
            Try another keyword or clear your category filter.
          </Text>
          <Pressable
            onPress={() => {
              setSelectedCategory('all');
              setSelectedPillar(null);
              setSearchQuery('');
              if (selectedEngine) {
                router.setParams({ engine: undefined });
              }
            }}
            style={({ pressed }) => [
              styles.resetBtn,
              {
                borderColor: theme.outline,
                backgroundColor: theme.surfaceContainerHigh,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <Text style={[styles.resetBtnText, { color: theme.onSurface }]}>
              Reset Filters
            </Text>
          </Pressable>
        </SurfaceCard>
      ) : (
        <>
          {/* Section B: My Templates (hidden until user creates or copies a routine) */}
          {customTemplates.length > 0 ? (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>
                  My Templates
                </Text>
                <Text style={[styles.sectionCount, { color: theme.primary }]}>
                  {customTemplates.length}
                </Text>
              </View>
              <View style={styles.list}>
                {customTemplates.map((prog) => (
                  <ProgramListCard
                    key={prog.id}
                    prog={prog}
                    onPress={() =>
                      router.push({ pathname: '/program/[id]', params: { id: prog.id } })
                    }
                  />
                ))}
              </View>
            </View>
          ) : null}

          {/* Section C: Guided Programs List */}
          {guidedPrograms.length > 0 ? (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>
                  Guided Programs
                </Text>
                <Text style={[styles.sectionCount, { color: theme.onSurfaceVariant }]}>
                  {guidedPrograms.length}
                </Text>
              </View>
              <View style={styles.list}>
                {guidedPrograms.map((prog) => (
                  <ProgramListCard
                    key={prog.id}
                    prog={prog}
                    onPress={() =>
                      router.push({ pathname: '/program/[id]', params: { id: prog.id } })
                    }
                  />
                ))}
              </View>
            </View>
          ) : null}
        </>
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    paddingVertical: 10,
  },
  clearBtn: {
    padding: 4,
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
  sectionBlock: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  sectionCount: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelMd,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickTile: {
    width: '48%',
    flexGrow: 1,
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  quickIconCircle: {
    width: 34,
    height: 34,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleSm,
    marginTop: 2,
  },
  quickSubtitle: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
  pillarBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  pillarBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pillarBannerText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  pillarClearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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
    gap: 8,
  },
  cardBadgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  customTag: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  customTagText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelSm,
  },
  cardRightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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
  resetBtn: {
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  resetBtnText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
});
