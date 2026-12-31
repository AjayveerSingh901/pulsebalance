import { Check, ChevronDown, X } from 'lucide-react-native';
import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SegmentedControl } from '@/components/ui/segmented-control';
import { Fonts, FontSizes, Radii, TouchTargets } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  cmToFtIn,
  formatDobPartsToIso,
  ftInToCm,
  MAX_DISPLAY_NAME_LEN,
  validateHeightCm,
  validateWeightKg,
} from '@/services/profileService';
import { toCanonicalKg, toDisplayWeight } from '@/services/unitConverter';
import {
  DIET_LABELS,
  GENDER_LABELS,
  type DietType,
  type GenderOption,
  type HeightUnit,
  type WeightUnit,
} from '@/types/workout';

const GENDER_LIST: GenderOption[] = ['male', 'female', 'prefer_not_to_say'];

const DIET_LIST: DietType[] = [
  'non_veg',
  'veg',
  'eggetarian',
  'vegan',
  'jain',
  'high_protein',
  'prefer_not_to_say',
];

const HEIGHT_UNIT_OPTIONS: { value: HeightUnit; label: string }[] = [
  { value: 'cm', label: 'cm' },
  { value: 'ft_in', label: 'ft / in' },
];

const WEIGHT_UNIT_OPTIONS: { value: WeightUnit; label: string }[] = [
  { value: 'kg', label: 'kg' },
  { value: 'lbs', label: 'lbs' },
];

export interface ProfileFormDraft {
  displayName: string;
  gender: GenderOption | null;
  dobDay: string;
  dobMonth: string;
  dobYear: string;
  heightUnit: HeightUnit;
  heightCmText: string;
  heightFeetText: string;
  heightInchesText: string;
  weightUnit: WeightUnit;
  currentWeightText: string;
  targetWeightText: string;
  dietType: DietType | null;
}

export function sanitizeDecimalInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const dotIdx = cleaned.indexOf('.');
  if (dotIdx === -1) {
    return cleaned;
  }
  return cleaned.slice(0, dotIdx + 1) + cleaned.slice(dotIdx + 1).replace(/\./g, '');
}

export function sanitizeDigits(raw: string, maxLen: number): string {
  return raw.replace(/\D/g, '').slice(0, maxLen);
}

function parsePositiveDecimalOrNull(raw: string): {
  value: number | null;
  invalid: boolean;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { value: null, invalid: false };
  }
  if (trimmed === '.') {
    return { value: null, invalid: true };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) {
    return { value: null, invalid: true };
  }
  return { value: num, invalid: false };
}

export function formatHeightInputFromCm(cm: number | null): {
  cmText: string;
  feetText: string;
  inchesText: string;
} {
  if (cm === null || !Number.isFinite(cm) || cm <= 0) {
    return { cmText: '', feetText: '', inchesText: '' };
  }
  const rounded = Math.round(cm * 10) / 10;
  const { feet, inches } = cmToFtIn(cm);
  return {
    cmText: Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1),
    feetText: String(feet),
    inchesText: String(inches),
  };
}

export function formatWeightInputFromKg(
  kg: number | null,
  unit: WeightUnit
): string {
  if (kg === null || !Number.isFinite(kg) || kg <= 0) {
    return '';
  }
  const val =
    unit === 'kg' ? Math.round(kg * 10) / 10 : toDisplayWeight(kg, unit);
  return Number.isInteger(val) ? String(val) : val.toFixed(1).replace(/\.0$/, '');
}

export function parseHeightDraftToCm(draft: ProfileFormDraft): {
  heightCm: number | null;
  error?: string;
} {
  if (draft.heightUnit === 'cm') {
    const parsed = parsePositiveDecimalOrNull(draft.heightCmText);
    if (parsed.invalid) {
      return { heightCm: null, error: 'Enter a valid height in cm.' };
    }
    const check = validateHeightCm(parsed.value);
    if (!check.valid) {
      return { heightCm: null, error: check.error };
    }
    return {
      heightCm: parsed.value !== null ? Math.round(parsed.value * 10) / 10 : null,
    };
  }

  const ftTrim = draft.heightFeetText.trim();
  const inTrim = draft.heightInchesText.trim();
  if (!ftTrim && !inTrim) {
    return { heightCm: null };
  }
  if (!ftTrim) {
    return { heightCm: null, error: 'Enter feet (and optional inches).' };
  }
  const feet = Number(ftTrim);
  const inches = inTrim ? Number(inTrim) : 0;
  if (!Number.isInteger(feet) || !Number.isInteger(inches) || inches < 0 || inches > 11) {
    return { heightCm: null, error: 'Inches must be between 0 and 11.' };
  }
  const cm = ftInToCm(feet, inches);
  const check = validateHeightCm(cm);
  if (!check.valid) {
    return { heightCm: null, error: check.error };
  }
  return { heightCm: cm };
}

export function parseWeightDraftToKg(
  raw: string,
  unit: WeightUnit,
  label: string
): { weightKg: number | null; error?: string } {
  const parsed = parsePositiveDecimalOrNull(raw);
  if (parsed.invalid) {
    return { weightKg: null, error: `Enter a valid ${label} in ${unit}.` };
  }
  if (parsed.value === null) {
    return { weightKg: null };
  }
  const kg = Math.round(toCanonicalKg(parsed.value, unit) * 100) / 100;
  const check = validateWeightKg(kg, unit, label);
  if (!check.valid) {
    return { weightKg: null, error: check.error };
  }
  return { weightKg: kg };
}

export function switchHeightUnitInDraft(
  draft: ProfileFormDraft,
  nextUnit: HeightUnit
): ProfileFormDraft {
  if (draft.heightUnit === nextUnit) {
    return draft;
  }
  const parsed = parseHeightDraftToCm(draft);
  if (parsed.heightCm !== null && !parsed.error) {
    const formatted = formatHeightInputFromCm(parsed.heightCm);
    return {
      ...draft,
      heightUnit: nextUnit,
      heightCmText: formatted.cmText,
      heightFeetText: formatted.feetText,
      heightInchesText: formatted.inchesText,
    };
  }
  return { ...draft, heightUnit: nextUnit };
}

export function switchWeightUnitInDraft(
  draft: ProfileFormDraft,
  nextUnit: WeightUnit
): ProfileFormDraft {
  if (draft.weightUnit === nextUnit) {
    return draft;
  }
  const curParsed = parseWeightDraftToKg(draft.currentWeightText, draft.weightUnit, 'weight');
  const tgtParsed = parseWeightDraftToKg(draft.targetWeightText, draft.weightUnit, 'target weight');
  return {
    ...draft,
    weightUnit: nextUnit,
    currentWeightText:
      curParsed.weightKg !== null && !curParsed.error
        ? formatWeightInputFromKg(curParsed.weightKg, nextUnit)
        : draft.currentWeightText,
    targetWeightText:
      tgtParsed.weightKg !== null && !tgtParsed.error
        ? formatWeightInputFromKg(tgtParsed.weightKg, nextUnit)
        : draft.targetWeightText,
  };
}

export function validateAboutStep(draft: ProfileFormDraft): string | null {
  const dobCheck = formatDobPartsToIso(draft.dobDay, draft.dobMonth, draft.dobYear);
  if (dobCheck.error) {
    return dobCheck.error;
  }
  return null;
}

export function validateBodyStep(draft: ProfileFormDraft): string | null {
  const h = parseHeightDraftToCm(draft);
  if (h.error) {
    return h.error;
  }
  const cw = parseWeightDraftToKg(draft.currentWeightText, draft.weightUnit, 'current weight');
  if (cw.error) {
    return cw.error;
  }
  const tw = parseWeightDraftToKg(draft.targetWeightText, draft.weightUnit, 'target weight');
  if (tw.error) {
    return tw.error;
  }
  return null;
}

interface AboutYouFieldsProps {
  draft: ProfileFormDraft;
  onChange: (patch: Partial<ProfileFormDraft>) => void;
  onGenderPicked?: (gender: GenderOption) => void;
  errorColor: string;
  showErrors?: boolean;
}

export function AboutYouFields({
  draft,
  onChange,
  onGenderPicked,
  errorColor,
  showErrors = false,
}: AboutYouFieldsProps) {
  const theme = useTheme();
  const dobCheck = formatDobPartsToIso(draft.dobDay, draft.dobMonth, draft.dobYear);
  const dobComplete =
    draft.dobDay.trim().length > 0 &&
    draft.dobMonth.trim().length > 0 &&
    draft.dobYear.trim().length === 4;
  const showDobStatus =
    showErrors ||
    dobComplete ||
    draft.dobDay.trim().length > 0 ||
    draft.dobMonth.trim().length > 0 ||
    draft.dobYear.trim().length > 0;

  return (
    <View style={styles.group}>
      <View style={styles.fieldBlock}>
        <Text style={[styles.label, { color: theme.onSurface }]}>Name (Optional)</Text>
        <TextInput
          value={draft.displayName}
          onChangeText={(text) => onChange({ displayName: text.slice(0, MAX_DISPLAY_NAME_LEN) })}
          placeholder="e.g. Ajay"
          placeholderTextColor={theme.onSurfaceVariant}
          autoCapitalize="words"
          autoCorrect={false}
          maxLength={MAX_DISPLAY_NAME_LEN}
          style={[
            styles.input,
            {
              backgroundColor: theme.surfaceContainerHigh,
              borderColor: theme.outlineVariant,
              color: theme.onSurface,
            },
          ]}
        />
      </View>

      <View style={styles.fieldBlock}>
        <Text style={[styles.label, { color: theme.onSurface }]}>Gender (Optional)</Text>
        <View style={styles.chipWrap}>
          {GENDER_LIST.map((g) => {
            const active = draft.gender === g;
            return (
              <Pressable
                key={g}
                onPress={() => {
                  const next = active ? null : g;
                  onChange({ gender: next });
                  if (next && onGenderPicked) {
                    onGenderPicked(next);
                  }
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.primary : theme.surfaceContainerHigh,
                    borderColor: active ? theme.primary : theme.outlineVariant,
                  },
                ]}>
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? theme.onPrimary : theme.onSurface },
                  ]}>
                  {GENDER_LABELS[g]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.fieldBlock}>
        <View style={styles.labelRow}>
          <Text style={[styles.label, { color: theme.onSurface }]}>
            Date of Birth (Optional)
          </Text>
          {showDobStatus && !dobCheck.error && typeof dobCheck.age === 'number' ? (
            <Text style={[styles.ageBadge, { color: theme.primary }]}>
              {dobCheck.age} yrs
            </Text>
          ) : null}
        </View>
        <View style={styles.dobRow}>
          <View style={styles.dobColSmall}>
            <Text
              style={[
                styles.miniLabel,
                styles.labelCenter,
                { color: theme.onSurfaceVariant },
              ]}>
              Day
            </Text>
            <TextInput
              value={draft.dobDay}
              onChangeText={(t) => onChange({ dobDay: sanitizeDigits(t, 2) })}
              placeholder="DD"
              placeholderTextColor={theme.onSurfaceVariant}
              keyboardType="number-pad"
              maxLength={2}
              style={[
                styles.input,
                styles.inputCenter,
                {
                  backgroundColor: theme.surfaceContainerHigh,
                  borderColor: theme.outlineVariant,
                  color: theme.onSurface,
                },
              ]}
            />
          </View>
          <View style={styles.dobColSmall}>
            <Text
              style={[
                styles.miniLabel,
                styles.labelCenter,
                { color: theme.onSurfaceVariant },
              ]}>
              Month
            </Text>
            <TextInput
              value={draft.dobMonth}
              onChangeText={(t) => onChange({ dobMonth: sanitizeDigits(t, 2) })}
              placeholder="MM"
              placeholderTextColor={theme.onSurfaceVariant}
              keyboardType="number-pad"
              maxLength={2}
              style={[
                styles.input,
                styles.inputCenter,
                {
                  backgroundColor: theme.surfaceContainerHigh,
                  borderColor: theme.outlineVariant,
                  color: theme.onSurface,
                },
              ]}
            />
          </View>
          <View style={styles.dobColYear}>
            <Text
              style={[
                styles.miniLabel,
                styles.labelCenter,
                { color: theme.onSurfaceVariant },
              ]}>
              Year
            </Text>
            <TextInput
              value={draft.dobYear}
              onChangeText={(t) => onChange({ dobYear: sanitizeDigits(t, 4) })}
              placeholder="YYYY"
              placeholderTextColor={theme.onSurfaceVariant}
              keyboardType="number-pad"
              maxLength={4}
              style={[
                styles.input,
                styles.inputCenter,
                {
                  backgroundColor: theme.surfaceContainerHigh,
                  borderColor: theme.outlineVariant,
                  color: theme.onSurface,
                },
              ]}
            />
          </View>
        </View>
        {(showErrors || dobComplete) && showDobStatus && dobCheck.error ? (
          <Text style={[styles.hintError, { color: errorColor }]}>{dobCheck.error}</Text>
        ) : null}
      </View>
    </View>
  );
}

interface BodyGoalsFieldsProps {
  draft: ProfileFormDraft;
  onChangeDraft: (next: ProfileFormDraft) => void;
  errorColor: string;
  showErrors?: boolean;
}

export function BodyGoalsFields({
  draft,
  onChangeDraft,
  errorColor,
  showErrors = false,
}: BodyGoalsFieldsProps) {
  const theme = useTheme();
  const [dietMenuOpen, setDietMenuOpen] = useState(false);
  const hCheck = parseHeightDraftToCm(draft);
  const cwCheck = parseWeightDraftToKg(draft.currentWeightText, draft.weightUnit, 'current weight');
  const twCheck = parseWeightDraftToKg(draft.targetWeightText, draft.weightUnit, 'target weight');

  return (
    <View style={styles.group}>
      <View style={styles.fieldBlock}>
        <Text style={[styles.label, { color: theme.onSurface }]}>Height (Optional)</Text>
        <SegmentedControl
          options={HEIGHT_UNIT_OPTIONS}
          value={draft.heightUnit}
          onChange={(u) => onChangeDraft(switchHeightUnitInDraft(draft, u))}
        />
        {draft.heightUnit === 'cm' ? (
          <View style={styles.unitInputRow}>
            <TextInput
              value={draft.heightCmText}
              onChangeText={(t) =>
                onChangeDraft({ ...draft, heightCmText: sanitizeDecimalInput(t).slice(0, 6) })
              }
              placeholder="e.g. 175"
              placeholderTextColor={theme.onSurfaceVariant}
              keyboardType="decimal-pad"
              style={[
                styles.input,
                styles.flex1,
                {
                  backgroundColor: theme.surfaceContainerHigh,
                  borderColor: theme.outlineVariant,
                  color: theme.onSurface,
                },
              ]}
            />
            <Text style={[styles.unitSuffix, { color: theme.onSurfaceVariant }]}>cm</Text>
          </View>
        ) : (
          <View style={styles.dobRow}>
            <View style={styles.flex1}>
              <View style={styles.unitInputRow}>
                <TextInput
                  value={draft.heightFeetText}
                  onChangeText={(t) =>
                    onChangeDraft({ ...draft, heightFeetText: sanitizeDigits(t, 1) })
                  }
                  placeholder="5"
                  placeholderTextColor={theme.onSurfaceVariant}
                  keyboardType="number-pad"
                  maxLength={1}
                  style={[
                    styles.input,
                    styles.inputCenter,
                    styles.flex1,
                    {
                      backgroundColor: theme.surfaceContainerHigh,
                      borderColor: theme.outlineVariant,
                      color: theme.onSurface,
                    },
                  ]}
                />
                <Text style={[styles.unitSuffix, { color: theme.onSurfaceVariant }]}>ft</Text>
              </View>
            </View>
            <View style={styles.flex1}>
              <View style={styles.unitInputRow}>
                <TextInput
                  value={draft.heightInchesText}
                  onChangeText={(t) =>
                    onChangeDraft({ ...draft, heightInchesText: sanitizeDigits(t, 2) })
                  }
                  placeholder="9"
                  placeholderTextColor={theme.onSurfaceVariant}
                  keyboardType="number-pad"
                  maxLength={2}
                  style={[
                    styles.input,
                    styles.inputCenter,
                    styles.flex1,
                    {
                      backgroundColor: theme.surfaceContainerHigh,
                      borderColor: theme.outlineVariant,
                      color: theme.onSurface,
                    },
                  ]}
                />
                <Text style={[styles.unitSuffix, { color: theme.onSurfaceVariant }]}>in</Text>
              </View>
            </View>
          </View>
        )}
        {showErrors && hCheck.error ? (
          <Text style={[styles.hintError, { color: errorColor }]}>{hCheck.error}</Text>
        ) : null}
      </View>

      <View style={styles.fieldBlock}>
        <Text style={[styles.label, { color: theme.onSurface }]}>Weight Unit</Text>
        <SegmentedControl
          options={WEIGHT_UNIT_OPTIONS}
          value={draft.weightUnit}
          onChange={(u) => onChangeDraft(switchWeightUnitInDraft(draft, u))}
        />
        <View style={styles.weightRow}>
          <View style={styles.flex1}>
            <Text style={[styles.miniLabel, { color: theme.onSurfaceVariant }]}>
              Current ({draft.weightUnit})
            </Text>
            <TextInput
              value={draft.currentWeightText}
              onChangeText={(t) =>
                onChangeDraft({
                  ...draft,
                  currentWeightText: sanitizeDecimalInput(t).slice(0, 6),
                })
              }
              placeholder={draft.weightUnit === 'lbs' ? '160' : '72'}
              placeholderTextColor={theme.onSurfaceVariant}
              keyboardType="decimal-pad"
              style={[
                styles.input,
                {
                  backgroundColor: theme.surfaceContainerHigh,
                  borderColor: theme.outlineVariant,
                  color: theme.onSurface,
                },
              ]}
            />
          </View>
          <View style={styles.flex1}>
            <Text style={[styles.miniLabel, { color: theme.onSurfaceVariant }]}>
              Target ({draft.weightUnit})
            </Text>
            <TextInput
              value={draft.targetWeightText}
              onChangeText={(t) =>
                onChangeDraft({
                  ...draft,
                  targetWeightText: sanitizeDecimalInput(t).slice(0, 6),
                })
              }
              placeholder={draft.weightUnit === 'lbs' ? '150' : '68'}
              placeholderTextColor={theme.onSurfaceVariant}
              keyboardType="decimal-pad"
              style={[
                styles.input,
                {
                  backgroundColor: theme.surfaceContainerHigh,
                  borderColor: theme.outlineVariant,
                  color: theme.onSurface,
                },
              ]}
            />
          </View>
        </View>
        {showErrors && cwCheck.error ? (
          <Text style={[styles.hintError, { color: errorColor }]}>{cwCheck.error}</Text>
        ) : null}
        {showErrors && !cwCheck.error && twCheck.error ? (
          <Text style={[styles.hintError, { color: errorColor }]}>{twCheck.error}</Text>
        ) : null}
      </View>

      <View style={styles.fieldBlock}>
        <Text style={[styles.label, { color: theme.onSurface }]}>Diet Type (Optional)</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Select diet type"
          onPress={() => setDietMenuOpen(true)}
          style={({ pressed }) => [
            styles.selectBox,
            {
              backgroundColor: theme.surfaceContainerHigh,
              borderColor: dietMenuOpen ? theme.primary : theme.outlineVariant,
              opacity: pressed ? 0.85 : 1,
            },
          ]}>
          <Text
            style={[
              styles.selectText,
              {
                color: draft.dietType ? theme.onSurface : theme.onSurfaceVariant,
              },
            ]}
            numberOfLines={1}>
            {draft.dietType ? DIET_LABELS[draft.dietType] : 'Select diet type'}
          </Text>
          <ChevronDown color={theme.onSurfaceVariant} size={20} />
        </Pressable>

        <Modal
          visible={dietMenuOpen}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setDietMenuOpen(false)}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setDietMenuOpen(false)}>
            <View
              onStartShouldSetResponder={() => true}
              style={[
                styles.modalCard,
                {
                  backgroundColor: theme.surfaceContainer,
                  borderColor: theme.outlineVariant,
                },
              ]}>
              <View
                style={[
                  styles.modalHeader,
                  { borderBottomColor: theme.outlineVariant },
                ]}>
                <Text style={[styles.modalTitle, { color: theme.onSurface }]}>
                  Select Diet Type
                </Text>
                <Pressable
                  accessibilityLabel="Close diet menu"
                  hitSlop={10}
                  onPress={() => setDietMenuOpen(false)}
                  style={styles.modalCloseBtn}>
                  <X color={theme.onSurfaceVariant} size={20} />
                </Pressable>
              </View>

              <ScrollView
                style={styles.modalScroll}
                contentContainerStyle={styles.modalList}
                showsVerticalScrollIndicator={false}>
                {DIET_LIST.map((diet) => {
                  const active = draft.dietType === diet;
                  return (
                    <Pressable
                      key={diet}
                      onPress={() => {
                        onChangeDraft({ ...draft, dietType: diet });
                        setDietMenuOpen(false);
                      }}
                      style={({ pressed }) => [
                        styles.modalOption,
                        {
                          backgroundColor: active
                            ? theme.primaryContainer
                            : pressed
                              ? theme.surfaceContainerHigh
                              : 'transparent',
                        },
                      ]}>
                      <Text
                        style={[
                          styles.modalOptionText,
                          {
                            color: active ? theme.primary : theme.onSurface,
                          },
                        ]}>
                        {DIET_LABELS[diet]}
                      </Text>
                      {active ? <Check color={theme.primary} size={18} /> : null}
                    </Pressable>
                  );
                })}

                {draft.dietType !== null ? (
                  <Pressable
                    onPress={() => {
                      onChangeDraft({ ...draft, dietType: null });
                      setDietMenuOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.modalClearOption,
                      {
                        borderTopColor: theme.outlineVariant,
                        opacity: pressed ? 0.7 : 1,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.modalClearText,
                        { color: theme.onSurfaceVariant },
                      ]}>
                      Clear selection
                    </Text>
                  </Pressable>
                ) : null}
              </ScrollView>
            </View>
          </Pressable>
        </Modal>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: 16,
  },
  fieldBlock: {
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleSm,
  },
  ageBadge: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.labelMd,
  },
  miniLabel: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.labelSm,
    marginBottom: 4,
  },
  labelCenter: {
    textAlign: 'center',
  },
  selectBox: {
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  selectText: {
    flex: 1,
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodyMd,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    maxHeight: '75%',
    borderRadius: Radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  modalScroll: {
    flexGrow: 0,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalList: {
    padding: 8,
    gap: 2,
  },
  modalOption: {
    minHeight: 46,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalOptionText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodyMd,
  },
  modalClearOption: {
    minHeight: 44,
    marginTop: 4,
    paddingTop: 4,
    borderTopWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalClearText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  input: {
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodyMd,
  },
  inputCenter: {
    textAlign: 'center',
    fontFamily: Fonts.mono,
    paddingHorizontal: 8,
  },
  dobRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dobColSmall: {
    flex: 1,
    minWidth: 0,
  },
  dobColYear: {
    flex: 1.5,
    minWidth: 0,
  },
  unitInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  unitSuffix: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.labelMd,
    minWidth: 24,
  },
  weightRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  flex1: {
    flex: 1,
    minWidth: 0,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.full,
    borderWidth: 1,
    justifyContent: 'center',
  },
  chipText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  hintError: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodySm,
  },
});
