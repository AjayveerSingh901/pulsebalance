const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const dist = process.env.TEST_DIST_DIR;
const {
  calculateWeeklyBalance,
  calculateWeeklyStreak,
  getMondayStartDate,
  toLocalDateKey,
} = require(path.join(dist, 'src', 'services', 'streakService.js'));

function makeSession(year, month, day, pillar4 = 'strength', durationSec = 1200, isCompleted = true) {
  const startedAt = new Date(year, month - 1, day, 10, 0, 0).getTime();
  return {
    id: `${year}-${month}-${day}-${pillar4}-${Math.random()}`,
    programId: null,
    title: 'Test Session',
    category9: pillar4,
    pillar4,
    engineType: 'set_rep',
    startedAt,
    endedAt: startedAt + durationSec * 1000,
    durationSec,
    distanceMeters: null,
    effort: null,
    notes: '',
    isCompleted,
    updatedAt: startedAt,
  };
}

describe('streakService', () => {
  it('computes Monday start dates cleanly including Sundays', () => {
    // Sun Dec 20, 2026 -> Mon Dec 14, 2026
    const sundayMs = new Date(2026, 11, 20, 18, 0, 0).getTime();
    assert.equal(toLocalDateKey(getMondayStartDate(sundayMs).getTime()), '2026-12-14');
    // Mon Dec 21, 2026 -> Mon Dec 21, 2026
    const mondayMs = new Date(2026, 11, 21, 8, 0, 0).getTime();
    assert.equal(toLocalDateKey(getMondayStartDate(mondayMs).getTime()), '2026-12-21');
  });

  it('preserves zero-guilt streak mid-week and counts distinct active days', () => {
    const nowMs = new Date(2026, 11, 22, 12, 0, 0).getTime(); // Tue Dec 22
    const sessions = [
      // Previous week (Dec 14-20): 3 distinct days (hits goal 3)
      makeSession(2026, 12, 14, 'strength'),
      makeSession(2026, 12, 14, 'cardio'), // same day -> still 1 active day
      makeSession(2026, 12, 16, 'mobility'),
      makeSession(2026, 12, 19, 'sports'),
      // Week before (Dec 7-13): 3 distinct days (hits goal 3)
      makeSession(2026, 12, 7, 'strength'),
      makeSession(2026, 12, 9, 'cardio'),
      makeSession(2026, 12, 11, 'mobility'),
      // Current week (Dec 21-27): only 1 day so far -> MUST NOT break streak
      makeSession(2026, 12, 21, 'strength'),
      // Incomplete session -> ignored
      makeSession(2026, 12, 22, 'cardio', 600, false),
    ];

    const res = calculateWeeklyStreak(sessions, 3, nowMs);
    assert.equal(res.activeDaysThisWeek, 1);
    assert.equal(res.goalHitThisWeek, false);
    assert.equal(res.streakWeeks, 2);
    assert.deepEqual(res.weekDayCompleted, [true, false, false, false, false, false, false]);
  });

  it('increments streak immediately once current week goal is reached', () => {
    const nowMs = new Date(2026, 11, 23, 12, 0, 0).getTime();
    const sessions = [
      makeSession(2026, 12, 14, 'strength'),
      makeSession(2026, 12, 16, 'cardio'),
      makeSession(2026, 12, 21, 'strength'),
      makeSession(2026, 12, 22, 'mobility'),
    ];
    const res = calculateWeeklyStreak(sessions, 2, nowMs);
    assert.equal(res.goalHitThisWeek, true);
    assert.equal(res.streakWeeks, 2);
  });

  it('calculates weekly 4-pillar balance and breaks ties by lowest minutes then order', () => {
    const nowMs = new Date(2026, 11, 20, 12, 0, 0).getTime(); // Sun Dec 20
    const sessions = [
      makeSession(2026, 12, 18, 'strength', 1200),
      makeSession(2026, 12, 19, 'cardio', 1500),
      makeSession(2026, 12, 20, 'mobility', 120), // lowest minutes among 1-session pillars
      makeSession(2026, 12, 20, 'sports', 900),
    ];
    const bal = calculateWeeklyBalance(sessions, 4, nowMs);
    assert.equal(bal.totalSessionsThisWeek, 4);
    assert.equal(bal.pillars.mobility.totalMinutes, 2);
    assert.equal(bal.neededPillar, 'mobility');
  });

  it('handles non-finite nowMs and corrupted pillar/timestamp entries gracefully', () => {
    const bad = [
      { ...makeSession(2026, 12, 20, 'strength'), startedAt: Number.NaN },
      { ...makeSession(2026, 12, 20, 'strength'), pillar4: 'unknown' },
    ];
    const streak = calculateWeeklyStreak(bad, 4, Number.NaN);
    assert.equal(streak.activeDaysThisWeek, 0);
    const bal = calculateWeeklyBalance(bad, 4, Number.NaN);
    assert.equal(bal.totalSessionsThisWeek, 0);
  });

  it('keeps local Monday-Sunday boundaries intact across DST-transition weeks', () => {
    // Nov 1, 2026 is US fall-back Sunday; Oct 26, 2026 is that week's Monday
    const fallBackSunday = new Date(2026, 10, 1, 23, 30, 0).getTime();
    assert.equal(toLocalDateKey(getMondayStartDate(fallBackSunday).getTime()), '2026-10-26');

    // Mar 8, 2026 is US spring-forward Sunday; Mar 2, 2026 is that week's Monday
    const springForwardSunday = new Date(2026, 2, 8, 23, 30, 0).getTime();
    assert.equal(toLocalDateKey(getMondayStartDate(springForwardSunday).getTime()), '2026-03-02');
  });
});
