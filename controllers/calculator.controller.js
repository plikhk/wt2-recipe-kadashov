const { calculateCalories } = require('../lib/calculator');
const { validateInput } = require('../lib/validate');
const { appendHistoryEntry, readHistory } = require('../lib/storage');

function page(req, res) {
  res.render('calculator', {
    result: null,
    errors: null,
    values: req.query || {},
  });
}

async function pagePost(req, res, next) {
  const validation = validateInput(req.body || {});
  if (!validation.ok) {
    return res.status(400).render('calculator', {
      result: null,
      errors: validation.errors,
      values: validation.values,
    });
  }

  let result;
  try {
    result = calculateCalories(validation.values);
  } catch (err) {
    return res.status(400).render('calculator', {
      result: null,
      errors: { form: err.message },
      values: validation.values,
    });
  }

  try {
    await appendHistoryEntry({ input: validation.values, result });
    await readHistory();
  } catch (err) {
    return next(err);
  }

  return res.render('calculator', {
    result,
    errors: null,
    values: validation.values,
  });
}

async function api(req, res, next) {
  const validation = validateInput(req.query || {});
  if (!validation.ok) {
    return res.status(400).json({
      error: 'ValidationError',
      details: validation.errors,
    });
  }

  const result = calculateCalories(validation.values);
  try {
    const entry = await appendHistoryEntry({ input: validation.values, result });
    return res.json({
      input: entry.input,
      result: entry.result,
      calculatedAt: entry.createdAt,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { page, pagePost, api };