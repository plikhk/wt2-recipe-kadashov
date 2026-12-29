const service = require('../services/recipes.service');

async function indexPage(req, res) {
  const recipes = await service.listRecipes(req.query);
  res.render('recipes/list', {
    recipes,
    filters: {
      q: req.query.q || '',
      mealType: req.query.mealType || '',
      sort: req.query.sort || 'createdAt',
      order: req.query.order || 'desc',
    },
    msg: req.query.msg || null,
  });
}

function newForm(req, res) {
  res.render('recipes/form', { recipe: {}, errors: null, isEdit: false });
}

async function create(req, res) {
  const created = await service.createRecipe(req.body);
  res.redirect(303, `/recipes/${created.id}?msg=created`);
}

function showPage(req, res) {
  res.render('recipes/show', { recipe: req.item, msg: req.query.msg || null });
}

function editForm(req, res) {
  res.render('recipes/form', { recipe: req.item, errors: null, isEdit: true });
}

async function update(req, res) {
  const updated = await service.updateRecipe(req.params.id, req.body);
  res.redirect(303, `/recipes/${updated.id}?msg=updated`);
}

async function remove(req, res) {
  await service.deleteRecipe(req.params.id);
  res.redirect(303, '/recipes?msg=deleted');
}

async function apiList(req, res) {
  const recipes = await service.listRecipes(req.query);
  res.json(recipes);
}

function apiShow(req, res) {
  res.json(req.item);
}

module.exports = {
  indexPage,
  newForm,
  create,
  showPage,
  editForm,
  update,
  remove,
  apiList,
  apiShow,
};