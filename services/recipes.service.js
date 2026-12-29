const crypto = require('node:crypto');
const repo = require('../models/recipes.repository');

const ALLOWED_SORT = new Set(['title', 'calories', 'prepMinutes', 'createdAt']);
const ALLOWED_ORDER = new Set(['asc', 'desc']);

function createHttpError(status, message, details) {
  const err = new Error(message);
  err.status = status;
  if (details) err.details = details;
  return err;
}

async function listRecipes(query = {}) {
  const { q, mealType, sort = 'createdAt', order = 'desc' } = query;

  if (!ALLOWED_SORT.has(sort)) {
    throw createHttpError(400, 'Invalid sort field', { sort: 'Allowed: title, calories, prepMinutes, createdAt' });
  }
  if (!ALLOWED_ORDER.has(order)) {
    throw createHttpError(400, 'Invalid order value', { order: 'Allowed: asc, desc' });
  }

  let items = await repo.readAll();

  if (q && String(q).trim()) {
    const needle = String(q).trim().toLowerCase();
    items = items.filter((r) => String(r.title || '').toLowerCase().includes(needle));
  }
  if (mealType && String(mealType).trim()) {
    items = items.filter((r) => r.mealType === mealType);
  }

  const dir = order === 'asc' ? 1 : -1;
  items.sort((a, b) => {
    const av = a[sort];
    const bv = b[sort];
    if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
    return String(av).localeCompare(String(bv)) * dir;
  });

  return items;
}

async function getRecipe(id) {
  return repo.findById(id);
}

async function createRecipe(payload) {
  const items = await repo.readAll();
  const duplicate = items.some(
    (r) => r.title.trim().toLowerCase() === String(payload.title).trim().toLowerCase()
  );
  if (duplicate) {
    throw createHttpError(409, 'Recipe with this title already exists', {
      title: 'Title must be unique',
    });
  }

  const now = new Date().toISOString();
  const recipe = {
    id: crypto.randomUUID(),
    title: String(payload.title).trim(),
    mealType: payload.mealType,
    calories: Number(payload.calories),
    prepMinutes: Number(payload.prepMinutes),
    createdAt: now,
    updatedAt: now,
  };
  return repo.create(recipe);
}

async function updateRecipe(id, payload) {
  const items = await repo.readAll();
  const duplicate = items.some(
    (r) => r.id !== id && r.title.trim().toLowerCase() === String(payload.title).trim().toLowerCase()
  );
  if (duplicate) {
    throw createHttpError(409, 'Recipe with this title already exists', {
      title: 'Title must be unique',
    });
  }

  return repo.update(id, {
    title: String(payload.title).trim(),
    mealType: payload.mealType,
    calories: Number(payload.calories),
    prepMinutes: Number(payload.prepMinutes),
    updatedAt: new Date().toISOString(),
  });
}

async function deleteRecipe(id) {
  return repo.remove(id);
}

module.exports = { listRecipes, getRecipe, createRecipe, updateRecipe, deleteRecipe };