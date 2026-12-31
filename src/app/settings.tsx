import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Download,
  Mail,
  Minus,
  Plus,
  ShieldCheck,
  Upload,
  Volume2,
} from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  KeyboardAvoidingView,
  Linking,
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
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { SettingSwitchRow } from '@/components/ui/setting-switch-row';
import { SurfaceCard } from '@/components/ui/surface-card';
import { ExerciseThumbnail } from '@/components/workout/exercise-demo-modal';
import { Fonts, FontSizes, Radii, Spacing, TouchTargets } from '@/constants/theme';
import { useSettings } from '@/context/settings-context';
import { usePillarColors, useTheme } from '@/hooks/use-theme';
import {
  exportBackupToShareSheet,
  getBackupSummary,
  pickBackupFile,
  restoreBackupMerge,
} from '@/services/backupService';
import {
  calculateAge,
  formatDobPartsToIso,
  formatHeight,
  formatWeightGoalDelta,
  formatWeightShort,
  parseIsoDobToParts,
  sanitizeDisplayName,
} from '@/services/profileService';
import {
  isExactAlarmPermissionGranted,
  playCueChime,
  requestExactAlarmPermission,
  triggerHaptic,
} from '@/services/timerService';
import {
  DIET_LABELS,
  GENDER_LABELS,
  type AppThemeMode,
  type AthleteStyle,
  type DistanceUnit,
  type WeightUnit,
} from '@/types/workout';

const FEEDBACK_EMAIL = 'pulsebalance.in@gmail.com';
const PRIVACY_POLICY_URL =
  'https://ajayveersingh901.github.io/pulsebalance/privacy.html';

const REST_OPTIONS = [30, 60, 90, 120, 180];

const WEIGHT_OPTIONS: { value: WeightUnit; label: string }[] = [
  { value: 'kg', label: 'kg' },
  { value: 'lbs', label: 'lbs' },
];

const DISTANCE_OPTIONS: { value: DistanceUnit; label: string }[] = [
  { value: 'km', label: 'km' },
  { value: 'miles', label: 'miles' },
];

const THEME_OPTIONS: { value: AppThemeMode; label: string }[] = [
  { value: 'dark', label: 'OLED Dark' },
  { value: 'light', label: 'Light' },
];

const ATHLETE_STYLE_OPTIONS: { value: AthleteStyle; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

export default function SettingsScreen() {
  const theme = useTheme();
  const pillars = usePillarColors();
  const router = useRouter();
  const { settings, saving, saveSettings, refreshSettings } = useSettings();
  const committedGoalRef = useRef<number>(settings.weeklyGoal);
  const pendingGoalRef = useRef<number>(settings.weeklyGoal);
  const goalInFlightRef = useRef<number>(0);
  useEffect(() => {
    committedGoalRef.current = settings.weeklyGoal;
    if (goalInFlightRef.current === 0) {
      pendingGoalRef.current = settings.weeklyGoal;
    }
  }, [settings.weeklyGoal]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [showProfileErrors, setShowProfileErrors] = useState(false);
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
  const [backupBusy, setBackupBusy] = useState<'export' | 'restore' | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [exactAlarmGranted, setExactAlarmGranted] = useState<boolean>(
    Platform.OS !== 'android'
  );
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    cancelLabel?: string | null;
    onConfirm: () => void;
  } | null>(null);

  const lastBackupLabel = (() => {
    if (!settings.lastBackupAt) {
      return 'Not backed up yet';
    }
    const diffMs = nowMs - settings.lastBackupAt;
    if (diffMs < 60_000) {
      return 'Last backed up: Just now';
    }
    return `Last backed up: ${new Date(settings.lastBackupAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })}`;
  })();

  const refreshExactAlarmStatus = useCallback(() => {
    void isExactAlarmPermissionGranted().then((granted) => {
      setExactAlarmGranted(granted);
    });
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }
    refreshExactAlarmStatus();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refreshExactAlarmStatus();
      }
    });
    return () => {
      sub.remove();
    };
  }, [refreshExactAlarmStatus]);

  const handleEnableExactAlarm = useCallback(async () => {
    const granted = await requestExactAlarmPermission();
    setExactAlarmGranted(granted);
  }, []);

  const handleSendFeedback = useCallback(async () => {
    const appVersion = Constants.expoConfig?.version ?? '1.0.0';
    const platformLabel =
      Platform.OS === 'android'
        ? `Android (API ${Platform.Version})`
        : `${Platform.OS} ${Platform.Version}`;
    const subject = encodeURIComponent(`PulseBalance Feedback (v${appVersion})`);
    const body = encodeURIComponent(
      `Hi PulseBalance team,\n\n[Write your feedback, bug report, or feature idea here]\n\n---\nApp Version: ${appVersion}\nPlatform: ${platformLabel}`
    );
    const mailtoUrl = `mailto:${FEEDBACK_EMAIL}?subject=${subject}&body=${body}`;
    try {
      await Linking.openURL(mailtoUrl);
    } catch {
      setConfirmState({
        title: 'No Email App Found',
        message: `You can email your feedback or bug reports anytime to:\n${FEEDBACK_EMAIL}`,
        confirmLabel: 'OK',
        cancelLabel: null,
        onConfirm: () => setConfirmState(null),
      });
    }
  }, []);

  const handleOpenPrivacyPolicy = useCallback(async () => {
    try {
      await Linking.openURL(PRIVACY_POLICY_URL);
    } catch {
      setConfirmState({
        title: 'Privacy Policy',
        message: `View our Privacy Policy in your browser:\n${PRIVACY_POLICY_URL}`,
        confirmLabel: 'OK',
        cancelLabel: null,
        onConfirm: () => setConfirmState(null),
      });
    }
  }, []);

  const applyPatch = async (patch: Parameters<typeof saveSettings>[0]): Promise<boolean> => {
    setErrorMsg(null);
    try {
      await saveSettings(patch);
      return true;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save setting.');
      return false;
    }
  };

  const handleRerunOnboarding = () => {
    setErrorMsg(null);
    router.push('/onboarding?mode=rerun');
  };

  const openProfileEditor = () => {
    const dob = parseIsoDobToParts(settings.dateOfBirth);
    const h = formatHeightInputFromCm(settings.heightCm);
    setProfileDraft({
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
    });
    setShowProfileErrors(false);
    setEditingProfile(true);
  };

  const handleSaveProfile = async () => {
    const aboutErr = validateAboutStep(profileDraft);
    const bodyErr = validateBodyStep(profileDraft);
    if (aboutErr || bodyErr) {
      setShowProfileErrors(true);
      return;
    }
    const dob = formatDobPartsToIso(
      profileDraft.dobDay,
      profileDraft.dobMonth,
      profileDraft.dobYear
    );
    const height = parseHeightDraftToCm(profileDraft);
    const currentW = parseWeightDraftToKg(
      profileDraft.currentWeightText,
      profileDraft.weightUnit,
      'current weight'
    );
    const targetW = parseWeightDraftToKg(
      profileDraft.targetWeightText,
      profileDraft.weightUnit,
      'target weight'
    );

    const ok = await applyPatch({
      displayName: sanitizeDisplayName(profileDraft.displayName),
      gender: profileDraft.gender,
      dateOfBirth: dob.iso,
      heightCm: height.heightCm,
      heightUnit: profileDraft.heightUnit,
      weightUnit: profileDraft.weightUnit,
      currentWeightKg: currentW.weightKg,
      targetWeightKg: targetW.weightKg,
      dietType: profileDraft.dietType,
    });
    if (ok) {
      setShowProfileErrors(false);
      setEditingProfile(false);
    }
  };

  const profileAge = settings.dateOfBirth ? calculateAge(settings.dateOfBirth) : null;
  const profileSummaryRows: { label: string; value: string }[] = [];
  if (settings.displayName) {
    profileSummaryRows.push({ label: 'Name', value: settings.displayName });
  }
  if (settings.gender) {
    profileSummaryRows.push({
      label: 'Gender',
      value: GENDER_LABELS[settings.gender],
    });
  }
  if (profileAge !== null) {
    profileSummaryRows.push({ label: 'Age', value: `${profileAge} yrs` });
  }
  if (settings.heightCm !== null) {
    profileSummaryRows.push({
      label: 'Height',
      value: formatHeight(settings.heightCm, settings.heightUnit),
    });
  }
  if (settings.currentWeightKg !== null) {
    profileSummaryRows.push({
      label: 'Current Weight',
      value: formatWeightShort(settings.currentWeightKg, settings.weightUnit),
    });
  }
  if (settings.targetWeightKg !== null) {
    profileSummaryRows.push({
      label: 'Target Weight',
      value: formatWeightShort(settings.targetWeightKg, settings.weightUnit),
    });
  }
  if (settings.dietType) {
    profileSummaryRows.push({
      label: 'Diet',
      value: DIET_LABELS[settings.dietType],
    });
  }

  const handleExportBackup = async () => {
    if (backupBusy) {
      return;
    }
    setErrorMsg(null);
    setBackupBusy('export');
    try {
      await exportBackupToShareSheet();
      const exportedAt = Date.now();
      setConfirmState({
        title: 'Backup File Ready',
        message:
          'Did you finish saving or sharing your JSON backup? (Android does not tell apps if the share sheet was cancelled.)',
        confirmLabel: 'Yes, Mark Saved',
        cancelLabel: 'Not Saved',
        onConfirm: () => {
          setConfirmState(null);
          void applyPatch({ lastBackupAt: exportedAt }).then((ok) => {
            if (ok) {
              setNowMs(exportedAt);
            }
          });
        },
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not export backup.');
    } finally {
      setBackupBusy(null);
    }
  };

  const handleRestoreBackup = async () => {
    if (backupBusy) {
      return;
    }
    setErrorMsg(null);
    setBackupBusy('restore');
    try {
      const backup = await pickBackupFile();
      if (!backup) {
        return;
      }
      const summary = getBackupSummary(backup);
      setBackupBusy(null);
      setConfirmState({
        title: 'Restore Backup (Merge)?',
        message: `This backup contains:\n• ${summary.workoutCount} workouts (${summary.setCount} sets)\n• ${summary.customProgramCount} custom templates\n• ${summary.customExerciseCount} custom exercises\n\nExisting data stays safe — missing records and settings will be restored.`,
        confirmLabel: 'Restore',
        cancelLabel: 'Cancel',
        onConfirm: () => {
          setConfirmState(null);
          setBackupBusy('restore');
          void restoreBackupMerge(backup)
            .then(async (result) => {
              await refreshSettings();
              setConfirmState({
                title: 'Backup Restored',
                message: `Added ${result.workoutsAdded} workouts, ${result.setsAdded} sets, ${result.programsAdded} templates, and ${result.exercisesAdded} exercises. ${
                  result.settingsRestored
                    ? 'Settings restored.'
                    : 'Kept your current local settings.'
                }`,
                confirmLabel: 'Done',
                cancelLabel: null,
                onConfirm: () => setConfirmState(null),
              });
            })
            .catch((err) => {
              setErrorMsg(
                err instanceof Error ? err.message : 'Failed to restore backup.'
              );
            })
            .finally(() => setBackupBusy(null));
        },
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not read backup file.');
      setBackupBusy(null);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.surface }]} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.outlineVariant }]}>
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Back"
          style={[
            styles.backBtn,
            { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant },
          ]}>
          <ArrowLeft color={theme.onSurface} size={20} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.onSurface }]}>Settings</Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.safe}
        behavior="padding">
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {errorMsg && (
          <Text style={[styles.errorText, { color: pillars.strength.color }]}>{errorMsg}</Text>
        )}

        {/* Profile & Goals (Optional Local) */}
        <SurfaceCard>
          <View style={styles.rowBetween}>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.sectionTitle, { color: theme.onSurface, marginBottom: 0 }]}>
                Profile &amp; Goals
              </Text>
              <Text style={[styles.subLabel, { color: theme.onSurfaceVariant }]}>
                Optional local details — never uploaded
              </Text>
            </View>
            {!editingProfile ? (
              <Pressable
                onPress={openProfileEditor}
                style={({ pressed }) => [
                  styles.allowPill,
                  {
                    backgroundColor: theme.surfaceContainerHigh,
                    borderColor: theme.outlineVariant,
                    borderWidth: 1,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}>
                <Text style={[styles.allowPillText, { color: theme.onSurface }]}>
                  {profileSummaryRows.length > 0 ? 'Edit' : 'Add'}
                </Text>
              </Pressable>
            ) : null}
          </View>

          {editingProfile ? (
            <View style={styles.profileEditorWrap}>
              <AboutYouFields
                draft={profileDraft}
                onChange={(patch) => {
                  setProfileDraft((prev) => ({ ...prev, ...patch }));
                }}
                errorColor={pillars.strength.color}
                showErrors={showProfileErrors}
              />
              <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />
              <BodyGoalsFields
                draft={profileDraft}
                onChangeDraft={(next) => {
                  setProfileDraft(next);
                }}
                errorColor={pillars.strength.color}
                showErrors={showProfileErrors}
              />
              <View style={styles.backupBtnRow}>
                <Pressable
                  disabled={saving}
                  onPress={() => {
                    setShowProfileErrors(false);
                    setEditingProfile(false);
                  }}
                  style={({ pressed }) => [
                    styles.backupBtn,
                    {
                      backgroundColor: theme.surfaceContainerHigh,
                      borderColor: theme.outlineVariant,
                      borderWidth: 1,
                      opacity: pressed || saving ? 0.72 : 1,
                    },
                  ]}>
                  <Text style={[styles.backupBtnText, { color: theme.onSurface }]}>
                    Cancel
                  </Text>
                </Pressable>
                <Pressable
                  disabled={saving}
                  onPress={() => void handleSaveProfile()}
                  style={({ pressed }) => [
                    styles.backupBtn,
                    {
                      backgroundColor: theme.primary,
                      opacity: pressed || saving ? 0.72 : 1,
                    },
                  ]}>
                  <Text style={[styles.backupBtnText, { color: theme.onPrimary }]}>
                    Save Profile
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : profileSummaryRows.length > 0 ? (
            <View style={styles.profileSummaryList}>
              {profileSummaryRows.map((item) => (
                <View key={item.label} style={styles.profileSummaryRow}>
                  <Text style={[styles.subLabel, { color: theme.onSurfaceVariant }]}>
                    {item.label}
                  </Text>
                  <Text style={[styles.profileSummaryVal, { color: theme.onSurface }]}>
                    {item.value}
                  </Text>
                </View>
              ))}
              {settings.currentWeightKg !== null && settings.targetWeightKg !== null ? (
                <Text style={[styles.profileDeltaHint, { color: theme.primary }]}>
                  {formatWeightGoalDelta(
                    settings.currentWeightKg,
                    settings.targetWeightKg,
                    settings.weightUnit
                  )}
                </Text>
              ) : null}
            </View>
          ) : (
            <Text style={[styles.subLabel, { color: theme.onSurfaceVariant }]}>
              Tap Add to set your name, height, weight target, or diet preference.
            </Text>
          )}
        </SurfaceCard>

        {/* Training Preferences */}
        <SurfaceCard>
          <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>
            Training Preferences
          </Text>

          <View style={styles.rowBetween}>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.label, { color: theme.onSurface }]}>Weekly Active Goal</Text>
              <Text style={[styles.subLabel, { color: theme.onSurfaceVariant }]}>
                Days per week for your streak
              </Text>
            </View>
            <View style={styles.stepper}>
              <Pressable
                disabled={settings.weeklyGoal <= 2}
                accessibilityLabel="Decrease weekly active goal"
                onPress={() => {
                  const next = Math.max(2, pendingGoalRef.current - 1);
                  pendingGoalRef.current = next;
                  goalInFlightRef.current += 1;
                  void applyPatch({ weeklyGoal: next }).then((ok) => {
                    goalInFlightRef.current = Math.max(0, goalInFlightRef.current - 1);
                    if (!ok && goalInFlightRef.current === 0) {
                      pendingGoalRef.current = committedGoalRef.current;
                    }
                  });
                }}
                style={[
                  styles.stepBtn,
                  {
                    backgroundColor: theme.surfaceContainerHigh,
                    borderColor: theme.outlineVariant,
                    opacity: settings.weeklyGoal <= 2 ? 0.4 : 1,
                  },
                ]}>
                <Minus color={theme.onSurface} size={16} />
              </Pressable>
              <Text style={[styles.stepValue, { color: theme.primary }]}>
                {settings.weeklyGoal}d
              </Text>
              <Pressable
                disabled={settings.weeklyGoal >= 7}
                accessibilityLabel="Increase weekly active goal"
                onPress={() => {
                  const next = Math.min(7, pendingGoalRef.current + 1);
                  pendingGoalRef.current = next;
                  goalInFlightRef.current += 1;
                  void applyPatch({ weeklyGoal: next }).then((ok) => {
                    goalInFlightRef.current = Math.max(0, goalInFlightRef.current - 1);
                    if (!ok && goalInFlightRef.current === 0) {
                      pendingGoalRef.current = committedGoalRef.current;
                    }
                  });
                }}
                style={[
                  styles.stepBtn,
                  {
                    backgroundColor: theme.surfaceContainerHigh,
                    borderColor: theme.outlineVariant,
                    opacity: settings.weeklyGoal >= 7 ? 0.4 : 1,
                  },
                ]}>
                <Plus color={theme.onSurface} size={16} />
              </Pressable>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />

          <Text style={[styles.label, { color: theme.onSurface }]}>Weight Unit</Text>
          <SegmentedControl
            options={WEIGHT_OPTIONS}
            value={settings.weightUnit}
            disabled={editingProfile}
            onChange={(unit) => void applyPatch({ weightUnit: unit })}
          />

          <Text style={[styles.label, { color: theme.onSurface, marginTop: 4 }]}>Distance Unit</Text>
          <SegmentedControl
            options={DISTANCE_OPTIONS}
            value={settings.distanceUnit}
            onChange={(unit) => void applyPatch({ distanceUnit: unit })}
          />

          <Text style={[styles.label, { color: theme.onSurface, marginTop: 4 }]}>
            Default Rest Timer
          </Text>
          <View style={styles.restWrap}>
            {REST_OPTIONS.map((sec) => {
              const active = settings.defaultRestSec === sec;
              return (
                <Pressable
                  key={sec}
                  onPress={() => void applyPatch({ defaultRestSec: sec })}
                  style={[
                    styles.restChip,
                    {
                      backgroundColor: active ? theme.primary : theme.surfaceContainerHigh,
                      borderColor: active ? theme.primary : theme.outlineVariant,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.restText,
                      { color: active ? theme.onPrimary : theme.onSurface },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}>
                    {sec}s
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </SurfaceCard>

        {/* Workout Player Controls */}
        <SurfaceCard>
          <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>Workout Player</Text>

          <SettingSwitchRow
            title="Keep Screen Awake"
            subtitle="Prevents auto-lock while exercising"
            value={settings.keepAwakeEnabled}
            onValueChange={(val) => void applyPatch({ keepAwakeEnabled: val })}
          />

          <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />

          <SettingSwitchRow
            title="Audio Chimes"
            subtitle="Plays sound cues on countdowns"
            value={settings.soundEnabled}
            onValueChange={(val) => void applyPatch({ soundEnabled: val })}
          />

          <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />

          <SettingSwitchRow
            title="Haptic Vibrations"
            subtitle="Vibrates when rest or interval ends"
            value={settings.hapticsEnabled}
            onValueChange={(val) => void applyPatch({ hapticsEnabled: val })}
          />

          {Platform.OS === 'android' ? (
            <>
              <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />
              <View style={styles.rowBetween}>
                <View style={styles.rowTextWrap}>
                  <Text style={[styles.label, { color: theme.onSurface }]}>
                    Exact Lock-Screen Timers
                  </Text>
                  <Text style={[styles.subLabel, { color: theme.onSurfaceVariant }]}>
                    Fires rest alerts right at 00:00 when locked
                  </Text>
                </View>
                {exactAlarmGranted ? (
                  <View
                    style={[
                      styles.statusPill,
                      {
                        backgroundColor: theme.primaryContainer,
                        borderColor: theme.primary,
                      },
                    ]}>
                    <Text style={[styles.statusPillText, { color: theme.primary }]}>
                      Enabled
                    </Text>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => void handleEnableExactAlarm()}
                    style={({ pressed }) => [
                      styles.allowPill,
                      {
                        backgroundColor: theme.primary,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}>
                    <Text style={[styles.allowPillText, { color: theme.onPrimary }]}>
                      Allow
                    </Text>
                  </Pressable>
                )}
              </View>
            </>
          ) : null}

          <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />

          <Pressable
            disabled={!settings.soundEnabled && !settings.hapticsEnabled}
            onPress={() => {
              playCueChime(settings.soundEnabled);
              triggerHaptic('complete', settings.hapticsEnabled);
            }}
            style={({ pressed }) => [
              styles.testCueBtn,
              {
                backgroundColor: theme.surfaceContainerHigh,
                borderColor: theme.outlineVariant,
                opacity:
                  !settings.soundEnabled && !settings.hapticsEnabled
                    ? 0.45
                    : pressed
                      ? 0.78
                      : 1,
              },
            ]}>
            <Volume2
              color={
                settings.soundEnabled || settings.hapticsEnabled
                  ? theme.primary
                  : theme.onSurfaceVariant
              }
              size={16}
            />
            <Text style={[styles.testCueBtnText, { color: theme.onSurface }]}>
              Test Chime &amp; Vibration
            </Text>
          </Pressable>
          {!settings.soundEnabled && !settings.hapticsEnabled ? (
            <Text style={[styles.testCueHint, { color: theme.onSurfaceVariant }]}>
              Turn on sound or haptics to test
            </Text>
          ) : null}
        </SurfaceCard>

        {/* Appearance */}
        <SurfaceCard>
          <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>Appearance</Text>
          <SegmentedControl
            options={THEME_OPTIONS}
            value={settings.theme}
            onChange={(mode) => void applyPatch({ theme: mode })}
            labelFont="body"
          />

          <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />

          <View style={styles.rowTextWrap}>
            <Text style={[styles.label, { color: theme.onSurface }]}>
              Illustration Style
            </Text>
            <Text style={[styles.subLabel, { color: theme.onSurfaceVariant }]}>
              Choose the athlete shown in exercise diagrams
            </Text>
          </View>
          <SegmentedControl
            options={ATHLETE_STYLE_OPTIONS}
            value={settings.athleteStyle}
            onChange={(style) => void applyPatch({ athleteStyle: style })}
            labelFont="body"
          />
          <View style={styles.stylePreviewRow}>
            <ExerciseThumbnail
              exerciseId="seed-ex-pushup"
              fill
              styleOverride={settings.athleteStyle}
            />
            <ExerciseThumbnail
              exerciseId="seed-ex-downward-dog"
              fill
              styleOverride={settings.athleteStyle}
            />
          </View>
        </SurfaceCard>

        {/* Backup & Setup */}
        <SurfaceCard>
          <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>Data &amp; Setup</Text>

          <View style={styles.rowTextWrap}>
            <Text style={[styles.label, { color: theme.onSurface }]}>JSON Backup &amp; Restore</Text>
            <Text style={[styles.subLabel, { color: theme.onSurfaceVariant }]}>
              Save all workouts, templates &amp; settings locally — zero cloud required
            </Text>
          </View>

          <View style={styles.backupBtnRow}>
            <Pressable
              disabled={backupBusy !== null}
              onPress={() => void handleExportBackup()}
              style={({ pressed }) => [
                styles.backupBtn,
                {
                  backgroundColor: theme.primary,
                  opacity: pressed || backupBusy !== null ? 0.72 : 1,
                },
              ]}>
              {backupBusy === 'export' ? (
                <ActivityIndicator color={theme.onPrimary} size="small" />
              ) : (
                <Download color={theme.onPrimary} size={16} />
              )}
              <Text style={[styles.backupBtnText, { color: theme.onPrimary }]}>
                Export JSON
              </Text>
            </Pressable>

            <Pressable
              disabled={backupBusy !== null}
              onPress={() => void handleRestoreBackup()}
              style={({ pressed }) => [
                styles.backupBtn,
                {
                  backgroundColor: theme.surfaceContainerHigh,
                  borderColor: theme.outlineVariant,
                  borderWidth: 1,
                  opacity: pressed || backupBusy !== null ? 0.72 : 1,
                },
              ]}>
              {backupBusy === 'restore' ? (
                <ActivityIndicator color={theme.onSurface} size="small" />
              ) : (
                <Upload color={theme.onSurface} size={16} />
              )}
              <Text style={[styles.backupBtnText, { color: theme.onSurface }]}>
                Restore
              </Text>
            </Pressable>
          </View>

          <Text style={[styles.backupMeta, { color: theme.onSurfaceVariant }]}>
            {lastBackupLabel}
          </Text>

          <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />

          <Pressable
            disabled={saving}
            onPress={() => handleRerunOnboarding()}
            style={({ pressed }) => [
              styles.outlineBtn,
              {
                borderColor: theme.outline,
                backgroundColor: theme.surface,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <Text style={[styles.outlineBtnText, { color: theme.onSurface }]}>
              Re-run Onboarding Setup
            </Text>
          </Pressable>
        </SurfaceCard>

        {/* Support & Legal */}
        <SurfaceCard>
          <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>Support &amp; Legal</Text>

          <View style={styles.rowTextWrap}>
            <Text style={[styles.label, { color: theme.onSurface }]}>
              Feedback &amp; Privacy
            </Text>
            <Text style={[styles.subLabel, { color: theme.onSurfaceVariant }]}>
              Send bug reports or feature ideas straight to {FEEDBACK_EMAIL}
            </Text>
          </View>

          <View style={styles.backupBtnRow}>
            <Pressable
              onPress={() => void handleSendFeedback()}
              style={({ pressed }) => [
                styles.backupBtn,
                {
                  backgroundColor: theme.surfaceContainerHigh,
                  borderColor: theme.outlineVariant,
                  borderWidth: 1,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}>
              <Mail color={theme.primary} size={16} />
              <Text
                style={[styles.backupBtnText, { color: theme.onSurface }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}>
                Send Feedback
              </Text>
            </Pressable>

            <Pressable
              onPress={() => void handleOpenPrivacyPolicy()}
              style={({ pressed }) => [
                styles.backupBtn,
                {
                  backgroundColor: theme.surfaceContainerHigh,
                  borderColor: theme.outlineVariant,
                  borderWidth: 1,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}>
              <ShieldCheck color={theme.primary} size={16} />
              <Text
                style={[styles.backupBtnText, { color: theme.onSurface }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}>
                Privacy Policy
              </Text>
            </Pressable>
          </View>
        </SurfaceCard>

        <Text style={[styles.footerNote, { color: theme.onSurfaceVariant }]}>
          PulseBalance v{Constants.expoConfig?.version ?? '1.0.0'} • 100% Ad-Free &amp; Offline-First
        </Text>
      </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmModal
        visible={confirmState !== null}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        cancelLabel={confirmState?.cancelLabel}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.headlineMd,
  },
  headerSpacer: {
    width: 44,
  },
  scrollContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.sectionGap,
  },
  errorText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.bodyMd,
  },
  sectionTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleMd,
    marginBottom: 4,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowTextWrap: {
    flex: 1,
    gap: 2,
  },
  label: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.titleSm,
  },
  subLabel: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.titleMd,
    minWidth: 30,
    textAlign: 'center',
  },
  divider: {
    height: 1,
  },
  stylePreviewRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginTop: 4,
  },
  restWrap: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: 6,
  },
  restChip: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    paddingHorizontal: 4,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restText: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelMd,
  },
  backupBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  backupBtn: {
    flex: 1,
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  backupBtnText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.titleSm,
  },
  backupMeta: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    textAlign: 'center',
    marginTop: 2,
  },
  testCueBtn: {
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  testCueBtnText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.titleSm,
  },
  testCueHint: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    textAlign: 'center',
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  statusPillText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelMd,
  },
  allowPill: {
    minHeight: 36,
    paddingHorizontal: 16,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  allowPillText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelMd,
  },
  outlineBtn: {
    minHeight: TouchTargets.minTap,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  outlineBtnText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: FontSizes.labelMd,
  },
  profileEditorWrap: {
    gap: 14,
    marginTop: 6,
  },
  profileSummaryList: {
    gap: 6,
    marginTop: 4,
  },
  profileSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  profileSummaryVal: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.bodyMd,
  },
  profileDeltaHint: {
    fontFamily: Fonts.monoBold,
    fontSize: FontSizes.labelMd,
    marginTop: 4,
  },
  footerNote: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    textAlign: 'center',
    marginTop: 4,
  },
});
