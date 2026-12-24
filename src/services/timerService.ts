import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Notifications from 'expo-notifications';
import {
  AndroidImportance,
  AndroidNotificationVisibility,
} from 'expo-notifications/build/NotificationChannelManager.types';
import { AppState, Platform } from 'react-native';

export type TimerAlertSlot = 'rest' | 'guided';
export type HapticKind = 'tap' | 'complete' | 'warning';

export const TIMER_CHANNEL_SOUND_ID = 'timer-alerts-sound';
export const TIMER_CHANNEL_SILENT_ID = 'timer-alerts-silent';
const TIMER_VIBRATION_PATTERN = [0, 250, 150, 250];

const CUE_CHIME_SOURCE = require('../../assets/sounds/cue_chime.wav');
const TICK_BEEP_SOURCE = require('../../assets/sounds/tick_beep.wav');

const scheduledIds: Partial<Record<TimerAlertSlot, string>> = {};
const slotGenerations: Record<TimerAlertSlot, number> = {
  rest: 0,
  guided: 0,
};
let notificationHandlerConfigured = false;
let notificationChannelsConfigured = false;
let audioModeConfigured = false;
let chimePlayer: AudioPlayer | null = null;
let beepPlayer: AudioPlayer | null = null;

function resolveNow(nowMs?: number): number {
  return typeof nowMs === 'number' && Number.isFinite(nowMs) ? nowMs : Date.now();
}

/* -------------------------------------------------------------------------- */
/* Pure Epoch Timestamp Math (Zero Background Drift)                          */
/* -------------------------------------------------------------------------- */

export function getRemainingMs(targetEndMs: number | null, nowMs?: number): number {
  if (typeof targetEndMs !== 'number' || !Number.isFinite(targetEndMs)) {
    return 0;
  }
  return Math.max(0, targetEndMs - resolveNow(nowMs));
}

export function getRemainingSec(targetEndMs: number | null, nowMs?: number): number {
  return Math.ceil(getRemainingMs(targetEndMs, nowMs) / 1000);
}

export function getElapsedMs(
  startedAtMs: number | null,
  accumulatedMs = 0,
  nowMs?: number
): number {
  const safeAcc =
    typeof accumulatedMs === 'number' && Number.isFinite(accumulatedMs) && accumulatedMs > 0
      ? accumulatedMs
      : 0;
  if (typeof startedAtMs !== 'number' || !Number.isFinite(startedAtMs)) {
    return safeAcc;
  }
  return safeAcc + Math.max(0, resolveNow(nowMs) - startedAtMs);
}

export function getElapsedSec(
  startedAtMs: number | null,
  accumulatedMs = 0,
  nowMs?: number
): number {
  return Math.floor(getElapsedMs(startedAtMs, accumulatedMs, nowMs) / 1000);
}

/**
 * Returns elapsed progress ratio clamped to 0..1 (for countdown rings and progress bars).
 */
export function getTimerProgress(remainingMs: number, totalDurationSec: number): number {
  if (
    !Number.isFinite(totalDurationSec) ||
    totalDurationSec <= 0 ||
    !Number.isFinite(remainingMs)
  ) {
    return 0;
  }
  const totalMs = totalDurationSec * 1000;
  const clampedRemaining = Math.min(totalMs, Math.max(0, remainingMs));
  return Number(((totalMs - clampedRemaining) / totalMs).toFixed(4));
}

/* -------------------------------------------------------------------------- */
/* Local Background Notification Backup (expo-notifications)                  */
/* -------------------------------------------------------------------------- */

export async function ensureNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android' || notificationChannelsConfigured) {
    return;
  }
  notificationChannelsConfigured = true;
  try {
    await Notifications.setNotificationChannelAsync(TIMER_CHANNEL_SOUND_ID, {
      name: 'Workout Timers (Sound)',
      importance: AndroidImportance.HIGH,
      sound: 'cue_chime.wav',
      vibrationPattern: TIMER_VIBRATION_PATTERN,
      enableVibrate: true,
      enableLights: true,
      lightColor: '#C8F550',
      lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    });
    await Notifications.setNotificationChannelAsync(TIMER_CHANNEL_SILENT_ID, {
      name: 'Workout Timers (Vibrate Only)',
      importance: AndroidImportance.HIGH,
      sound: null,
      vibrationPattern: TIMER_VIBRATION_PATTERN,
      enableVibrate: true,
      enableLights: true,
      lightColor: '#C8F550',
      lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    });
  } catch {
    notificationChannelsConfigured = false;
  }
}

export function configureTimerNotifications(): void {
  if (notificationHandlerConfigured) {
    return;
  }
  notificationHandlerConfigured = true;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => {
        const inForeground = AppState.currentState === 'active';
        return {
          shouldShowBanner: !inForeground,
          shouldShowList: !inForeground,
          shouldPlaySound: !inForeground,
          shouldSetBadge: false,
        };
      },
    });
  } catch {
    notificationHandlerConfigured = false;
  }
}

export async function isExactAlarmPermissionGranted(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }
  try {
    const res = await Notifications.getExactAlarmPermissionsAsync();
    return Boolean(res?.granted);
  } catch {
    return false;
  }
}

export async function requestExactAlarmPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }
  try {
    const res = await Notifications.requestExactAlarmPermissionsAsync();
    return Boolean(res?.granted);
  } catch {
    return false;
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) {
      return true;
    }
    if (!existing.canAskAgain) {
      return false;
    }
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

async function cancelStoredAlert(slot: TimerAlertSlot): Promise<void> {
  const existingId = scheduledIds[slot];
  delete scheduledIds[slot];
  if (!existingId) {
    return;
  }
  try {
    await Notifications.cancelScheduledNotificationAsync(existingId);
  } catch {
    // Ignore already-delivered or canceled notification errors
  }
}

export async function cancelTimerAlert(slot: TimerAlertSlot): Promise<void> {
  slotGenerations[slot] += 1;
  await cancelStoredAlert(slot);
}

export async function cancelAllTimerAlerts(): Promise<void> {
  await Promise.all([cancelTimerAlert('rest'), cancelTimerAlert('guided')]);
}

export async function scheduleTimerAlert(
  slot: TimerAlertSlot,
  targetEndMs: number | null,
  title: string,
  body: string,
  options?: { sound?: boolean }
): Promise<void> {
  const gen = ++slotGenerations[slot];
  await cancelStoredAlert(slot);
  if (gen !== slotGenerations[slot]) {
    return;
  }
  if (typeof targetEndMs !== 'number' || !Number.isFinite(targetEndMs)) {
    return;
  }
  if (targetEndMs - Date.now() < 1500) {
    return;
  }
  configureTimerNotifications();
  await ensureNotificationChannels();
  const allowed = await ensureNotificationPermission();
  if (!allowed || gen !== slotGenerations[slot]) {
    return;
  }
  const wantSound = options?.sound ?? true;
  const channelId = wantSound ? TIMER_CHANNEL_SOUND_ID : TIMER_CHANNEL_SILENT_ID;
  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: wantSound ? 'cue_chime.wav' : false,
        vibrate: TIMER_VIBRATION_PATTERN,
        priority: Notifications.AndroidNotificationPriority.MAX,
        color: '#C8F550',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(targetEndMs),
        channelId,
        delivery: 'alarmClock',
      },
    });
    if (gen !== slotGenerations[slot]) {
      await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
      return;
    }
    scheduledIds[slot] = id;
  } catch {
    // Graceful no-op if scheduling is unavailable on current host
  }
}

/* -------------------------------------------------------------------------- */
/* Audio Chimes (expo-audio)                                                  */
/* -------------------------------------------------------------------------- */

async function ensureAudioMode(): Promise<void> {
  if (audioModeConfigured) {
    return;
  }
  audioModeConfigured = true;
  try {
    await setAudioModeAsync({
      playsInSilentMode: false,
      interruptionMode: 'duckOthers',
      shouldPlayInBackground: false,
    });
  } catch {
    audioModeConfigured = false;
  }
}

async function playCachedPlayer(kind: 'chime' | 'beep'): Promise<void> {
  await ensureAudioMode();
  try {
    if (kind === 'chime') {
      if (!chimePlayer) {
        chimePlayer = createAudioPlayer(CUE_CHIME_SOURCE);
      }
      await chimePlayer.seekTo(0);
      chimePlayer.play();
      return;
    }
    if (!beepPlayer) {
      beepPlayer = createAudioPlayer(TICK_BEEP_SOURCE);
    }
    await beepPlayer.seekTo(0);
    beepPlayer.play();
  } catch {
    // Graceful no-op if audio output is unavailable
  }
}

export function playCueChime(enabled: boolean): void {
  if (!enabled) {
    return;
  }
  void playCachedPlayer('chime');
}

export function playCountdownTick(enabled: boolean): void {
  if (!enabled) {
    return;
  }
  void playCachedPlayer('beep');
}

/* -------------------------------------------------------------------------- */
/* Haptics & Keep-Awake Helpers                                               */
/* -------------------------------------------------------------------------- */

export function triggerHaptic(kind: HapticKind, enabled: boolean): void {
  if (!enabled) {
    return;
  }
  if (kind === 'complete') {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    return;
  }
  if (kind === 'warning') {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    return;
  }
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

export function setKeepAwake(tag: string, enabled: boolean): void {
  if (enabled) {
    void activateKeepAwakeAsync(tag).catch(() => {});
    return;
  }
  void deactivateKeepAwake(tag).catch(() => {});
}
