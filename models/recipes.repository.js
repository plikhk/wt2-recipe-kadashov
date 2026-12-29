const { query, pool } = require('../db/pool');

const RECIPE_COLUMNS = `
  id,
  title,
  meal_type AS "mealType",
  calories,
  prep_minutes AS "prepMinutes",
  created_at AS "createdAt",
  updated_at AS "updatedAt"
`;

async function readAll() {
  const { rows } = await query(
    `
    SELECT ${RECIPE_COLUMNS}
    FROM recipes
    ORDER BY created_at DESC, id DESC
    `
  );
  return rows;
}

async function findById(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }

  const { rows } = await query(
    `
    SELECT ${RECIPE_COLUMNS}
    FROM recipes
    WHERE id = $1
    `,
    [numericId]
  );
  if (!rows[0]) return null;

  const [ingredientsRes, tagsRes] = await Promise.all([
    query(
      `
      SELECT id, name, amount::float8 AS amount, unit
      FROM ingredients
      WHERE recipe_id = $1
      ORDER BY id ASC
      `,
      [numericId]
    ),
    query(
      `
      SELECT t.id, t.name
      FROM tags t
      JOIN recipe_tags rt ON rt.tag_id = t.id
      WHERE rt.recipe_id = $1
      ORDER BY t.name ASC
      `,
      [numericId]
    ),
  ]);

  return {
    ...rows[0],
    ingredients: ingredientsRes.rows,
    tags: tagsRes.rows,
  };
}

async function create(recipe) {
  const { rows } = await query(
    `
    INSERT INTO recipes (title, meal_type, calories, prep_minutes)
    VALUES ($1, $2, $3, $4)
    RETURNING ${RECIPE_COLUMNS}
    `,
    [recipe.title, recipe.mealType, recipe.calories, recipe.prepMinutes]
  );
  return rows[0];
}

async function update(id, data) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }

  const { rows } = await query(
    `
    UPDATE recipes
    SET
      title = $2,
      meal_type = $3,
      calories = $4,
      prep_minutes = $5,
      updated_at = NOW()
    WHERE id = $1
    RETURNING ${RECIPE_COLUMNS}
    `,
    [numericId, data.title, data.mealType, data.calories, data.prepMinutes]
  );
  return rows[0] || null;
}

async function remove(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return false;
  }

  const { rowCount } = await query('DELETE FROM recipes WHERE id = $1', [numericId]);
  return rowCount > 0;
}

module.exports = {
  readAll,
  findById,
  create,
  update,
  remove,
  pool,
};