function validate(schema) {
  return (req, res, next) => {
    const errors = {};
    const values = { ...(req.body || {}) };

    for (const [field, rules] of Object.entries(schema)) {
      const raw = values[field];
      const isEmpty = raw === undefined || raw === null || String(raw).trim() === '';

      if (rules.required && isEmpty) {
        errors[field] = `${field} is required`;
        continue;
      }
      if (isEmpty) continue;

      if (rules.type === 'string') {
        const s = String(raw).trim();
        values[field] = s;
        if (rules.min !== undefined && s.length < rules.min) errors[field] = `Min length is ${rules.min}`;
        if (rules.max !== undefined && s.length > rules.max) errors[field] = `Max length is ${rules.max}`;
        if (rules.enum && !rules.enum.includes(s)) errors[field] = `Invalid ${field}`;
      }

      if (rules.type === 'number' || rules.type === 'integer') {
        const str = String(raw).trim();
        const num = Number(str);
        const isValidType =
          str !== '' && Number.isFinite(num) && (rules.type !== 'integer' || Number.isInteger(num));
        if (!isValidType) {
          errors[field] = `Must be a ${rules.type}`;
        } else {
          values[field] = num;
          if (rules.min !== undefined && num < rules.min) errors[field] = `Min value is ${rules.min}`;
          if (rules.max !== undefined && num > rules.max) errors[field] = `Max value is ${rules.max}`;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      const err = new Error('Validation failed');
      err.status = 400;
      err.details = errors;
      return next(err);
    }

    req.body = values;
    next();
  };
}

module.exports = { validate };