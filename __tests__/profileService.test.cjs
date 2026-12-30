const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');

const dist = process.env.TEST_DIST_DIR;

const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === '@/services/unitConverter') {
    return origLoad.call(
      this,
      path.join(dist, 'src', 'services', 'unitConverter.js'),
      parent,
      isMain
    );
  }
  return origLoad.apply(this, arguments);
};

const {
  calculateAge,
  cmToFtIn,
  formatDobPartsToIso,
  formatHeight,
  formatWeightGoalDelta,
  ftInToCm,
  getFirstName,
  hasBodyGoalData,
  sanitizeDisplayName,
  validateDobIso,
  validateHeightCm,
  validateWeightKg,
} = require(path.join(dist, 'src', 'services', 'profileService.js'));

Module._load = origLoad;

describe('profileService', () => {
  it('sanitizes display names and extracts first word safely', () => {
    assert.equal(sanitizeDisplayName('  Ajayveer   Singh  '), 'Ajayveer Singh');
    assert.equal(getFirstName('  Ajayveer   Singh  '), 'Ajayveer');
    assert.equal(getFirstName('   '), '');
    assert.equal(sanitizeDisplayName('A'.repeat(60)).length, 40);
  });

  it('converts cm <-> ft/in accurately including 12-inch rollover', () => {
    assert.deepEqual(cmToFtIn(175), { feet: 5, inches: 9 });
    assert.deepEqual(cmToFtIn(182.88), { feet: 6, inches: 0 });
    assert.equal(ftInToCm(5, 9), 175.3);
    assert.equal(formatHeight(175, 'cm'), '175 cm');
    assert.equal(formatHeight(175, 'ft_in'), `5'9"`);
  });

  it('validates DOB calendar dates, leap years, partial entries, and age bounds', () => {
    const fixedNow = new Date(2026, 11, 30).getTime(); // Dec 30, 2026

    assert.deepEqual(formatDobPartsToIso('', '', '', fixedNow), { iso: null });
    assert.equal(Boolean(formatDobPartsToIso('15', '', '2002', fixedNow).error), true);
    assert.equal(validateDobIso('2000-02-29', fixedNow).valid, true);
    assert.equal(validateDobIso('2001-02-29', fixedNow).valid, false);
    assert.equal(validateDobIso('2001-02-31', fixedNow).valid, false);
    assert.equal(calculateAge('2002-12-31', fixedNow), 23);
    assert.equal(calculateAge('2002-12-30', fixedNow), 24);
    assert.equal(validateDobIso('2018-01-01', fixedNow).valid, false); // age 8 < 13
    assert.equal(validateDobIso('1910-01-01', fixedNow).valid, false); // age 116 > 100
  });

  it('validates height/weight bounds and formats calm weight goal delta', () => {
    assert.equal(validateHeightCm(null).valid, true);
    assert.equal(validateHeightCm(90).valid, false);
    assert.equal(validateHeightCm(175).valid, true);
    assert.equal(validateWeightKg(20, 'kg').valid, false);
    assert.equal(validateWeightKg(72, 'kg').valid, true);

    assert.equal(formatWeightGoalDelta(74, 70, 'kg'), '4 kg to go');
    assert.equal(formatWeightGoalDelta(65, 68.5, 'kg'), 'Gain 3.5 kg');
    assert.equal(formatWeightGoalDelta(70, 70.05, 'kg'), 'At target weight');
  });

  it('detects whether Body & Goal card should be shown', () => {
    assert.equal(
      hasBodyGoalData({
        heightCm: null,
        currentWeightKg: null,
        targetWeightKg: null,
        dietType: null,
      }),
      false
    );
    assert.equal(
      hasBodyGoalData({
        heightCm: null,
        currentWeightKg: null,
        targetWeightKg: null,
        dietType: 'prefer_not_to_say',
      }),
      false
    );
    assert.equal(
      hasBodyGoalData({
        heightCm: null,
        currentWeightKg: null,
        targetWeightKg: null,
        dietType: 'veg',
      }),
      true
    );
  });
});
