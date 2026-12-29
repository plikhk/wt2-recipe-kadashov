function createLoadItem(repository) {
  return async (req, res, next) => {
    const item = await repository.findById(req.params.id);
    if (!item) {
      const err = new Error('Recipe not found');
      err.status = 404;
      return next(err);
    }
    req.item = item;
    res.locals.item = item;
    next();
  };
}

module.exports = { createLoadItem };