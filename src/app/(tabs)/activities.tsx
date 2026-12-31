import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  Footprints,
  Maximize2,
  Search,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react-native';
import {
  type ComponentRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ScreenContainer } from '@/components/ui/screen-container';
import {
  SegmentedControl,
  type SegmentedOption,
} from '@/components/ui/segmented-control';
import { SurfaceCard } from '@/components/ui/surface-card';
import {
  ExerciseDemoModal,
  ExerciseThumbnail,
  type ExerciseDemoInfo,
} from '@/components/workout/exercise-demo-modal';
import {
  EXERCISE_COLLECTIONS,
  NEW_EXERCISE_IDS,
  getExerciseCollection,
  type ExerciseCollectionKey,
} from '@/constants/exerciseCollections';
import {
  Fonts,
  FontSizes,
  Radii,
  TouchTargets,
  type PillarKey,
} from '@/constants/theme';
import { listExercises, listPrograms } from '@/db/programRepo';
import { usePillarColors, useTheme } from '@/hooks/use-theme';
import {
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  type Category9,
  type EngineType,
  type Exercise,
  type Pillar4,
  type Program,
} from '@/types/workout';

type ActivitiesMode = 'routines' | 'exercises';

const MAX_EXERCISE_SEARCH_RESULTS = 40;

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

function ExerciseBrowseCard({
  exercise,
  onPress,
}: {
  exercise: Exercise;
  onPress: () => void;
}) {
  const theme = useTheme();
  const pillars = usePillarColors();
  const pillar = pillars[exercise.pillar4];
  const isNew = NEW_EXERCISE_IDS.has(exercise.id);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [{ opacity: pressed ? 0.84 : 1 }]}>
      <SurfaceCard style={styles.exerciseCard}>
        <View style={styles.exerciseRow}>
          <ExerciseThumbnail exerciseId={exercise.id} width={96} />
          <View style={styles.exerciseBody}>
            <View style={styles.exerciseNameRow}>
              <Text
                style={[styles.exerciseName, { color: theme.onSurface }]}
                numberOfLines={2}>
                {exercise.name}
              </Text>
              {isNew ? (
                <View
                  style={[
                    styles.newBadge,
                    { backgroundColor: theme.primaryContainer, borderColor: theme.primary },
                  ]}>
                  <Text style={[styles.newBadgeText, { color: theme.primary }]}>
                    NEW
                  </Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.exerciseMeta, { color: theme.onSurfaceVariant }]}>
              {exercise.equipment} •{' '}
              <Text style={{ color: pillar.color }}>{pillar.label}</Text>
            </Text>
            {exercise.formCue ? (
              <Text
                style={[styles.exerciseCue, { color: theme.onSurfaceVariant }]}
                numberOfLines={2}>
                {exercise.formCue}
              </Text>
            ) : null}
          </View>
          <Maximize2 color={theme.primary} size={14} />
        </View>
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

  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const [mode, setMode] = useState<ActivitiesMode>('routines');
  const [selectedCollectionKey, setSelectedCollectionKey] =
    useState<ExerciseCollectionKey | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [mode, selectedCollectionKey]);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [demoInfo, setDemoInfo] = useState<ExerciseDemoInfo | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<'all' | Category9>('all');
  const [selectedPillar, setSelectedPillar] = useState<Pillar4 | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [lastEngineParam, setLastEngineParam] = useState<string | undefined>(rawEngineParam);

  if (lastEngineParam !== rawEngineParam) {
    setLastEngineParam(rawEngineParam);
    if (rawEngineParam) {
      setMode('routines');
      setSelectedCollectionKey(null);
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
  const [allExercises, setAllExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void reloadTick;

      Promise.all([listPrograms(), listExercises()])
        .then(([progs, exs]) => {
          if (!active) {
            return;
          }
          setAllPrograms(progs);
          setAllExercises(exs);
          setLoadError(null);
          setLoading(false);
        })
        .catch((err) => {
          if (!active) {
            return;
          }
          setLoadError(err instanceof Error ? err.message : 'Unable to load library.');
          setLoading(false);
        });

      return () => {
        active = false;
      };
    }, [reloadTick])
  );

  const exerciseById = useMemo(
    () => new Map(allExercises.map((e) => [e.id, e])),
    [allExercises]
  );

  const programById = useMemo(
    () => new Map(allPrograms.map((p) => [p.id, p])),
    [allPrograms]
  );

  const selectedCollection = selectedCollectionKey
    ? getExerciseCollection(selectedCollectionKey)
    : undefined;

  const collectionExercises = useMemo(() => {
    if (!selectedCollection) {
      return [];
    }
    const q = exerciseSearch.trim().toLowerCase();
    return selectedCollection.exerciseIds
      .map((id) => exerciseById.get(id))
      .filter((e): e is Exercise => Boolean(e))
      .filter((ex) => {
        if (!q) {
          return true;
        }
        return (
          ex.name.toLowerCase().includes(q) ||
          ex.equipment.toLowerCase().includes(q) ||
          ex.formCue.toLowerCase().includes(q)
        );
      });
  }, [selectedCollection, exerciseById, exerciseSearch]);

  const searchedAllExercises = useMemo(() => {
    const q = exerciseSearch.trim().toLowerCase();
    if (!q) {
      return [];
    }
    return allExercises.filter(
      (ex) =>
        ex.name.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q) ||
        ex.formCue.toLowerCase().includes(q)
    );
  }, [allExercises, exerciseSearch]);

  useFocusEffect(
    useCallback(() => {
      if (mode !== 'exercises' || selectedCollectionKey === null) {
        return undefined;
      }
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        setSelectedCollectionKey(null);
        setExerciseSearch('');
        return true;
      });
      return () => sub.remove();
    }, [mode, selectedCollectionKey])
  );

  const modeOptions: SegmentedOption<ActivitiesMode>[] = useMemo(
    () => [
      {
        value: 'routines',
        label: loading ? 'Routines' : `Routines (${allPrograms.length})`,
      },
      {
        value: 'exercises',
        label: loading ? 'Exercises' : `Exercises (${allExercises.length})`,
      },
    ],
    [loading, allPrograms.length, allExercises.length]
  );

  const starterRoutine = selectedCollection
    ? programById.get(selectedCollection.starterProgramId)
    : undefined;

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
    <ScreenContainer scrollRef={scrollRef}>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: theme.onSurface }]}>Activities</Text>
          <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
            {mode === 'exercises'
              ? `${EXERCISE_COLLECTIONS.length} collections • ${
                  loading ? '...' : allExercises.length
                } offline exercises`
              : '9 categories • Offline library'}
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
              : mode === 'exercises'
                ? `${allExercises.length} Moves`
                : `${filteredPrograms.length} ${
                    filteredPrograms.length === 1 ? 'Routine' : 'Routines'
                  }`}
          </Text>
        </View>
      </View>

      {/* Routines | Exercises Mode Toggle */}
      <SegmentedControl
        options={modeOptions}
        value={mode}
        onChange={(next) => {
          setMode(next);
          if (next === 'routines') {
            setSelectedCollectionKey(null);
            setExerciseSearch('');
          }
        }}
        labelFont="body"
      />

      {mode === 'exercises' ? (
        loadError ? (
          <SurfaceCard style={styles.programCard}>
            <Text style={[styles.cardTitle, { color: pillars.strength.color }]}>
              Could not load exercises
            </Text>
            <Text style={[styles.cardBody, { color: theme.onSurfaceVariant }]}>
              {loadError}
            </Text>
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
              <Text style={[styles.resetBtnText, { color: theme.onSurface }]}>
                Retry
              </Text>
            </Pressable>
          </SurfaceCard>
        ) : selectedCollection ? (
          <>
            {/* Collection Detail View */}
            <View style={styles.collectionTopRow}>
              <Pressable
                onPress={() => {
                  setSelectedCollectionKey(null);
                  setExerciseSearch('');
                }}
                hitSlop={6}
                accessibilityLabel="Back to All Collections"
                style={({ pressed }) => [
                  styles.backPill,
                  {
                    backgroundColor: theme.surfaceContainer,
                    borderColor: theme.outlineVariant,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}>
                <ChevronLeft color={theme.onSurface} size={16} />
                <Text style={[styles.backPillText, { color: theme.onSurface }]}>
                  All Collections
                </Text>
              </Pressable>
              <Text style={[styles.sectionCount, { color: theme.onSurfaceVariant }]}>
                {collectionExercises.length} EXERCISES
              </Text>
            </View>

            <View style={styles.collectionHeroText}>
              <Text style={[styles.collectionTitle, { color: theme.onSurface }]}>
                {selectedCollection.label}
              </Text>
              <Text style={[styles.collectionDesc, { color: theme.onSurfaceVariant }]}>
                {selectedCollection.description}
              </Text>
            </View>

            {starterRoutine ? (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/program/[id]',
                    params: { id: starterRoutine.id },
                  })
                }
                style={({ pressed }) => [
                  styles.starterBanner,
                  {
                    backgroundColor: theme.primaryContainer,
                    borderColor: theme.primary,
                    opacity: pressed ? 0.88 : 1,
                  },
                ]}>
                <View style={styles.starterLeft}>
                  <View style={styles.starterEyebrowRow}>
                    <Sparkles color={theme.primary} size={13} />
                    <Text style={[styles.starterEyebrow, { color: theme.primary }]}>
                      STARTER ROUTINE
                    </Text>
                  </View>
                  <Text style={[styles.starterTitle, { color: theme.onSurface }]}>
                    {starterRoutine.title}
                  </Text>
                  <Text style={[styles.starterMeta, { color: theme.onSurfaceVariant }]}>
                    {starterRoutine.engineType === 'guided_timer'
                      ? 'Guided Timer'
                      : 'Sets & Reps'}{' '}
                    • {starterRoutine.durationMin}m • {starterRoutine.equipment}
                  </Text>
                </View>
                <View
                  style={[
                    styles.starterCta,
                    { backgroundColor: theme.primary },
                  ]}>
                  <Text style={[styles.starterCtaText, { color: theme.onPrimary }]}>
                    Start
                  </Text>
                  <ArrowRight color={theme.onPrimary} size={14} />
                </View>
              </Pressable>
            ) : null}

            {/* Search inside collection */}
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
                value={exerciseSearch}
                onChangeText={setExerciseSearch}
                placeholder={`Search ${selectedCollection.label}...`}
                placeholderTextColor={theme.onSurfaceVariant}
                returnKeyType="search"
                autoCapitalize="none"
                autoCorrect={false}
                style={[styles.searchInput, { color: theme.onSurface }]}
              />
              {exerciseSearch.length > 0 ? (
                <Pressable
                  onPress={() => setExerciseSearch('')}
                  accessibilityLabel="Clear Search"
                  hitSlop={8}
                  style={styles.clearBtn}>
                  <X color={theme.onSurfaceVariant} size={16} />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>
                Exercises in {selectedCollection.label}
              </Text>
              <Text style={[styles.tapHint, { color: theme.onSurfaceVariant }]}>
                Tap to zoom
              </Text>
            </View>

            {collectionExercises.length === 0 ? (
              <SurfaceCard style={styles.programCard}>
                <Text style={[styles.cardTitle, { color: theme.onSurface }]}>
                  No matching exercises
                </Text>
                <Text style={[styles.cardBody, { color: theme.onSurfaceVariant }]}>
                  Try another keyword or clear your search.
                </Text>
              </SurfaceCard>
            ) : (
              <View style={styles.list}>
                {collectionExercises.map((ex) => (
                  <ExerciseBrowseCard
                    key={ex.id}
                    exercise={ex}
                    onPress={() =>
                      setDemoInfo({
                        exerciseId: ex.id,
                        name: ex.name,
                        equipment: ex.equipment,
                        formCue: ex.formCue,
                      })
                    }
                  />
                ))}
              </View>
            )}
          </>
        ) : (
          <>
            {/* Collections Grid + Global Exercise Search */}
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
                value={exerciseSearch}
                onChangeText={setExerciseSearch}
                placeholder="Search exercises, equipment, cues..."
                placeholderTextColor={theme.onSurfaceVariant}
                returnKeyType="search"
                autoCapitalize="none"
                autoCorrect={false}
                style={[styles.searchInput, { color: theme.onSurface }]}
              />
              {exerciseSearch.length > 0 ? (
                <Pressable
                  onPress={() => setExerciseSearch('')}
                  accessibilityLabel="Clear Search"
                  hitSlop={8}
                  style={styles.clearBtn}>
                  <X color={theme.onSurfaceVariant} size={16} />
                </Pressable>
              ) : null}
            </View>

            {exerciseSearch.trim().length > 0 ? (
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>
                    Search Results
                  </Text>
                  <Text style={[styles.sectionCount, { color: theme.primary }]}>
                    {searchedAllExercises.length}
                  </Text>
                </View>
                {searchedAllExercises.length === 0 ? (
                  <SurfaceCard style={styles.programCard}>
                    <Text style={[styles.cardTitle, { color: theme.onSurface }]}>
                      No exercises found
                    </Text>
                    <Text style={[styles.cardBody, { color: theme.onSurfaceVariant }]}>
                      Try searching another muscle, move, or piece of equipment.
                    </Text>
                  </SurfaceCard>
                ) : (
                  <View style={styles.list}>
                    {searchedAllExercises
                      .slice(0, MAX_EXERCISE_SEARCH_RESULTS)
                      .map((ex) => (
                        <ExerciseBrowseCard
                          key={ex.id}
                          exercise={ex}
                          onPress={() =>
                            setDemoInfo({
                              exerciseId: ex.id,
                              name: ex.name,
                              equipment: ex.equipment,
                              formCue: ex.formCue,
                            })
                          }
                        />
                      ))}
                    {searchedAllExercises.length > MAX_EXERCISE_SEARCH_RESULTS ? (
                      <Text
                        style={[
                          styles.searchCapNote,
                          { color: theme.onSurfaceVariant },
                        ]}>
                        Showing first {MAX_EXERCISE_SEARCH_RESULTS} of{' '}
                        {searchedAllExercises.length} matches — keep typing to
                        narrow results.
                      </Text>
                    ) : null}
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>
                    Browse by Collection
                  </Text>
                  <Text style={[styles.sectionCount, { color: theme.onSurfaceVariant }]}>
                    8 Body Areas
                  </Text>
                </View>
                <View style={styles.quickGrid}>
                  {EXERCISE_COLLECTIONS.map((col) => {
                    const p = pillars[col.pillar];
                    const availableCount = col.exerciseIds.filter((id) =>
                      exerciseById.has(id)
                    ).length;
                    return (
                      <Pressable
                        key={col.key}
                        onPress={() => {
                          setSelectedCollectionKey(col.key);
                          setExerciseSearch('');
                        }}
                        style={({ pressed }) => [
                          styles.collectionCard,
                          {
                            backgroundColor: theme.surfaceContainer,
                            borderColor: theme.outlineVariant,
                            opacity: pressed ? 0.82 : 1,
                          },
                        ]}>
                        <View style={styles.collectionThumbWrap}>
                          <ExerciseThumbnail
                            exerciseId={col.coverExerciseId}
                            fill
                          />
                        </View>
                        <View style={styles.collectionCountRow}>
                          <View style={styles.collectionCountLeft}>
                            <View
                              style={[styles.dot, { backgroundColor: p.color }]}
                            />
                            <Text
                              style={[
                                styles.collectionCountText,
                                { color: theme.onSurfaceVariant },
                              ]}>
                              {loading ? col.exerciseIds.length : availableCount} moves
                            </Text>
                          </View>
                          <ChevronRight color={theme.onSurfaceVariant} size={14} />
                        </View>
                        <Text
                          style={[styles.quickTitle, { color: theme.onSurface }]}
                          numberOfLines={1}>
                          {col.label}
                        </Text>
                        <Text
                          style={[
                            styles.quickSubtitle,
                            { color: theme.onSurfaceVariant },
                          ]}
                          numberOfLines={1}>
                          {col.subtitle}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text
                  style={[
                    styles.cardioHintNote,
                    { color: theme.onSurfaceVariant },
                  ]}>
                  Looking for Cardio, Running &amp; Sports moves? Search above or browse Routines.
                </Text>
              </View>
            )}
          </>
        )
      ) : (
        <>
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
        </>
      )}

      <ExerciseDemoModal demo={demoInfo} onClose={() => setDemoInfo(null)} />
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
  collectionCard: {
    width: '48%',
    flexGrow: 1,
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 10,
    gap: 6,
  },
  collectionThumbWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
  },
  collectionCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  collectionCountLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  collectionCountText: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelSm,
  },
  collectionTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  backPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  backPillText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelMd,
  },
  collectionHeroText: {
    gap: 4,
  },
  collectionTitle: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.displayLg,
    lineHeight: 34,
  },
  collectionDesc: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    lineHeight: 20,
  },
  starterBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 14,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  starterLeft: {
    flex: 1,
    gap: 3,
  },
  starterEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  starterEyebrow: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.labelSm,
    letterSpacing: 0.6,
  },
  starterTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  starterMeta: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
  starterCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radii.full,
  },
  starterCtaText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelMd,
  },
  tapHint: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelSm,
  },
  exerciseCard: {
    padding: 10,
  },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  exerciseBody: {
    flex: 1,
    gap: 3,
  },
  exerciseNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  exerciseName: {
    flexShrink: 1,
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleSm,
  },
  newBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  newBadgeText: {
    fontFamily: Fonts.monoBold,
    fontSize: 9,
  },
  exerciseMeta: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelSm,
  },
  exerciseCue: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    lineHeight: 16,
  },
  searchCapNote: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    textAlign: 'center',
    paddingVertical: 8,
  },
  cardioHintNote: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    lineHeight: 18,
    textAlign: 'center',
    paddingTop: 4,
  },
});
