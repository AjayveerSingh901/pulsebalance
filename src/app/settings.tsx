import { useRouter } from 'expo-router';
import { ArrowLeft, Minus, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SegmentedControl } from '@/components/ui/segmented-control';
import { SettingSwitchRow } from '@/components/ui/setting-switch-row';
import { SurfaceCard } from '@/components/ui/surface-card';
import { Fonts, FontSizes, Pillars, Radii, Spacing, TouchTargets } from '@/constants/theme';
import { useSettings } from '@/context/settings-context';
import { useTheme } from '@/hooks/use-theme';
import type { AppThemeMode, DistanceUnit, WeightUnit } from '@/types/workout';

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

export default function SettingsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { settings, saving, saveSettings } = useSettings();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const applyPatch = async (patch: Parameters<typeof saveSettings>[0]) => {
    setErrorMsg(null);
    try {
      await saveSettings(patch);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save setting.');
    }
  };

  const handleRerunOnboarding = async () => {
    setErrorMsg(null);
    try {
      await saveSettings({ onboardingDone: false });
      router.replace('/onboarding');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to open onboarding.');
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.surface }]} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.outlineVariant }]}>
        <Pressable
          onPress={() => router.back()}
          style={[
            styles.backBtn,
            { backgroundColor: theme.surfaceContainer, borderColor: theme.outlineVariant },
          ]}>
          <ArrowLeft color={theme.onSurface} size={20} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.onSurface }]}>Settings</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {errorMsg && (
          <Text style={[styles.errorText, { color: Pillars.strength.color }]}>{errorMsg}</Text>
        )}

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
                onPress={() => void applyPatch({ weeklyGoal: settings.weeklyGoal - 1 })}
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
                onPress={() => void applyPatch({ weeklyGoal: settings.weeklyGoal + 1 })}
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
                    ]}>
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
        </SurfaceCard>

        {/* Backup & Setup */}
        <SurfaceCard>
          <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>Data &amp; Setup</Text>

          <View style={styles.rowBetween}>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.label, { color: theme.onSurface }]}>JSON Backup &amp; Restore</Text>
              <Text style={[styles.subLabel, { color: theme.onSurfaceVariant }]}>
                Local export/import arrives in Step 5.3
              </Text>
            </View>
            <View
              style={[
                styles.soonPill,
                { backgroundColor: theme.surfaceContainerHigh, borderColor: theme.outlineVariant },
              ]}>
              <Text style={[styles.soonText, { color: theme.onSurfaceVariant }]}>Soon</Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.outlineVariant }]} />

          <Pressable
            disabled={saving}
            onPress={() => void handleRerunOnboarding()}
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

        <Text style={[styles.footerNote, { color: theme.onSurfaceVariant }]}>
          PulseBalance v1.0 • 100% Ad-Free &amp; Offline-First
        </Text>
      </ScrollView>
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
  restWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  restChip: {
    minWidth: 56,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restText: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelLg,
  },
  soonPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  soonText: {
    fontFamily: Fonts.mono,
    fontSize: FontSizes.labelSm,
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
  footerNote: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodySm,
    textAlign: 'center',
    marginTop: 4,
  },
});
