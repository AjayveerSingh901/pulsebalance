const { after, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');

const dist = process.env.TEST_DIST_DIR;

const state = {
  scheduled: [],
  canceled: [],
  channels: [],
  deferred: [],
  players: [],
  haptics: [],
  keepAwake: [],
  exactGranted: true,
  audioModeCalls: 0,
  notifId: 1,
};

const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'react-native') {
    return {
      Platform: { OS: 'android' },
      AppState: { currentState: 'background' },
    };
  }
  if (request === 'expo-notifications/build/NotificationChannelManager.types') {
    return {
      AndroidImportance: { HIGH: 4 },
      AndroidNotificationVisibility: { PUBLIC: 1 },
    };
  }
  if (request === 'expo-notifications') {
    return {
      SchedulableTriggerInputTypes: { DATE: 'date' },
      AndroidImportance: { HIGH: 4 },
      AndroidNotificationPriority: { MAX: 'max' },
      AndroidNotificationVisibility: { PUBLIC: 1 },
      async setNotificationChannelAsync(id, config) {
        state.channels.push({ id, config });
      },
      setNotificationHandler() {},
      async getPermissionsAsync() {
        return { granted: true, canAskAgain: true };
      },
      async requestPermissionsAsync() {
        return { granted: true };
      },
      async getExactAlarmPermissionsAsync() {
        return { granted: state.exactGranted };
      },
      async requestExactAlarmPermissionsAsync() {
        return { granted: state.exactGranted };
      },
      async scheduleNotificationAsync(req) {
        const id = req.identifier ?? `notif-${state.notifId++}`;
        if (state.deferred.length > 0) {
          await state.deferred.shift().promise;
        }
        state.scheduled.push({ id, req });
        return id;
      },
      async cancelScheduledNotificationAsync(id) {
        state.canceled.push(id);
      },
    };
  }
  if (request === 'expo-audio') {
    return {
      async setAudioModeAsync() {
        state.audioModeCalls += 1;
      },
      createAudioPlayer(source) {
        const p = {
          source,
          plays: 0,
          async seekTo() {},
          play() {
            this.plays += 1;
          },
        };
        state.players.push(p);
        return p;
      },
    };
  }
  if (request === 'expo-haptics') {
    return {
      ImpactFeedbackStyle: { Medium: 'medium' },
      NotificationFeedbackType: { Success: 'success', Warning: 'warning' },
      async impactAsync(s) {
        state.haptics.push(`impact:${s}`);
      },
      async notificationAsync(t) {
        state.haptics.push(`notif:${t}`);
      },
    };
  }
  if (request === 'expo-keep-awake') {
    return {
      async activateKeepAwakeAsync(tag) {
        state.keepAwake.push(`on:${tag}`);
      },
      async deactivateKeepAwake(tag) {
        state.keepAwake.push(`off:${tag}`);
      },
    };
  }
  if (request.endsWith('cue_chime.wav')) return 'CHIME';
  if (request.endsWith('tick_beep.wav')) return 'BEEP';
  return origLoad.apply(this, arguments);
};

const timer = require(path.join(dist, 'src', 'services', 'timerService.js'));

describe('timerService', () => {
  after(() => {
    Module._load = origLoad;
  });
  it('computes drift-free epoch math and sanitizes invalid values', () => {
    assert.equal(timer.getRemainingMs(10_000, 6_500), 3_500);
    assert.equal(timer.getRemainingSec(10_000, 6_500), 4);
    assert.equal(timer.getRemainingSec(null, 6_500), 0);
    assert.equal(timer.getElapsedMs(10_000, 5_000, 12_400), 7_400);
    assert.equal(timer.getElapsedSec(10_000, 5_000, 12_400), 7);
    assert.equal(timer.getTimerProgress(30_000, 60), 0.5);
    assert.equal(timer.getTimerProgress(0, 60), 1);
    assert.equal(timer.getTimerProgress(10_000, 0), 0);
  });

  it('isolates rest/guided slots, honors sound flag, and cancels orphaned race IDs', async () => {
    const now = Date.now();
    await timer.scheduleTimerAlert('rest', now + 20_000, 'Rest', 'Go', { sound: false });
    await timer.scheduleTimerAlert('guided', now + 30_000, 'Guided', 'Next');
    assert.equal(state.scheduled[0].req.content.sound, false);
    assert.equal(state.scheduled[0].req.trigger.channelId, 'timer-alerts-silent');
    assert.equal(state.scheduled[1].req.content.sound, 'cue_chime.wav');
    assert.equal(state.scheduled[1].req.trigger.channelId, 'timer-alerts-sound');
    assert.equal(state.scheduled[1].req.trigger.delivery, 'alarmClock');
    assert.equal(state.scheduled[1].req.content.priority, 'max');
    assert.equal(state.channels.length, 4);
    assert.equal(state.channels[0].config.importance, 4);
    assert.equal(state.channels[0].config.sound, 'cue_chime.wav');
    assert.equal(state.channels[0].config.enableVibrate, true);
    assert.equal(state.channels[1].config.sound, null);
    assert.equal(state.channels[1].config.enableVibrate, true);
    assert.equal(state.channels[2].config.sound, 'cue_chime.wav');
    assert.equal(state.channels[2].config.enableVibrate, false);
    assert.equal(state.channels[3].config.sound, null);
    assert.equal(state.channels[3].config.enableVibrate, false);
    assert.equal(state.scheduled[0].req.identifier, 'pb-timer-rest');
    assert.equal(state.scheduled[1].req.identifier, 'pb-timer-guided');

    await timer.scheduleTimerAlert('rest', now + 20_000, 'NoVib', 'Sound only', {
      sound: true,
      haptics: false,
    });
    const noVib = state.scheduled[state.scheduled.length - 1];
    assert.equal(noVib.req.trigger.channelId, 'timer-alerts-sound-novib');
    assert.deepEqual(noVib.req.content.vibrate, []);

    await timer.cancelAllTimerAlerts();
    assert.ok(state.canceled.includes('pb-timer-rest'));
    assert.ok(state.canceled.includes('pb-timer-guided'));

    let resolveDeferred;
    state.deferred.push({
      promise: new Promise((res) => {
        resolveDeferred = res;
      }),
    });
    const prevCancelCount = state.canceled.length;
    const pending = timer.scheduleTimerAlert('rest', now + 20_000, 'Old', 'Stale');
    await new Promise((r) => setTimeout(r, 10));
    const cancelPending = timer.cancelTimerAlert('rest');
    resolveDeferred();
    await Promise.all([pending, cancelPending]);
    assert.ok(state.canceled.length > prevCancelCount);
    assert.equal(state.canceled[state.canceled.length - 1], 'pb-timer-rest');

    // When exact alarm permission is denied, falls back to standard DATE alert (no alarmClock)
    state.exactGranted = false;
    await timer.scheduleTimerAlert('rest', now + 20_000, 'Fallback', 'No exact');
    const fallbackAlert = state.scheduled[state.scheduled.length - 1];
    assert.equal(fallbackAlert.req.trigger.delivery, undefined);
    assert.equal(fallbackAlert.req.trigger.channelId, 'timer-alerts-sound');
    state.exactGranted = true;
  });

  it('lazy-caches audio players and skips disabled audio/haptics', async () => {
    timer.playCueChime(false);
    timer.triggerHaptic('tap', false);
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(state.players.length, 0);
    assert.equal(state.haptics.length, 0);

    timer.playCueChime(true);
    await new Promise((r) => setTimeout(r, 15));
    timer.playCueChime(true);
    await new Promise((r) => setTimeout(r, 15));
    timer.playCountdownTick(true);
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(state.audioModeCalls, 1);
    assert.equal(state.players.length, 2);
    assert.equal(state.players[0].plays, 2);
    assert.equal(state.players[1].plays, 1);

    timer.triggerHaptic('complete', true);
    timer.setKeepAwake('tag-a', true);
    timer.setKeepAwake('tag-a', false);
    assert.deepEqual(state.haptics, ['notif:success']);
    assert.deepEqual(state.keepAwake, ['on:tag-a', 'off:tag-a']);
  });
});
