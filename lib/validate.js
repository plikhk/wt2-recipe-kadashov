const { ACTIVITY_FACTORS } = require('./calculator');

const ALLOWED_SEX = ['male', 'female'];
const ALLOWED_ACTIVITY = Object.keys(ACTIVITY_FACTORS);

function parseStrictNumber(raw) {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : NaN;
  }
  if (typeof raw !== 'string') {
    return NaN;
  }
  const trimmed = raw.trim();
  if (trimmed === '') {
    return NaN;
  }
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : NaN;
}

function validateInput(rawInput = {}) {
  const preserved = {
    sex: typeof rawInput.sex === 'string' ? rawInput.sex.trim() : '',
    age: rawInput.age !== undefined && rawInput.age !== null ? String(rawInput.age).trim() : '',
    weight: rawInput.weight !== undefined && rawInput.weight !== null ? String(rawInput.weight).trim() : '',
    height: rawInput.height !== undefined && rawInput.height !== null ? String(rawInput.height).trim() : '',
    activity: typeof rawInput.activity === 'string' ? rawInput.activity.trim() : ''
  };

  const errors = {};

  if (!ALLOWED_SEX.includes(preserved.sex)) {
    errors.sex = 'Sex must be either male or female';
  }

  const ageNum = parseStrictNumber(preserved.age);
  if (Number.isNaN(ageNum) || !Number.isInteger(ageNum) || ageNum < 10 || ageNum > 120) {
    errors.age = 'Age must be an integer between 10 and 120';
  }

  const weightNum = parseStrictNumber(preserved.weight);
  if (Number.isNaN(weightNum) || weightNum < 25 || weightNum > 350) {
    errors.weight = 'Weight must be between 25 and 350 kg';
  }

  const heightNum = parseStrictNumber(preserved.height);
  if (Number.isNaN(heightNum) || heightNum < 100 || heightNum > 250) {
    errors.height = 'Height must be between 100 and 250 cm';
  }

  if (!ALLOWED_ACTIVITY.includes(preserved.activity)) {
    errors.activity = 'Activity level must be one of: sedentary, light, moderate, active, very_active';
  }

  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      values: preserved,
      errors
    };
  }

  return {
    ok: true,
    values: {
      sex: preserved.sex,
      age: ageNum,
      weight: weightNum,
      height: heightNum,
      activity: preserved.activity
    },
    errors: {}
  };
}

module.exports = {
  ALLOWED_SEX,
  ALLOWED_ACTIVITY,
  validateInput
};