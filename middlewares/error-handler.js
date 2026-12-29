const PG_ERROR_MAP = {
  '23505': { status: 409, message: 'A record with this value already exists' },
  '23503': { status: 400, message: 'Referenced record does not exist' },
  '23514': { status: 400, message: 'Value violates a database check constraint' },
  '22P02': { status: 400, message: 'Invalid identifier or input syntax' },
};

function mapPgError(err) {
  const code = err?.code || err?.cause?.code;
  const mapped = code ? PG_ERROR_MAP[code] : null;
  if (!mapped) return err;

  return {
    ...err,
    status: err.status || mapped.status,
    message: err.message && !err.code ? err.message : mapped.message,
  };
}

function errorHandler(err, req, res, next) {
  const normalizedErr = mapPgError(err);
  const status = normalizedErr.status || 500;

  if (status >= 500) {
    console.error(normalizedErr.stack || normalizedErr);
  }

  if (req.originalUrl.startsWith('/api/')) {
    return res.status(status).json({
      error:
        status === 404
          ? 'NotFound'
          : status === 400
            ? 'ValidationError'
            : status === 409
              ? 'Conflict'
              : 'ServerError',
      message: status >= 500 ? 'Internal server error' : normalizedErr.message,
      ...(normalizedErr.details ? { details: normalizedErr.details } : {}),
    });
  }

  if (
    status === 400 &&
    normalizedErr.details &&
    req.method === 'POST' &&
    req.baseUrl === '/recipes'
  ) {
    const isEdit = Boolean(req.params && req.params.id);
    return res.status(400).render('recipes/form', {
      errors: normalizedErr.details,
      recipe: { ...(req.item || {}), ...(req.body || {}) },
      isEdit,
    });
  }

  return res.status(status).render('error', {
    status,
    message: status >= 500 ? 'Something went wrong' : normalizedErr.message,
    details: normalizedErr.details || null,
  });
}

module.exports = { errorHandler };