import { useRouter } from 'expo-router';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Plus,
  Trash2,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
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
  listExercises,
} from '@/db/programRepo';
import { usePillarColors, useTheme } from '@/hooks/use-theme';
import {
  CATEGORY_LABELS,
  CATEGORY_TO_PILLAR,
  type Category9,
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
          if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
            onChangeValue(Math.round(parsed));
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
  const [engineType, setEngineType] = useState<EngineType>('set_rep');
  const [sessionDurationMin, setSessionDurationMin] = useState('30');
  const [items, setItems] = useState<BuilderItem[]>([]);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [discardConfirmVisible, setDiscardConfirmVisible] = useState(false);
  const isDirty =
    title.trim().length > 0 ||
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

  const handleSelectCategory = useCallback((next: Category9) => {
    setCategory(next);
    setEngineType(DEFAULT_ENGINE_BY_CATEGORY[next]);
  }, []);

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
      }[] = [];

      if (engineType === 'session_log') {
        const candidates = await listExercises({ category9: category });
        const fallback =
          candidates[0] ?? (await listExercises({ pillar4: CATEGORY_TO_PILLAR[category] }))[0];
        const chosen =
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
          },
        ];
      } else {
        programItems = items.map((item) => ({
          exerciseId: item.exercise.id,
          targetSets: engineType === 'set_rep' ? item.targetSets : 1,
          targetReps: engineType === 'set_rep' ? item.targetReps : 1,
          workSec: engineType === 'guided_timer' ? item.workSec : 0,
          restSec: item.restSec,
        }));
      }

      const uniqueEquip = Array.from(
        new Set(items.map((i) => i.exercise.equipment).filter(Boolean))
      );
      const equipmentLabel =
        engineType === 'session_log'
          ? 'None'
          : uniqueEquip.length === 0
            ? 'None'
            : uniqueEquip.slice(0, 2).join(', ');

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
    engineType,
    items,
    estimatedDurationMin,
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
          New Custom Template
        </Text>
        <View style={styles.topSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
                labelFont="body"
              />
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
              {saving ? 'Saving Template...' : 'Save Template'}
            </Text>
          </Pressable>
        </View>
      ) : null}

      <ExercisePickerModal
        visible={pickerVisible}
        mode="add"
        defaultEngineType={engineType}
        onClose={() => setPickerVisible(false)}
        onSelect={handleAddExercise}
      />

      <ConfirmModal
        visible={discardConfirmVisible}
        title="Discard Template?"
        message="Your unsaved custom template changes will be lost."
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
    gap: 6,
  },
  miniBtn: {
    width: 34,
    height: 34,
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
});
