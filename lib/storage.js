const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

const SEED_RECORD = {
  id: 'seed-alikhan-kadashov-001',
  input: {
    sex: 'male',
    age: 18,
    weight: 72,
    height: 180,
    activity: 'moderate'
  },
  result: {
    bmr: 1703,
    dailyNeed: 2640,
    activityFactor: 1.55,
    category: 'balanced',
    targets: {
      lose: 2244,
      keep: 2640,
      gain: 2904
    }
  },
  createdAt: '2026-12-14T10:00:00.000Z',
  owner: 'Алихан Кадашов (251454)'
};

class CorruptedHistoryError extends Error {
  constructor(cause) {
    super('History storage file contains invalid JSON');
    this.name = 'CorruptedHistoryError';
    this.code = 'CORRUPTED_HISTORY';
    this.cause = cause;
  }
}

let writeQueue = Promise.resolve();

function enqueueWrite(task) {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => {});
  return next;
}

async function ensureHistoryFile() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(HISTORY_FILE);
  } catch {
    const initial = [SEED_RECORD];
    await fs.writeFile(HISTORY_FILE, JSON.stringify(initial, null, 2), 'utf8');
  }
}

async function readHistory() {
  await ensureHistoryFile();
  const raw = await fs.readFile(HISTORY_FILE, 'utf8');
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new CorruptedHistoryError(err);
  }

  if (!Array.isArray(parsed)) {
    throw new CorruptedHistoryError(new Error('History root is not an array'));
  }

  return parsed;
}

async function appendHistoryEntry({ input, result }) {
  return enqueueWrite(async () => {
    const current = await readHistory();
    const entry = {
      id: crypto.randomUUID(),
      input,
      result,
      createdAt: new Date().toISOString(),
      owner: 'Алихан Кадашов (251454)'
    };
    current.unshift(entry);
    await fs.writeFile(HISTORY_FILE, JSON.stringify(current, null, 2), 'utf8');
    return entry;
  });
}

async function clearHistory() {
  return enqueueWrite(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(HISTORY_FILE, JSON.stringify([], null, 2), 'utf8');
  });
}

module.exports = {
  HISTORY_FILE,
  SEED_RECORD,
  CorruptedHistoryError,
  ensureHistoryFile,
  readHistory,
  appendHistoryEntry,
  clearHistory
};