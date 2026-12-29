function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (status >= 500) {
    console.error(err.stack || err);
  }

  if (req.originalUrl.startsWith('/api/')) {
    return res.status(status).json({
      error: status === 404 ? 'NotFound' : status === 400 ? 'ValidationError' : status === 409 ? 'Conflict' : 'ServerError',
      message: status >= 500 ? 'Internal server error' : err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  if (status === 400 && err.details && req.method === 'POST' && req.baseUrl === '/recipes') {
    const isEdit = Boolean(req.params && req.params.id);
    return res.status(400).render('recipes/form', {
      errors: err.details,
      recipe: { ...(req.item || {}), ...(req.body || {}) },
      isEdit,
    });
  }

  return res.status(status).render('error', {
    status,
    message: status >= 500 ? 'Something went wrong' : err.message,
    details: err.details || null,
  });
}

module.exports = { errorHandler };