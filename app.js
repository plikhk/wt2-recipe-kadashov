const express = require('express');
const path = require('node:path');

const { logger } = require('./middlewares/logger');
const { notFound } = require('./middlewares/not-found');
const { errorHandler } = require('./middlewares/error-handler');

const pagesRoutes = require('./routes/pages.routes');
const recipesRoutes = require('./routes/recipes.routes');
const calculatorRoutes = require('./routes/calculator.routes');
const apiRoutes = require('./routes/api.routes');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(process.cwd(), 'views'));

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(process.cwd(), 'public')));

app.use(logger);

app.use('/', pagesRoutes);
app.use('/recipes', recipesRoutes);
app.use('/calculator', calculatorRoutes);
app.use('/api', apiRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;