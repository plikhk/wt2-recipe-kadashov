const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { calculateCalories } = require('../lib/calculator');

describe('calculateCalories (Variant 2)', () => {
  it('calculates typical male moderate-activity profile accurately', () => {
    // BMR = 10*75 + 6.25*180 - 5*22 + 5 = 750 + 1125 - 110 + 5 = 1770
    // Daily need = 1770 * 1.55 = 2743.5 -> 2744
    // Lose = 2743.5 * 0.85 = 2331.975 -> 2332; Gain = 2743.5 * 1.1 = 3017.85 -> 3018
    const out = calculateCalories({
      sex: 'male',
      age: 22,
      weight: 75,
      height: 180,
      activity: 'moderate'
    });

    assert.equal(out.bmr, 1770);
    assert.equal(out.dailyNeed, 2744);
    assert.equal(out.category, 'balanced');
    assert.deepEqual(out.targets, {
      lose: 2332,
      keep: 2744,
      gain: 3018
    });
  });

  it('calculates typical female light-activity profile accurately', () => {
    // BMR = 10*60 + 6.25*165 - 5*25 - 161 = 600 + 1031.25 - 125 - 161 = 1345.25 -> 1345.3
    // Daily need = 1345.25 * 1.375 = 1849.71875 -> 1850
    const out = calculateCalories({
      sex: 'female',
      age: 25,
      weight: 60,
      height: 165,
      activity: 'light'
    });

    assert.equal(out.bmr, 1345.3);
    assert.equal(out.dailyNeed, 1850);
    assert.equal(out.category, 'balanced');
    assert.deepEqual(out.targets, {
      lose: 1572,
      keep: 1850,
      gain: 2035
    });
  });

  it('handles low calorie need boundary (< 1800 kcal/day)', () => {
    // BMR = 10*45 + 6.25*155 - 5*30 - 161 = 450 + 968.75 - 150 - 161 = 1107.75
    // Daily need = 1107.75 * 1.2 = 1329.3 -> 1329 (< 1800 -> low_need)
    const out = calculateCalories({
      sex: 'female',
      age: 30,
      weight: 45,
      height: 155,
      activity: 'sedentary'
    });

    assert.equal(out.dailyNeed, 1329);
    assert.equal(out.category, 'low_need');
  });

  it('handles high calorie need boundary (> 2800 kcal/day)', () => {
    // BMR = 10*90 + 6.25*185 - 5*20 + 5 = 900 + 1156.25 - 100 + 5 = 1961.25
    // Daily need = 1961.25 * 1.9 = 3726.375 -> 3726 (> 2800 -> high_need)
    const out = calculateCalories({
      sex: 'male',
      age: 20,
      weight: 90,
      height: 185,
      activity: 'very_active'
    });

    assert.equal(out.dailyNeed, 3726);
    assert.equal(out.category, 'high_need');
  });

  it('uses active factor 1.725 without rounding intermediate values', () => {
    // BMR = 10*70 + 6.25*175 - 5*20 + 5 = 700 + 1093.75 - 100 + 5 = 1698.75
    // Daily need = 1698.75 * 1.725 = 2930.34375 -> 2930
    const out = calculateCalories({
      sex: 'male',
      age: 20,
      weight: 70,
      height: 175,
      activity: 'active'
    });

    assert.equal(out.activityFactor, 1.725);
    assert.equal(out.dailyNeed, 2930);
    assert.equal(out.category, 'high_need');
  });

  it('throws on unknown activity level', () => {
    assert.throws(() => {
      calculateCalories({
        sex: 'male',
        age: 20,
        weight: 70,
        height: 175,
        activity: 'invalid_level'
      });
    }, /Unsupported activity level/);
  });
});