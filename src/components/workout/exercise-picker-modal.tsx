import { Plus, Search, X } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExerciseThumbnail } from '@/components/workout/exercise-demo-modal';
import {
  EXERCISE_COLLECTIONS,
  getCollectionsForExercise,
  type ExerciseCollectionKey,
} from '@/constants/exerciseCollections';
import {
  Fonts,
  FontSizes,
  Radii,
  Spacing,
  TouchTargets,
  type PillarKey,
} from '@/constants/theme';
import { createCustomExercise, listExercises } from '@/db/programRepo';
import { usePillarColors, useTheme } from '@/hooks/use-theme';
import { type EngineType, type Exercise } from '@/types/workout';

type PickerFilterKey = 'all' | 'cardio_sports' | ExerciseCollectionKey;

interface ExercisePickerModalProps {
  visible: boolean;
  mode: 'add' | 'swap';
  defaultEngineType?: EngineType;
  onClose: () => void;
  onSelect: (exercise: Exercise) => void;
}

export function ExercisePickerModal({
  visible,
  mode,
  defaultEngineType = 'set_rep',
  onClose,
  onSelect,
}: ExercisePickerModalProps) {
  const theme = useTheme();
  const pillars = usePillarColors();

  const filterChips: {
    key: PickerFilterKey;
    label: string;
    color?: string;
    pillar?: PillarKey;
  }[] = [
    { key: 'all', label: 'All' },
    ...EXERCISE_COLLECTIONS.map((col) => ({
      key: col.key as PickerFilterKey,
      label: col.label,
      color: pillars[col.pillar].color,
      pillar: col.pillar,
    })),
    {
      key: 'cardio_sports',
      label: 'Cardio & Sports',
      color: pillars.cardio.color,
      pillar: 'cardio',
    },
  ];

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [collectionFilter, setCollectionFilter] = useState<PickerFilterKey>('all');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!visible) {
      return;
    }
    let active = true;
    listExercises()
      .then((rows) => {
        if (!active) {
          return;
        }
        setExercises(rows);
        setError(null);
        setLoaded(true);
      })
      .catch((err) => {
        if (!active) {
          return;
        }
        setError(err instanceof Error ? err.message : 'Unable to load exercises.');
        setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [visible]);

  const trimmedSearch = search.trim();

  const filtered = useMemo(() => {
    const q = trimmedSearch.toLowerCase();
    return exercises.filter((ex) => {
      if (collectionFilter === 'cardio_sports') {
        if (ex.pillar4 !== 'cardio' && ex.pillar4 !== 'sports') {
          return false;
        }
      } else if (collectionFilter !== 'all') {
        const cols = getCollectionsForExercise(ex.id);
        if (!cols.includes(collectionFilter)) {
          return false;
        }
      }
      if (!q) {
        return true;
      }
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q) ||
        ex.formCue.toLowerCase().includes(q)
      );
    });
  }, [exercises, collectionFilter, trimmedSearch]);

  const hasExactMatch = useMemo(() => {
    if (trimmedSearch.length < 2) {
      return true;
    }
    const lower = trimmedSearch.toLowerCase();
    return exercises.some((ex) => ex.name.toLowerCase() === lower);
  }, [exercises, trimmedSearch]);

  const handleClose = useCallback(() => {
    setSearch('');
    setCollectionFilter('all');
    onClose();
  }, [onClose]);

  const handleCreateCustom = async () => {
    if (creating || trimmedSearch.length < 2) {
      return;
    }
    setCreating(true);
    try {
      const matchedCol =
        collectionFilter === 'all' || collectionFilter === 'cardio_sports'
          ? undefined
          : EXERCISE_COLLECTIONS.find((c) => c.key === collectionFilter);
      const targetPillar: PillarKey =
        collectionFilter === 'cardio_sports'
          ? 'cardio'
          : matchedCol?.pillar ?? 'strength';
      const targetCategory =
        targetPillar === 'cardio'
          ? 'cardio'
          : targetPillar === 'mobility'
            ? 'home'
            : targetPillar === 'sports'
              ? 'sports'
              : 'strength';

      const created = await createCustomExercise({
        name: trimmedSearch,
        category9: targetCategory,
        pillar4: targetPillar,
        engineType: defaultEngineType,
        equipment: 'Custom',
        formCue: '',
      });
      setExercises((prev) => [created, ...prev]);
      setSearch('');
      setCollectionFilter('all');
      onSelect(created);
      onClose();
    } catch (err) {
      Alert.alert(
        'Could Not Create Exercise',
        err instanceof Error ? err.message : 'Unable to save custom exercise.'
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      <SafeAreaView style={[styles.container, { backgroundColor: theme.surface }]}>
        <View style={styles.sheet}>
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.onSurface }]}>
              {mode === 'swap' ? 'Swap Exercise' : 'Add Exercise'}
            </Text>
            <Pressable
              onPress={handleClose}
              accessibilityLabel="Close Exercise Picker"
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
              styles.searchBox,
              {
                backgroundColor: theme.surfaceContainerHigh,
                borderColor: theme.outlineVariant,
              },
            ]}>
            <Search color={theme.onSurfaceVariant} size={16} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search exercises or create custom..."
              placeholderTextColor={theme.onSurfaceVariant}
              autoCapitalize="words"
              style={[styles.searchInput, { color: theme.onSurface }]}
            />
            {search.length > 0 ? (
              <Pressable
                onPress={() => setSearch('')}
                accessibilityLabel="Clear Search"
                hitSlop={8}>
                <X color={theme.onSurfaceVariant} size={16} />
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            horizontal
            style={styles.chipScroll}
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.chipRow}>
            {filterChips.map((chip) => {
              const active = collectionFilter === chip.key;
              return (
                <Pressable
                  key={chip.key}
                  onPress={() => setCollectionFilter(chip.key)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active
                        ? theme.primary
                        : theme.surfaceContainerHigh,
                      borderColor: active ? theme.primary : theme.outlineVariant,
                    },
                  ]}>
                  {chip.color ? (
                    <View
                      style={[
                        styles.dot,
                        { backgroundColor: active ? theme.onPrimary : chip.color },
                      ]}
                    />
                  ) : null}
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

          <FlatList
            data={loaded && !error ? filtered : []}
            keyExtractor={(item) => item.id}
            style={styles.listScroll}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              <>
                {trimmedSearch.length >= 2 && !hasExactMatch ? (
                  <Pressable
                    disabled={creating}
                    onPress={() => void handleCreateCustom()}
                    style={({ pressed }) => [
                      styles.createCard,
                      {
                        backgroundColor: theme.primaryContainer,
                        borderColor: theme.primary,
                        opacity: pressed || creating ? 0.78 : 1,
                      },
                    ]}>
                    <Plus color={theme.onPrimaryContainer} size={18} />
                    <Text style={[styles.createText, { color: theme.onPrimaryContainer }]}>
                      Create &quot;{trimmedSearch}&quot;
                    </Text>
                  </Pressable>
                ) : null}
                {!loaded ? (
                  <View style={styles.centerBox}>
                    <ActivityIndicator color={theme.primary} />
                  </View>
                ) : error ? (
                  <Text style={[styles.errorText, { color: pillars.strength.color }]}>
                    {error}
                  </Text>
                ) : null}
              </>
            }
            ListEmptyComponent={
              loaded && !error ? (
                <Text style={[styles.emptyText, { color: theme.onSurfaceVariant }]}>
                  No exercises match &quot;
                  {trimmedSearch ||
                    filterChips.find((c) => c.key === collectionFilter)?.label ||
                    collectionFilter}
                  &quot;. Type a name above to create a custom exercise.
                </Text>
              ) : undefined
            }
            renderItem={({ item: ex }) => {
              const p = pillars[ex.pillar4] ?? pillars.strength;
              return (
                <Pressable
                  onPress={() => {
                    setSearch('');
                    setCollectionFilter('all');
                    onSelect(ex);
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.itemRow,
                    {
                      backgroundColor: theme.surfaceContainerHigh,
                      borderColor: theme.outlineVariant,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}>
                  <View style={styles.itemRowInner}>
                    <ExerciseThumbnail exerciseId={ex.id} width={68} />
                    <View style={styles.itemBody}>
                      <View style={styles.itemTop}>
                        <View style={[styles.dot, { backgroundColor: p.color }]} />
                        <Text
                          style={[styles.itemName, { color: theme.onSurface }]}
                          numberOfLines={1}>
                          {ex.name}
                        </Text>
                      </View>
                      <Text
                        style={[styles.itemEquip, { color: theme.onSurfaceVariant }]}
                        numberOfLines={1}>
                        {ex.equipment}
                      </Text>
                      {ex.formCue ? (
                        <Text
                          style={[styles.itemCue, { color: theme.onSurfaceVariant }]}
                          numberOfLines={1}>
                          {ex.formCue}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                </Pressable>
              );
            }}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sheet: {
    flex: 1,
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.headlineMd,
    lineHeight: 28,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    paddingVertical: 8,
  },
  chipScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  chipRow: {
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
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
    fontSize: FontSizes.labelSm,
  },
  listScroll: {
    flex: 1,
  },
  listContent: {
    gap: 8,
    paddingBottom: 6,
  },
  centerBox: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  createCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  createText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.bodyMd,
  },
  itemRow: {
    padding: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  itemRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  itemBody: {
    flex: 1,
    gap: 2,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemName: {
    flex: 1,
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.bodyMd,
  },
  itemEquip: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelSm,
  },
  itemCue: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
  errorText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodySm,
    paddingVertical: 12,
  },
  emptyText: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    lineHeight: 20,
    paddingVertical: 12,
  },
});
