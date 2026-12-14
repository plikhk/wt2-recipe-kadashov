const ACTIVITY_FACTORS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9
};

function roundTo(value, decimals) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Pure function: calculates Mifflin-St Jeor BMR, daily calorie need,
 * and goal targets without any I/O or side effects.
 */
function calculateCalories({ sex, age, weight, height, activity }) {
  const factor = ACTIVITY_FACTORS[activity];
  if (!factor) {
    throw new Error(`Unsupported activity level: ${activity}`);
  }

  const sexOffset = sex === 'male' ? 5 : -161;
  const rawBmr = 10 * weight + 6.25 * height - 5 * age + sexOffset;
  const rawDailyNeed = rawBmr * factor;

  const lose = rawDailyNeed * 0.85;
  const keep = rawDailyNeed;
  const gain = rawDailyNeed * 1.1;

  let profileCategory = 'balanced';
  if (rawDailyNeed < 1800) {
    profileCategory = 'low_need';
  } else if (rawDailyNeed > 2800) {
    profileCategory = 'high_need';
  }

  return {
    bmr: roundTo(rawBmr, 1),
    dailyNeed: Math.round(rawDailyNeed),
    activityFactor: factor,
    category: profileCategory,
    targets: {
      lose: Math.round(lose),
      keep: Math.round(keep),
      gain: Math.round(gain)
    }
  };
}

module.exports = {
  ACTIVITY_FACTORS,
  calculateCalories
};