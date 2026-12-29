const express = require('express');
const controller = require('../controllers/recipes.controller');
const repo = require('../models/recipes.repository');
const { validate } = require('../middlewares/validate');
const { createLoadItem } = require('../middlewares/load-item');

const router = express.Router();
const loadRecipe = createLoadItem(repo);

const recipeSchema = {
  title: { type: 'string', required: true, min: 2, max: 200 },
  mealType: { type: 'string', required: true, enum: ['breakfast', 'lunch', 'dinner', 'snack'] },
  calories: { type: 'integer', required: true, min: 1, max: 5000 },
  prepMinutes: { type: 'integer', required: true, min: 1, max: 600 },
};

router.get('/', controller.indexPage);
router.get('/new', controller.newForm);
router.post('/', validate(recipeSchema), controller.create);

router.get('/:id', loadRecipe, controller.showPage);
router.get('/:id/edit', loadRecipe, controller.editForm);
router.post('/:id', loadRecipe, validate(recipeSchema), controller.update);
router.post('/:id/delete', loadRecipe, controller.remove);

module.exports = router;