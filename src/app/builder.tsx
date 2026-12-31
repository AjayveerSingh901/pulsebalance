import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Plus,
  Trash2,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmModal } from '@/components/ui/confirm-modal';
import {
  SegmentedControl,
  type SegmentedOption,
} from '@/components/ui/segmented-control';
import { SurfaceCard } from '@/components/ui/surface-card';
import { ExercisePickerModal } from '@/components/workout/exercise-picker-modal';
import {
  Fonts,
  FontSizes,
  Radii,
  Spacing,
  TouchTargets,
} from '@/constants/theme';
import {
  createCustomExercise,
  createCustomProgram,
  getProgramWithItems,
  listExercises,
  updateCustomProgram,
} from '@/db/programRepo';
import { usePillarColors, useTheme } from '@/hooks/use-theme';
import {
  CATEGORY_LABELS,
  CATEGORY_TO_PILLAR,
  type Category9,
  type DifficultyLevel,
  type EngineType,
  type Exercise,
} from '@/types/workout';
import { createId } from '@/utils/id';

const ALL_CATEGORIES: Category9[] = [
  'gym',
  'strength',
  'bodyweight',
  'home',
  'cardio',
  'running',
  'yoga',
  'stretching',
  'sports',
];

const DEFAULT_ENGINE_BY_CATEGORY: Record<Category9, EngineType> = {
  gym: 'set_rep',
  strength: 'set_rep',
  bodyweight: 'set_rep',
  home: 'guided_timer',
  cardio: 'guided_timer',
  running: 'session_log',
  yoga: 'guided_timer',
  stretching: 'guided_timer',
  sports: 'session_log',
};

const ENGINE_OPTIONS: SegmentedOption<EngineType>[] = [
  { value: 'set_rep', label: 'Sets & Reps' },
  { value: 'guided_timer', label: 'Timer' },
  { value: 'session_log', label: 'Session' },
];

interface BuilderItem {
  rowId: string;
  exercise: Exercise;
  targetSets: number;
  targetReps: number;
  workSec: number;
  restSec: number;
  notes?: string;
}

function serializeBuilderState(
  title: string,
  description: string,
  category: Category9,
  engineType: EngineType,
  sessionDurationMin: string,
  items: BuilderItem[]
): string {
  return JSON.stringify({
    title: title.trim(),
    description: description.trim(),
    category,
    engineType,
    sessionDurationMin,
    items: items.map((i) => ({
      exerciseId: i.exercise.id,
      targetSets: i.targetSets,
      targetReps: i.targetReps,
      workSec: i.workSec,
      restSec: i.restSec,
      notes: i.notes ?? '',
    })),
  });
}

function parseIntClamped(raw: string, min: number, max: number, fallback: number): number {
  const cleaned = raw.replace(/[^0-9]/g, '');
  if (!cleaned) {
    return fallback;
  }
  const n = Number(cleaned);
  if (!Number.isFinite(n)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(n)));
}

interface BuilderNumInputProps {
  value: number;
  min: number;
  max: number;
  fallback: number;
  onChangeValue: (next: number) => void;
}

function BuilderNumInput({
  value,
  min,
  max,
  fallback,
  onChangeValue,
}: BuilderNumInputProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [textDraft, setTextDraft] = useState('');

  useEffect(() => {
    if (!focused) {
      return;
    }
    const sub = Keyboard.addListener('keyboardDidHide', () => {
      const committed = parseIntClamped(textDraft, min, max, fallback);
      setFocused(false);
      onChangeValue(committed);
    });
    return () => sub.remove();
  }, [focused, textDraft, min, max, fallback, onChangeValue]);

  return (
    <TextInput
      value={focused ? textDraft : String(value)}
      keyboardType="number-pad"
      selectTextOnFocus
      onFocus={() => {
        setFocused(true);
        setTextDraft(String(value));
      }}
      onChangeText={(raw) => {
        const cleaned = raw.replace(/[^0-9]/g, '');
        setTextDraft(cleaned);
        if (cleaned) {
          const parsed = Number(cleaned);
          if (Number.isFinite(parsed)) {
            onChangeValue(Math.min(max, Math.max(min, Math.round(parsed))));
          }
        }
      }}
      onBlur={() => {
        setFocused(false);
        onChangeValue(parseIntClamped(textDraft, min, max, fallback));
      }}
      style={[
        styles.numInput,
        {
          backgroundColor: theme.surfaceContainerHigh,
          borderColor: focused ? theme.primary : theme.outlineVariant,
          color: theme.onSurface,
        },
      ]}
    />
  );
}

export default function CustomTemplateBuilderScreen() {
  const theme = useTheme();
  const pillars = usePillarColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    editId?: string | string[];
    fromCopy?: string | string[];
  }>();
  const editId = Array.isArray(params.editId) ? params.editId[0] : params.editId;
  const fromCopy = Array.isArray(params.fromCopy) ? params.fromCopy[0] : params.fromCopy;
  const isEditMode = Boolean(editId);
  const isEditFromCopy = isEditMode && fromCopy === '1';
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () =>
      setKeyboardVisible(true)
    );
    const hideSub = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardVisible(false)
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category9>('strength');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('all');
  const [loadedEquipment, setLoadedEquipment] = useState<string>('None');
  const [engineType, setEngineType] = useState<EngineType>('set_rep');
  const [sessionDurationMin, setSessionDurationMin] = useState('30');
  const [items, setItems] = useState<BuilderItem[]>([]);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [discardConfirmVisible, setDiscardConfirmVisible] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(isEditMode);
  const [loadEditError, setLoadEditError] = useState<string | null>(null);
  const [initialSnapshot, setInitialSnapshot] = useState<string | null>(null);

  useEffect(() => {
    if (!editId) {
      return;
    }
    let active = true;
    Promise.all([getProgramWithItems(editId), listExercises()])
      .then(([prog, allExercises]) => {
        if (!active) {
          return;
        }
        if (!prog || !prog.isCustom) {
          setLoadEditError('Only saved custom templates can be edited.');
          setLoadingEdit(false);
          return;
        }
        const exMap = new Map(allExercises.map((e) => [e.id, e]));
        const loadedItems: BuilderItem[] = prog.items.map((item) => {
          const found = exMap.get(item.exerciseId);
          return {
            rowId: createId(),
            exercise: found ?? {
              id: item.exerciseId,
              name: item.exerciseName,
              category9: prog.category9,
              pillar4: prog.pillar4,
              engineType: prog.engineType,
              equipment: item.equipment,
              formCue: item.formCue,
              isCustom: false,
              updatedAt: 0,
            },
            targetSets: item.targetSets,
            targetReps: item.targetReps,
            workSec: item.workSec,
            restSec: item.restSec,
            notes: item.notes,
          };
        });
        setTitle(prog.title);
        setDescription(prog.description);
        setCategory(prog.category9);
        setDifficulty(prog.difficulty);
        setLoadedEquipment(prog.equipment || 'None');
        setEngineType(prog.engineType);
        setSessionDurationMin(String(prog.durationMin));
        setItems(loadedItems);
        setInitialSnapshot(
          serializeBuilderState(
            prog.title,
            prog.description,
            prog.category9,
            prog.engineType,
            String(prog.durationMin),
            loadedItems
          )
        );
        setLoadEditError(null);
        setLoadingEdit(false);
      })
      .catch((err) => {
        if (!active) {
          return;
        }
        setLoadEditError(
          err instanceof Error ? err.message : 'Unable to load template.'
        );
        setLoadingEdit(false);
      });
    return () => {
      active = false;
    };
  }, [editId]);

  const currentSnapshot = useMemo(
    () =>
      serializeBuilderState(
        title,
        description,
        category,
        engineType,
        sessionDurationMin,
        items
      ),
    [title, description, category, engineType, sessionDurationMin, items]
  );

  const isDirty = isEditMode
    ? initialSnapshot !== null && currentSnapshot !== initialSnapshot
    : title.trim().length > 0 ||
      description.trim().length > 0 ||
      items.length > 0;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isDirty) {
        setDiscardConfirmVisible(true);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [isDirty]);
  const [saving, setSaving] = useState(false);

  const pillar = pillars[CATEGORY_TO_PILLAR[category]];

  const estimatedDurationMin = useMemo(() => {
    if (engineType === 'session_log') {
      return parseIntClamped(sessionDurationMin, 1, 300, 30);
    }
    if (items.length === 0) {
      return 15;
    }
    const totalSec = items.reduce((sum, item, idx) => {
      if (engineType === 'guided_timer') {
        const isLast = idx === items.length - 1;
        return sum + item.workSec + (isLast ? 0 : item.restSec);
      }
      const perSetSec = 35 + item.restSec;
      return sum + item.targetSets * perSetSec;
    }, 0);
    return Math.max(5, Math.round(totalSec / 60));
  }, [engineType, sessionDurationMin, items]);

  const handleSelectCategory = useCallback(
    (next: Category9) => {
      setCategory(next);
      if (!isEditMode) {
        setEngineType(DEFAULT_ENGINE_BY_CATEGORY[next]);
      }
    },
    [isEditMode]
  );

  const handleAddExercise = useCallback((exercise: Exercise) => {
    setItems((prev) => [
      ...prev,
      {
        rowId: createId(),
        exercise,
        targetSets: 3,
        targetReps: 10,
        workSec: 45,
        restSec: engineType === 'guided_timer' ? 15 : 60,
      },
    ]);
  }, [engineType]);

  const handleMoveItem = useCallback((index: number, delta: -1 | 1) => {
    setItems((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }, []);

  const handleRemoveItem = useCallback((rowId: string) => {
    setItems((prev) => prev.filter((item) => item.rowId !== rowId));
  }, []);

  const updateItemField = useCallback(
    (
      rowId: string,
      field: 'targetSets' | 'targetReps' | 'workSec' | 'restSec',
      value: number
    ) => {
      setItems((prev) =>
        prev.map((item) => (item.rowId === rowId ? { ...item, [field]: value } : item))
      );
    },
    []
  );

  const handleSave = useCallback(async () => {
    Keyboard.dismiss();
    if (saving) {
      return;
    }
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      Alert.alert('Add a Routine Name', 'Give your custom template a title first.');
      return;
    }
    if (engineType !== 'session_log' && items.length === 0) {
      Alert.alert(
        'Add at Least One Exercise',
        'Tap "+ Add Exercise" to include movements in your template.'
      );
      return;
    }

    setSaving(true);
    try {
      let programItems: {
        exerciseId: string;
        targetSets: number;
        targetReps: number;
        workSec: number;
        restSec: number;
        notes?: string;
      }[] = [];

      if (engineType === 'session_log') {
        const candidates = await listExercises({ category9: category });
        const fallback =
          candidates[0] ?? (await listExercises({ pillar4: CATEGORY_TO_PILLAR[category] }))[0];
        const chosen =
          items[0]?.exercise ??
          fallback ??
          (await createCustomExercise({
            name: `${CATEGORY_LABELS[category]} Session`,
            category9: category,
            pillar4: CATEGORY_TO_PILLAR[category],
            engineType: 'session_log',
            equipment: 'None',
            formCue: 'Move at a steady, sustainable pace.',
          }));
        programItems = [
          {
            exerciseId: chosen.id,
            targetSets: 1,
            targetReps: 1,
            workSec: estimatedDurationMin * 60,
            restSec: 0,
            notes: items[0]?.notes,
          },
        ];
      } else {
        programItems = items.map((item) => ({
          exerciseId: item.exercise.id,
          targetSets: engineType === 'set_rep' ? item.targetSets : 1,
          targetReps: engineType === 'set_rep' ? item.targetReps : 1,
          workSec: engineType === 'guided_timer' ? item.workSec : 0,
          restSec: item.restSec,
          notes: item.notes,
        }));
      }

      const uniqueEquip = Array.from(
        new Set(items.map((i) => i.exercise.equipment).filter(Boolean))
      );
      const equipmentLabel =
        engineType === 'session_log'
          ? isEditMode
            ? loadedEquipment
            : 'None'
          : uniqueEquip.length === 0
            ? 'None'
            : uniqueEquip.slice(0, 2).join(', ');

      if (isEditMode && editId) {
        const updated = await updateCustomProgram(editId, {
          title: trimmedTitle,
          description:
            description.trim() ||
            `Custom ${CATEGORY_LABELS[category]} routine (${estimatedDurationMin} min).`,
          category9: category,
          pillar4: CATEGORY_TO_PILLAR[category],
          durationMin: estimatedDurationMin,
          difficulty,
          equipment: equipmentLabel,
          items: programItems,
        });
        setInitialSnapshot(currentSnapshot);
        if (isEditFromCopy) {
          router.replace({ pathname: '/program/[id]', params: { id: updated.id } });
        } else {
          router.back();
        }
      } else {
        const created = await createCustomProgram({
          title: trimmedTitle,
          description:
            description.trim() ||
            `Custom ${CATEGORY_LABELS[category]} routine (${estimatedDurationMin} min).`,
          category9: category,
          pillar4: CATEGORY_TO_PILLAR[category],
          engineType,
          durationMin: estimatedDurationMin,
          difficulty: 'all',
          equipment: equipmentLabel,
          items: programItems,
        });

        router.replace({ pathname: '/program/[id]', params: { id: created.id } });
      }
    } catch (err) {
      Alert.alert(
        'Could Not Save Template',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setSaving(false);
    }
  }, [
    saving,
    title,
    description,
    category,
    difficulty,
    loadedEquipment,
    engineType,
    items,
    estimatedDurationMin,
    isEditMode,
    isEditFromCopy,
    editId,
    currentSnapshot,
    router,
  ]);

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.surface }]}
      edges={['top']}>
      {/* Top Bar */}
      <View style={[styles.topBar, { borderBottomColor: theme.outlineVariant }]}>
        <Pressable
          onPress={() =>
            isDirty ? setDiscardConfirmVisible(true) : router.back()
          }
          accessibilityLabel="Go Back"
          style={({ pressed }) => [
            styles.backBtn,
            {
              backgroundColor: theme.surfaceContainer,
              borderColor: theme.outlineVariant,
              opacity: pressed ? 0.78 : 1,
            },
          ]}>
          <ArrowLeft color={theme.onSurface} size={20} />
        </Pressable>
        <Text style={[styles.topTitle, { color: theme.onSurface }]}>
          {isEditMode ? 'Edit Template' : 'New Custom Template'}
        </Text>
        <View style={styles.topSpacer} />
      </View>

      {loadingEdit ? (
        <View style={styles.centerState}>
          <ActivityIndicator color={theme.primary} size="large" />
          <Text style={[styles.helper, { color: theme.onSurfaceVariant }]}>
            Loading template...
          </Text>
        </View>
      ) : loadEditError ? (
        <View style={styles.errorWrap}>
          <SurfaceCard style={styles.card}>
            <Text style={[styles.label, { color: pillars.strength.color }]}>
              Could Not Open Template
            </Text>
            <Text style={[styles.helper, { color: theme.onSurfaceVariant }]}>
              {loadEditError}
            </Text>
            <Pressable
              onPress={() => router.back()}
              style={[styles.saveBtn, { backgroundColor: theme.primary }]}>
              <Text style={[styles.saveBtnText, { color: theme.onPrimary }]}>
                Go Back
              </Text>
            </Pressable>
          </SurfaceCard>
        </View>
      ) : (
      <>
      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior="padding">
        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <SurfaceCard style={styles.card}>
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: theme.onSurface }]}>
                Routine Title
              </Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Upper Push & Core"
                placeholderTextColor={theme.onSurfaceVariant}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: theme.surfaceContainerHigh,
                    borderColor: theme.outlineVariant,
                    color: theme.onSurface,
                  },
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: theme.onSurface }]}>
                Description (optional)
              </Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Short focus or goal"
                placeholderTextColor={theme.onSurfaceVariant}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: theme.surfaceContainerHigh,
                    borderColor: theme.outlineVariant,
                    color: theme.onSurface,
                  },
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: theme.onSurface }]}>
                Category •{' '}
                <Text style={{ color: pillar.color }}>{pillar.label}</Text>
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}>
                {ALL_CATEGORIES.map((cat) => {
                  const active = category === cat;
                  const catPillar = pillars[CATEGORY_TO_PILLAR[cat]];
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => handleSelectCategory(cat)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active
                            ? theme.primary
                            : theme.surfaceContainerHigh,
                          borderColor: active
                            ? theme.primary
                            : theme.outlineVariant,
                        },
                      ]}>
                      <View
                        style={[
                          styles.chipDot,
                          {
                            backgroundColor: active
                              ? theme.onPrimary
                              : catPillar.color,
                          },
                        ]}
                      />
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: active ? theme.onPrimary : theme.onSurface,
                          },
                        ]}>
                        {CATEGORY_LABELS[cat]}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: theme.onSurface }]}>
                Workout Engine
              </Text>
              <SegmentedControl
                options={ENGINE_OPTIONS}
                value={engineType}
                onChange={setEngineType}
                disabled={isEditMode}
                labelFont="body"
              />
              {isEditMode ? (
                <Text style={[styles.helper, { color: theme.onSurfaceVariant }]}>
                  Locked while editing to preserve your sets, reps, and timer settings.
                </Text>
              ) : null}
            </View>
          </SurfaceCard>

          {engineType === 'session_log' ? (
            <SurfaceCard style={styles.card}>
              <Text style={[styles.label, { color: theme.onSurface }]}>
                Target Duration (minutes)
              </Text>
              <TextInput
                value={sessionDurationMin}
                onChangeText={(raw) =>
                  setSessionDurationMin(raw.replace(/[^0-9]/g, '').slice(0, 3))
                }
                keyboardType="number-pad"
                placeholder="30"
                placeholderTextColor={theme.onSurfaceVariant}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: theme.surfaceContainerHigh,
                    borderColor: theme.outlineVariant,
                    color: theme.onSurface,
                    fontFamily: Fonts.monoBold,
                  },
                ]}
              />
              <Text style={[styles.helper, { color: theme.onSurfaceVariant }]}>
                Opens directly in the Session Logger with Live Stopwatch, Laps, Distance, Effort, and Notes.
              </Text>
            </SurfaceCard>
          ) : (
            <View style={styles.itemsSection}>
              <View style={styles.itemsHeader}>
                <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>
                  Movements ({items.length})
                </Text>
                <Text style={[styles.estBadge, { color: theme.primary }]}>
                  ~{estimatedDurationMin} min
                </Text>
              </View>

              {items.map((item, idx) => (
                <SurfaceCard key={item.rowId} style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View style={styles.itemTitleWrap}>
                      <Text style={[styles.itemIdx, { color: theme.primary }]}>
                        {String(idx + 1).padStart(2, '0')}
                      </Text>
                      <View style={styles.flexOne}>
                        <Text
                          style={[styles.itemName, { color: theme.onSurface }]}
                          numberOfLines={1}>
                          {item.exercise.name}
                        </Text>
                        <Text
                          style={[
                            styles.itemMeta,
                            { color: theme.onSurfaceVariant },
                          ]}>
                          {item.exercise.equipment}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.itemActions}>
                      <Pressable
                        disabled={idx === 0}
                        hitSlop={6}
                        onPress={() => handleMoveItem(idx, -1)}
                        accessibilityLabel="Move Up"
                        style={[
                          styles.miniBtn,
                          {
                            backgroundColor: theme.surfaceContainerHigh,
                            opacity: idx === 0 ? 0.35 : 1,
                          },
                        ]}>
                        <ArrowUp color={theme.onSurface} size={16} />
                      </Pressable>
                      <Pressable
                        disabled={idx === items.length - 1}
                        hitSlop={6}
                        onPress={() => handleMoveItem(idx, 1)}
                        accessibilityLabel="Move Down"
                        style={[
                          styles.miniBtn,
                          {
                            backgroundColor: theme.surfaceContainerHigh,
                            opacity: idx === items.length - 1 ? 0.35 : 1,
                          },
                        ]}>
                        <ArrowDown color={theme.onSurface} size={16} />
                      </Pressable>
                      <Pressable
                        hitSlop={6}
                        onPress={() => handleRemoveItem(item.rowId)}
                        accessibilityLabel="Remove Exercise"
                        style={[
                          styles.miniBtn,
                          { backgroundColor: theme.surfaceContainerHigh },
                        ]}>
                        <Trash2 color={pillars.strength.color} size={16} />
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.itemInputsRow}>
                    {engineType === 'set_rep' ? (
                      <>
                        <View style={styles.numField}>
                          <Text
                            style={[
                              styles.numLabel,
                              { color: theme.onSurfaceVariant },
                            ]}>
                            Sets
                          </Text>
                          <BuilderNumInput
                            value={item.targetSets}
                            min={1}
                            max={20}
                            fallback={1}
                            onChangeValue={(next) =>
                              updateItemField(item.rowId, 'targetSets', next)
                            }
                          />
                        </View>
                        <View style={styles.numField}>
                          <Text
                            style={[
                              styles.numLabel,
                              { color: theme.onSurfaceVariant },
                            ]}>
                            Reps
                          </Text>
                          <BuilderNumInput
                            value={item.targetReps}
                            min={1}
                            max={200}
                            fallback={1}
                            onChangeValue={(next) =>
                              updateItemField(item.rowId, 'targetReps', next)
                            }
                          />
                        </View>
                      </>
                    ) : (
                      <View style={styles.numField}>
                        <Text
                          style={[
                            styles.numLabel,
                            { color: theme.onSurfaceVariant },
                          ]}>
                          Work (s)
                        </Text>
                        <BuilderNumInput
                          value={item.workSec}
                          min={5}
                          max={1800}
                          fallback={30}
                          onChangeValue={(next) =>
                            updateItemField(item.rowId, 'workSec', next)
                          }
                        />
                      </View>
                    )}

                    <View style={styles.numField}>
                      <Text
                        style={[
                          styles.numLabel,
                          { color: theme.onSurfaceVariant },
                        ]}>
                        Rest (s)
                      </Text>
                      <BuilderNumInput
                        value={item.restSec}
                        min={0}
                        max={600}
                        fallback={0}
                        onChangeValue={(next) =>
                          updateItemField(item.rowId, 'restSec', next)
                        }
                      />
                    </View>
                  </View>
                </SurfaceCard>
              ))}

              <Pressable
                onPress={() => setPickerVisible(true)}
                style={({ pressed }) => [
                  styles.addBtn,
                  {
                    backgroundColor: theme.surfaceContainer,
                    borderColor: theme.primary,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}>
                <Plus color={theme.primary} size={20} />
                <Text style={[styles.addBtnText, { color: theme.primary }]}>
                  Add Exercise or Movement
                </Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Save Bar (hidden while IME is open to maximize scroll space) */}
      {!keyboardVisible ? (
        <View
          style={[
            styles.bottomBar,
            {
              backgroundColor: theme.surfaceContainer,
              borderTopColor: theme.outlineVariant,
              paddingBottom: Math.max(insets.bottom, Spacing.three),
            },
          ]}>
          <Pressable
            disabled={saving}
            onPress={() => void handleSave()}
            style={({ pressed }) => [
              styles.saveBtn,
              {
                backgroundColor: theme.primary,
                opacity: pressed || saving ? 0.72 : 1,
              },
            ]}>
            <Text style={[styles.saveBtnText, { color: theme.onPrimary }]}>
              {saving
                ? 'Saving Template...'
                : isEditMode
                  ? 'Save Changes'
                  : 'Save Template'}
            </Text>
          </Pressable>
        </View>
      ) : null}
      </>
      )}

      <ExercisePickerModal
        visible={pickerVisible}
        mode="add"
        defaultEngineType={engineType}
        onClose={() => setPickerVisible(false)}
        onSelect={handleAddExercise}
      />

      <ConfirmModal
        visible={discardConfirmVisible}
        title={isEditMode ? 'Discard Changes?' : 'Discard Template?'}
        message={
          isEditMode
            ? 'Your unsaved edits to this template will be lost.'
            : 'Your unsaved custom template changes will be lost.'
        }
        confirmLabel="Discard"
        cancelLabel="Keep Editing"
        destructive
        onConfirm={() => {
          setDiscardConfirmVisible(false);
          router.back();
        }}
        onCancel={() => setDiscardConfirmVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flexOne: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: TouchTargets.minTap,
    height: TouchTargets.minTap,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.headlineMd,
  },
  topSpacer: {
    width: TouchTargets.minTap,
  },
  scrollContent: {
    padding: Spacing.three,
    gap: Spacing.three,
    paddingBottom: Spacing.five,
  },
  card: {
    gap: Spacing.three,
  },
  fieldGroup: {
    gap: Spacing.two,
  },
  label: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleSm,
  },
  helper: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    lineHeight: 18,
  },
  textInput: {
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
  },
  chipRow: {
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  chipDot: {
    width: 8,
    height: 8,
    borderRadius: Radii.full,
  },
  chipText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  itemsSection: {
    gap: Spacing.two + 4,
  },
  itemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.headlineMd,
  },
  estBadge: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.bodyMd,
  },
  itemCard: {
    gap: Spacing.two + 2,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  itemTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  itemIdx: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.bodyMd,
    width: 24,
  },
  itemName: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  itemMeta: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
  itemActions: {
    flexDirection: 'row',
    gap: 8,
  },
  miniBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInputsRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  numField: {
    flex: 1,
    gap: 4,
  },
  numLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  numInput: {
    minHeight: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.two + 2,
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.titleMd,
    textAlign: 'center',
  },
  addBtn: {
    minHeight: TouchTargets.primaryCtaHeight,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  addBtnText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  bottomBar: {
    borderTopWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two + 4,
  },
  saveBtn: {
    minHeight: TouchTargets.primaryCtaHeight,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  errorWrap: {
    padding: Spacing.three,
  },
});
