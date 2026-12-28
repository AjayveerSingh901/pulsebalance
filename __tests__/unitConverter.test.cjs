const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const dist = process.env.TEST_DIST_DIR;
const u = require(path.join(dist, 'src', 'services', 'unitConverter.js'));

describe('unitConverter', () => {
  it('converts weights between canonical kg (0.25 step) and lbs (0.5 step)', () => {
    assert.equal(u.toDisplayWeight(100, 'kg'), 100);
    assert.equal(u.toDisplayWeight(100, 'lbs'), 220.5);
    assert.equal(u.toDisplayWeight(10.24, 'kg'), 10.25);
    assert.equal(u.toDisplayWeight(10.26, 'kg'), 10.25);
    assert.equal(u.toDisplayWeight(1.25, 'kg'), 1.25);
    assert.equal(u.toCanonicalKg(100, 'kg'), 100);
    const backToKg = u.toCanonicalKg(220.5, 'lbs');
    assert.ok(Math.abs(backToKg - 100) < 0.05);
    assert.equal(u.formatWeight(60, 'kg'), '60 kg');
  });

  it('converts distances between canonical meters, km, and miles', () => {
    assert.equal(u.toDisplayDistance(5000, 'km'), 5);
    assert.equal(u.toDisplayDistance(1609.344, 'miles'), 1);
    assert.equal(u.toCanonicalMeters(5, 'km'), 5000);
    assert.equal(u.toCanonicalMeters(1, 'miles'), 1609);
    assert.equal(u.formatDistance(0, 'km'), '0 km');
    assert.equal(u.formatDistance(5000, 'km'), '5 km');
    assert.equal(u.formatDistance(1609.344, 'miles'), '1 mi');
  });

  it('formats workout clocks and duration labels accurately', () => {
    assert.equal(u.formatClockSec(0), '00:00');
    assert.equal(u.formatClockSec(65), '01:05');
    assert.equal(u.formatClockSec(3661), '1:01:01');
    assert.equal(u.formatDurationLabel(0), '0m');
    assert.equal(u.formatDurationLabel(45), '45s');
    assert.equal(u.formatDurationLabel(900), '15m');
    assert.equal(u.formatDurationLabel(4200), '1h 10m');
    assert.equal(u.formatDurationLabel(3600), '1h');
  });

  it('preserves exact MM:SS in formatWorkDuration for mixed intervals', () => {
    assert.equal(u.formatWorkDuration(45), '45s');
    assert.equal(u.formatWorkDuration(60), '1m');
    assert.equal(u.formatWorkDuration(150), '02:30');
    assert.equal(u.formatWorkDuration(120), '2m');
  });

  it('sanitizes negative, NaN, and Infinity inputs', () => {
    assert.equal(u.roundToHalf(-5), 0);
    assert.equal(u.toDisplayWeight(Number.NaN, 'lbs'), 0);
    assert.equal(u.toCanonicalMeters(Number.POSITIVE_INFINITY, 'km'), 0);
    assert.equal(u.formatClockSec(-30), '00:00');
    assert.equal(u.formatDurationLabel(Number.NaN), '0m');
    assert.equal(u.formatWorkDuration(-10), '0s');
  });
});
