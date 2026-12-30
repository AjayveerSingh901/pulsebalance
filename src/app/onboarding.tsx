import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Check } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AboutYouFields,
  BodyGoalsFields,
  formatHeightInputFromCm,
  formatWeightInputFromKg,
  parseHeightDraftToCm,
  parseWeightDraftToKg,
  validateAboutStep,
  validateBodyStep,
  type ProfileFormDraft,
} from '@/components/profile/profile-fields';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { SettingSwitchRow } from '@/components/ui/setting-switch-row';
import { SurfaceCard } from '@/components/ui/surface-card';
import { ExerciseThumbnail } from '@/components/workout/exercise-demo-modal';
import {
  Fonts,
  FontSizes,
  Radii,
  Spacing,
  TouchTargets,
  type PillarKey,
} from '@/constants/theme';
import { useSettings } from '@/context/settings-context';
import { usePillarColors, useTheme } from '@/hooks/use-theme';
import {
  formatDobPartsToIso,
  parseIsoDobToParts,
  sanitizeDisplayName,
} from '@/services/profileService';
import {
  CATEGORY_LABELS,
  CATEGORY_TO_PILLAR,
  type AthleteStyle,
  type Category9,
  type DistanceUnit,
  type GenderOption,
  type WeightUnit,
} from '@/types/workout';

const TOTAL_STEPS = 5;
const GOAL_OPTIONS = [2, 3, 4, 5, 6, 7];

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

const WEIGHT_OPTIONS: { value: WeightUnit; label: string }[] = [
  { value: 'kg', label: 'kg' },
  { value: 'lbs', label: 'lbs' },
];

const DISTANCE_OPTIONS: { value: DistanceUnit; label: string }[] = [
  { value: 'km', label: 'km' },
  { value: 'miles', label: 'miles' },
];

const ATHLETE_STYLE_OPTIONS: { value: AthleteStyle; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

type OnboardingStep = 1 | 2 | 3 | 4 | 5;

export default function OnboardingScreen() {
  const theme = useTheme();
  const pillars = usePillarColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const isRerun = params.mode === 'rerun';
  const { settings, saving, saveSettings } = useSettings();

  const [step, setStep] = useState<OnboardingStep>(1);
  const [profileDraft, setProfileDraft] = useState<ProfileFormDraft>(() => {
    const dob = parseIsoDobToParts(settings.dateOfBirth);
    const h = formatHeightInputFromCm(settings.heightCm);
    return {
      displayName: settings.displayName,
      gender: settings.gender,
      dobDay: dob.day,
      dobMonth: dob.month,
      dobYear: dob.year,
      heightUnit: settings.heightUnit,
      heightCmText: h.cmText,
      heightFeetText: h.feetText,
      heightInchesText: h.inchesText,
      weightUnit: settings.weightUnit,
      currentWeightText: formatWeightInputFromKg(
        settings.currentWeightKg,
        settings.weightUnit
      ),
      targetWeightText: formatWeightInputFromKg(
        settings.targetWeightKg,
        settings.weightUnit
      ),
      dietType: settings.dietType,
    };
  });
  const [weeklyGoal, setWeeklyGoal] = useState<number>(settings.weeklyGoal);
  const [favorites, setFavorites] = useState<Category9[]>(settings.favoriteCategories);
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>(settings.distanceUnit);
  const [athleteStyle, setAthleteStyle] = useState<AthleteStyle>(settings.athleteStyle);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(settings.soundEnabled);
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(settings.hapticsEnabled);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step > 1) {
        setSaveError(null);
        setShowErrors(false);
        setStep((s) => (s - 1) as OnboardingStep);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [step]);

  const toggleCategory = (cat: Category9) => {
    setFavorites((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const handleGenderPicked = (gender: GenderOption) => {
    if (gender === 'male' || gender === 'female') {
      setAthleteStyle(gender);
    }
  };

  const finishSetup = async (skipDefaults: boolean) => {
    setSaveError(null);
    try {
      if (skipDefaults) {
        if (isRerun) {
          router.back();
          return;
        }
        await saveSettings({ onboardingDone: true });
      } else {
        const dobResult = formatDobPartsToIso(
          profileDraft.dobDay,
          profileDraft.dobMonth,
          profileDraft.dobYear
        );
        if (dobResult.error) {
          setShowErrors(true);
          setStep(1);
          return;
        }
        const heightResult = parseHeightDraftToCm(profileDraft);
        if (heightResult.error) {
          setShowErrors(true);
          setStep(2);
          return;
        }
        const currentWeightResult = parseWeightDraftToKg(
          profileDraft.currentWeightText,
          profileDraft.weightUnit,
          'current weight'
        );
        if (currentWeightResult.error) {
          setShowErrors(true);
          setStep(2);
          return;
        }
        const targetWeightResult = parseWeightDraftToKg(
          profileDraft.targetWeightText,
          profileDraft.weightUnit,
          'target weight'
        );
        if (targetWeightResult.error) {
          setShowErrors(true);
          setStep(2);
          return;
        }

        await saveSettings({
          displayName: sanitizeDisplayName(profileDraft.displayName),
          gender: profileDraft.gender,
          dateOfBirth: dobResult.iso,
          heightCm: heightResult.heightCm,
          heightUnit: profileDraft.heightUnit,
          currentWeightKg: currentWeightResult.weightKg,
          targetWeightKg: targetWeightResult.weightKg,
          dietType: profileDraft.dietType,
          weeklyGoal,
          favoriteCategories: favorites,
          weightUnit: profileDraft.weightUnit,
          distanceUnit,
          athleteStyle,
          soundEnabled,
          hapticsEnabled,
          onboardingDone: true,
        });
      }
      if (isRerun) {
        router.back();
      } else {
        router.replace('/(tabs)');
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save preferences.');
    }
  };

  const handleNext = () => {
    setSaveError(null);
    if (step === 1) {
      const err = validateAboutStep(profileDraft);
      if (err) {
        setShowErrors(true);
        return;
      }
      setShowErrors(false);
      setStep(2);
    } else if (step === 2) {
      const err = validateBodyStep(profileDraft);
      if (err) {
        setShowErrors(true);
        return;
      }
      setShowErrors(false);
      setStep(3);
    } else if (step === 3) {
      setStep(4);
    } else if (step === 4) {
      setStep(5);
    } else {
      void finishSetup(false);
    }
  };

  const handleBack = () => {
    setSaveError(null);
    setShowErrors(false);
    setStep((s) => (s > 1 ? ((s - 1) as OnboardingStep) : 1));
  };

  const handleWeightUnitChange = (nextUnit: WeightUnit) => {
    if (profileDraft.weightUnit === nextUnit) {
      return;
    }
    const cw = parseWeightDraftToKg(
      profileDraft.currentWeightText,
      profileDraft.weightUnit,
      'weight'
    );
    const tw = parseWeightDraftToKg(
      profileDraft.targetWeightText,
      profileDraft.weightUnit,
      'target weight'
    );
    setProfileDraft((prev) => ({
      ...prev,
      weightUnit: nextUnit,
      currentWeightText:
        cw.weightKg !== null && !cw.error
          ? formatWeightInputFromKg(cw.weightKg, nextUnit)
          : prev.currentWeightText,
      targetWeightText:
        tw.weightKg !== null && !tw.error
          ? formatWeightInputFromKg(tw.weightKg, nextUnit)
          : prev.targetWeightText,
    }));
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.surface }]}
      edges={['top', 'bottom']}>
      {/* Top Progress & Skip */}
      <View style={styles.topBar}>
        <Text style={[styles.stepLabel, { color: theme.primary }]}>
          Step {step} of {TOTAL_STEPS}
        </Text>
        <Pressable
          disabled={saving}
          onPress={() => void finishSetup(true)}
          hitSlop={10}
          style={styles.skipBtn}>
          <Text style={[styles.skipText, { color: theme.onSurfaceVariant }]}>Skip Setup</Text>
        </Pressable>
      </View>

      {/* Progress Bar */}
      <View style={[styles.progressTrack, { backgroundColor: theme.surfaceContainerHigh }]}>
        <View
          style={[
            styles.progressFill,
            { backgroundColor: theme.primary, width: `${(step / TOTAL_STEPS) * 100}%` },
          ]}
        />
      </View>

      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {step === 1 && (
            <View style={styles.section}>
              <Text style={[styles.title, { color: theme.onSurface }]}>About you</Text>
              <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
                Optional and stored only on this phone — no account, no login.
              </Text>
              <SurfaceCard>
                <AboutYouFields
                  draft={profileDraft}
                  onChange={(patch) => {
                    setSaveError(null);
                    setProfileDraft((prev) => ({ ...prev, ...patch }));
                  }}
                  onGenderPicked={handleGenderPicked}
                  errorColor={pillars.strength.color}
                  showErrors={showErrors}
                />
              </SurfaceCard>
            </View>
          )}

          {step === 2 && (
            <View style={styles.section}>
              <Text style={[styles.title, { color: theme.onSurface }]}>
                Body &amp; targets
              </Text>
              <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
                Optional private baseline — update anytime in Settings.
              </Text>
              <SurfaceCard>
                <BodyGoalsFields
                  draft={profileDraft}
                  onChangeDraft={(next) => {
                    setSaveError(null);
                    setProfileDraft(next);
                  }}
                  errorColor={pillars.strength.color}
                  showErrors={showErrors}
                />
              </SurfaceCard>
            </View>
          )}

          {step === 3 && (
            <View style={styles.section}>
              <Text style={[styles.title, { color: theme.onSurface }]}>
                How many days a week do you want to move?
              </Text>
              <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
                Every activity counts—even a 10-minute stretch. Zero daily-streak guilt.
              </Text>

              <View style={styles.goalGrid}>
                {GOAL_OPTIONS.map((days) => {
                  const selected = weeklyGoal === days;
                  return (
                    <Pressable
                      key={days}
                      onPress={() => setWeeklyGoal(days)}
                      style={[
                        styles.goalTile,
                        {
                          backgroundColor: selected ? theme.primary : theme.surfaceContainer,
                          borderColor: selected ? theme.primary : theme.outlineVariant,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.goalNumber,
                          { color: selected ? theme.onPrimary : theme.onSurface },
                        ]}>
                        {days}
                      </Text>
                      <Text
                        style={[
                          styles.goalUnit,
                          { color: selected ? theme.onPrimary : theme.onSurfaceVariant },
                        ]}>
                        days/wk
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {step === 4 && (
            <View style={styles.section}>
              <Text style={[styles.title, { color: theme.onSurface }]}>
                Which activities do you enjoy?
              </Text>
              <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
                Pick your favorites across gym, home, cardio, yoga, and sports.
              </Text>

              <View style={styles.chipWrap}>
                {ALL_CATEGORIES.map((cat) => {
                  const selected = favorites.includes(cat);
                  const pillarKey: PillarKey = CATEGORY_TO_PILLAR[cat];
                  const pillar = pillars[pillarKey];
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => toggleCategory(cat)}
                      style={[
                        styles.catChip,
                        {
                          backgroundColor: selected ? theme.primary : theme.surfaceContainer,
                          borderColor: selected ? theme.primary : theme.outlineVariant,
                        },
                      ]}>
                      <View
                        style={[
                          styles.dot,
                          { backgroundColor: selected ? theme.onPrimary : pillar.color },
                        ]}
                      />
                      <Text
                        style={[
                          styles.catText,
                          { color: selected ? theme.onPrimary : theme.onSurface },
                        ]}>
                        {CATEGORY_LABELS[cat]}
                      </Text>
                      {selected && <Check color={theme.onPrimary} size={14} />}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {step === 5 && (
            <View style={styles.section}>
              <Text style={[styles.title, { color: theme.onSurface }]}>
                Set your units &amp; cues
              </Text>
              <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
                You can adjust any of these anytime in Settings.
              </Text>

              <SurfaceCard>
                <Text style={[styles.cardLabel, { color: theme.onSurface }]}>Weight Unit</Text>
                <SegmentedControl
                  options={WEIGHT_OPTIONS}
                  value={profileDraft.weightUnit}
                  onChange={handleWeightUnitChange}
                />

                <Text style={[styles.cardLabel, { color: theme.onSurface, marginTop: 6 }]}>
                  Distance Unit
                </Text>
                <SegmentedControl
                  options={DISTANCE_OPTIONS}
                  value={distanceUnit}
                  onChange={setDistanceUnit}
                />

                <Text style={[styles.cardLabel, { color: theme.onSurface, marginTop: 6 }]}>
                  Illustration Style
                </Text>
                <SegmentedControl
                  options={ATHLETE_STYLE_OPTIONS}
                  value={athleteStyle}
                  onChange={setAthleteStyle}
                  labelFont="body"
                />
                <View style={styles.stylePreviewRow}>
                  <ExerciseThumbnail
                    exerciseId="seed-ex-pushup"
                    fill
                    styleOverride={athleteStyle}
                  />
                  <ExerciseThumbnail
                    exerciseId="seed-ex-downward-dog"
                    fill
                    styleOverride={athleteStyle}
                  />
                </View>
              </SurfaceCard>

              <SurfaceCard>
                <SettingSwitchRow
                  title="Audio Chimes"
                  subtitle="Soft beeps on timer transitions"
                  value={soundEnabled}
                  onValueChange={setSoundEnabled}
                />

                <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />

                <SettingSwitchRow
                  title="Haptic Vibrations"
                  subtitle="Tactile buzz when rest timer ends"
                  value={hapticsEnabled}
                  onValueChange={setHapticsEnabled}
                />
              </SurfaceCard>
            </View>
          )}

          {saveError && (
            <Text style={[styles.errorText, { color: pillars.strength.color }]}>
              {saveError}
            </Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Thumb Action Zone */}
      <View
        style={[
          styles.footer,
          { borderTopColor: theme.outlineVariant, backgroundColor: theme.surface },
        ]}>
        {step > 1 && (
          <Pressable
            disabled={saving}
            onPress={handleBack}
            style={[
              styles.backBtn,
              { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant },
            ]}>
            <ArrowLeft color={theme.onSurface} size={20} />
          </Pressable>
        )}
        <Pressable
          disabled={saving}
          onPress={handleNext}
          style={({ pressed }) => [
            styles.primaryBtn,
            { backgroundColor: theme.primary, opacity: pressed || saving ? 0.85 : 1 },
          ]}>
          <Text style={[styles.primaryBtnText, { color: theme.onPrimary }]}>
            {step === TOTAL_STEPS ? (saving ? 'Saving...' : 'Start Moving') : 'Continue'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex1: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
  },
  stepLabel: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelMd,
  },
  skipBtn: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  skipText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  progressTrack: {
    height: 4,
    marginHorizontal: Spacing.pageMargin,
    borderRadius: Radii.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  scrollContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.five,
    gap: Spacing.sectionGap,
  },
  section: {
    gap: 16,
  },
  title: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.displayLg,
    lineHeight: 34,
  },
  subtitle: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    lineHeight: 21,
  },
  goalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
  goalTile: {
    flexGrow: 1,
    flexBasis: '30%',
    minHeight: 88,
    borderRadius: Radii.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  goalNumber: {
    fontFamily: Fonts.monoBold,
    fontSize: 24,
  },
  goalUnit: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelSm,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: TouchTargets.minTap,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: Radii.full,
  },
  catText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelLg,
  },
  cardLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleSm,
  },
  stylePreviewRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginTop: 4,
  },
  divider: {
    height: 1,
  },
  errorText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodyMd,
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: Spacing.three,
    borderTopWidth: 1,
  },
  backBtn: {
    width: TouchTargets.primaryCtaHeight,
    height: TouchTargets.primaryCtaHeight,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    flex: 1,
    minHeight: TouchTargets.primaryCtaHeight,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelLg,
  },
});
