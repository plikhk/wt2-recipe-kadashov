const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.render('home', { title: 'Recipe Book & Meal Planner' });
});

router.get('/about', (req, res) => {
  res.render('about', {
    name: 'Алихан Кадашов',
    studentId: 'SE-2524',
    variant: 2,
    domain: 'Recipe Book and Meal Planner',
  });
});

module.exports = router;