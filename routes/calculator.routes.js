const express = require('express');
const controller = require('../controllers/calculator.controller');

const router = express.Router();

router.get('/', controller.page);
router.post('/', controller.pagePost);

module.exports = router;