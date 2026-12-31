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
export const TIMER_CHANNEL_SOUND_NOVIB_ID = 'timer-alerts-sound-novib';
export const TIMER_CHANNEL_SILENT_NOVIB_ID = 'timer-alerts-silent-novib';
const TIMER_VIBRATION_PATTERN = [0, 250, 150, 250];
const FIXED_ALERT_IDS: Record<TimerAlertSlot, string> = {
  rest: 'pb-timer-rest',
  guided: 'pb-timer-guided',
};

const CUE_CHIME_SOURCE = require('../../assets/sounds/cue_chime.wav');
const TICK_BEEP_SOURCE = require('../../assets/sounds/tick_beep.wav');

const scheduledIds: Partial<Record<TimerAlertSlot, string>> = {};
const slotGenerations: Record<TimerAlertSlot, number> = {
  rest: 0,
  guided: 0,
};
let notificationHandlerConfigured = false;
let notificationChannelsPromise: Promise<void> | null = null;
let audioModePromise: Promise<void> | null = null;
let audioPlayChain: Promise<void> = Promise.resolve();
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
  if (Platform.OS !== 'android') {
    return;
  }
  if (!notificationChannelsPromise) {
    notificationChannelsPromise = (async () => {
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
      await Notifications.setNotificationChannelAsync(TIMER_CHANNEL_SOUND_NOVIB_ID, {
        name: 'Workout Timers (Sound Only)',
        importance: AndroidImportance.HIGH,
        sound: 'cue_chime.wav',
        enableVibrate: false,
        enableLights: true,
        lightColor: '#C8F550',
        lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
      });
      await Notifications.setNotificationChannelAsync(TIMER_CHANNEL_SILENT_NOVIB_ID, {
        name: 'Workout Timers (Silent)',
        importance: AndroidImportance.HIGH,
        sound: null,
        enableVibrate: false,
        enableLights: true,
        lightColor: '#C8F550',
        lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
      });
    })().catch(() => {
      notificationChannelsPromise = null;
    });
  }
  await notificationChannelsPromise;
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
  const existingId = scheduledIds[slot] ?? FIXED_ALERT_IDS[slot];
  delete scheduledIds[slot];
  try {
    await Notifications.cancelScheduledNotificationAsync(existingId);
  } catch {
    // Ignore already-delivered or canceled notification errors
  }
  if (existingId !== FIXED_ALERT_IDS[slot]) {
    try {
      await Notifications.cancelScheduledNotificationAsync(FIXED_ALERT_IDS[slot]);
    } catch {
      // Ignore missing fixed ID
    }
  }
}

const slotChains: Record<TimerAlertSlot, Promise<void>> = {
  rest: Promise.resolve(),
  guided: Promise.resolve(),
};

function runInSlotChain(slot: TimerAlertSlot, task: () => Promise<void>): Promise<void> {
  const next = slotChains[slot].then(task, task);
  slotChains[slot] = next;
  return next;
}

export async function cancelTimerAlert(slot: TimerAlertSlot): Promise<void> {
  slotGenerations[slot] += 1;
  await runInSlotChain(slot, async () => {
    await cancelStoredAlert(slot);
  });
}

export async function cancelAllTimerAlerts(): Promise<void> {
  await Promise.all([cancelTimerAlert('rest'), cancelTimerAlert('guided')]);
}

export async function scheduleTimerAlert(
  slot: TimerAlertSlot,
  targetEndMs: number | null,
  title: string,
  body: string,
  options?: { sound?: boolean; haptics?: boolean }
): Promise<void> {
  const gen = ++slotGenerations[slot];
  await runInSlotChain(slot, async () => {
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
    const wantHaptics = options?.haptics ?? true;
    const isAndroid = Platform.OS === 'android';
    const channelId = wantSound
      ? wantHaptics
        ? TIMER_CHANNEL_SOUND_ID
        : TIMER_CHANNEL_SOUND_NOVIB_ID
      : wantHaptics
        ? TIMER_CHANNEL_SILENT_ID
        : TIMER_CHANNEL_SILENT_NOVIB_ID;
    const canUseExact = isAndroid ? await isExactAlarmPermissionGranted() : false;
    if (gen !== slotGenerations[slot]) {
      return;
    }
    const content: Notifications.NotificationContentInput = {
      title,
      body,
      sound: wantSound ? 'cue_chime.wav' : false,
      ...(isAndroid
        ? {
            ...(wantHaptics ? { vibrate: TIMER_VIBRATION_PATTERN } : { vibrate: [] }),
            priority: Notifications.AndroidNotificationPriority.MAX,
            color: '#C8F550',
          }
        : {}),
    };
    const baseTrigger: Notifications.DateTriggerInput = {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: new Date(targetEndMs),
      ...(isAndroid ? { channelId } : {}),
    };

    try {
      const identifier = FIXED_ALERT_IDS[slot];
      let id: string;
      if (canUseExact) {
        try {
          id = await Notifications.scheduleNotificationAsync({
            identifier,
            content,
            trigger: { ...baseTrigger, delivery: 'alarmClock' },
          });
        } catch {
          if (gen !== slotGenerations[slot]) {
            return;
          }
          // Fallback to standard OS-scheduled alert if exact alarm is revoked/unavailable
          id = await Notifications.scheduleNotificationAsync({
            identifier,
            content,
            trigger: baseTrigger,
          });
        }
      } else {
        id = await Notifications.scheduleNotificationAsync({
          identifier,
          content,
          trigger: baseTrigger,
        });
      }
      if (gen !== slotGenerations[slot]) {
        await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
        if (id !== identifier) {
          await Notifications.cancelScheduledNotificationAsync(identifier).catch(() => {});
        }
        return;
      }
      scheduledIds[slot] = id;
    } catch {
      // Graceful no-op if scheduling is unavailable on current host
    }
  });
}

/* -------------------------------------------------------------------------- */
/* Audio Chimes (expo-audio)                                                  */
/* -------------------------------------------------------------------------- */

async function ensureAudioMode(): Promise<void> {
  if (!audioModePromise) {
    audioModePromise = setAudioModeAsync({
      playsInSilentMode: false,
      interruptionMode: 'duckOthers',
      shouldPlayInBackground: false,
    }).catch(() => {
      audioModePromise = null;
    });
  }
  await audioModePromise;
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
    // Drop possibly invalidated native player so next chime recreates it cleanly
    if (kind === 'chime') {
      try {
        chimePlayer?.remove?.();
      } catch {
        // Ignore invalidated native handle cleanup errors
      }
      chimePlayer = null;
    } else {
      try {
        beepPlayer?.remove?.();
      } catch {
        // Ignore invalidated native handle cleanup errors
      }
      beepPlayer = null;
    }
  }
}

export function playCueChime(enabled: boolean): void {
  if (!enabled) {
    return;
  }
  audioPlayChain = audioPlayChain.then(() => playCachedPlayer('chime')).catch(() => {});
}

export function playCountdownTick(enabled: boolean): void {
  if (!enabled) {
    return;
  }
  audioPlayChain = audioPlayChain.then(() => playCachedPlayer('beep')).catch(() => {});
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
