const fs = require('node:fs/promises');
const path = require('node:path');

const FILE_PATH = path.join(process.cwd(), 'data', 'recipes.json');

async function readAll() {
  try {
    const raw = await fs.readFile(FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function writeAll(items) {
  await fs.mkdir(path.dirname(FILE_PATH), { recursive: true });
  await fs.writeFile(FILE_PATH, JSON.stringify(items, null, 2), 'utf8');
}

async function findById(id) {
  const items = await readAll();
  return items.find((item) => item.id === id) || null;
}

async function create(item) {
  const items = await readAll();
  items.push(item);
  await writeAll(items);
  return item;
}

async function update(id, patch) {
  const items = await readAll();
  const idx = items.findIndex((item) => item.id === id);
  if (idx === -1) return null;
  items[idx] = { ...items[idx], ...patch };
  await writeAll(items);
  return items[idx];
}

async function remove(id) {
  const items = await readAll();
  const next = items.filter((item) => item.id !== id);
  if (next.length === items.length) return false;
  await writeAll(next);
  return true;
}

module.exports = { readAll, writeAll, findById, create, update, remove };