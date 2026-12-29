INSERT INTO recipes (title, meal_type, calories, prep_minutes)
VALUES
  ('Oatmeal Bowl', 'breakfast', 420, 10),
  ('Grilled Chicken Salad', 'lunch', 510, 20),
  ('Salmon Rice Bowl', 'dinner', 680, 25),
  ('Greek Yogurt Snack', 'snack', 210, 5)
ON CONFLICT (title) DO NOTHING;

INSERT INTO tags (name)
VALUES
  ('high-protein'),
  ('quick'),
  ('meal-prep'),
  ('low-carb')
ON CONFLICT (name) DO NOTHING;

INSERT INTO ingredients (recipe_id, name, amount, unit)
SELECT r.id, v.name, v.amount, v.unit
FROM recipes r
JOIN (VALUES
  ('Oatmeal Bowl', 'Rolled oats', 80.00, 'g'),
  ('Oatmeal Bowl', 'Milk', 200.00, 'ml'),
  ('Grilled Chicken Salad', 'Chicken breast', 180.00, 'g'),
  ('Grilled Chicken Salad', 'Mixed greens', 100.00, 'g'),
  ('Salmon Rice Bowl', 'Salmon fillet', 160.00, 'g'),
  ('Salmon Rice Bowl', 'Cooked rice', 150.00, 'g'),
  ('Greek Yogurt Snack', 'Greek yogurt', 170.00, 'g')
) AS v(title, name, amount, unit) ON v.title = r.title
ON CONFLICT (recipe_id, name) DO NOTHING;

INSERT INTO recipe_tags (recipe_id, tag_id)
SELECT r.id, t.id
FROM recipes r
JOIN (VALUES
  ('Oatmeal Bowl', 'quick'),
  ('Grilled Chicken Salad', 'high-protein'),
  ('Grilled Chicken Salad', 'low-carb'),
  ('Salmon Rice Bowl', 'meal-prep'),
  ('Greek Yogurt Snack', 'quick')
) AS v(title, tag_name) ON v.title = r.title
JOIN tags t ON t.name = v.tag_name
ON CONFLICT (recipe_id, tag_id) DO NOTHING;