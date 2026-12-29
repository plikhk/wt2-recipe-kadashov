const express = require('express');
const controller = require('../controllers/recipes.controller');
const calcController = require('../controllers/calculator.controller');
const repo = require('../models/recipes.repository');
const { createLoadItem } = require('../middlewares/load-item');

const router = express.Router();
const loadRecipe = createLoadItem(repo);

router.get('/recipes', controller.apiList);
router.get('/recipes/:id', loadRecipe, controller.apiShow);
router.get('/calculate', calcController.api);

module.exports = router;