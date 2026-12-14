const http = require('http');
const fs = require('fs/promises');
const path = require('path');
const { calculateCalories } = require('./lib/calculator');
const { validateInput } = require('./lib/validate');
const {
  CorruptedHistoryError,
  ensureHistoryFile,
  readHistory,
  appendHistoryEntry,
  clearHistory
} = require('./lib/storage');
const {
  PayloadTooLargeError,
  sendHtml,
  sendJson,
  parseQuery,
  readBody
} = require('./lib/http-utils');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const CATEGORY_LABELS = {
  low_need: 'Low Calorie Need (< 1800 kcal/day)',
  balanced: 'Standard Calorie Need (1800–2800 kcal/day)',
  high_need: 'High Calorie Need (> 2800 kcal/day)'
};

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function layoutHtml(title, bodyContent) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <header>
    <div class="nav-wrap">
      <a class="brand" href="/">Meal Calorie Calculator</a>
      <nav>
        <a href="/">Calculator</a>
        <a href="/api/history">History JSON</a>
        <a href="/about">About</a>
      </nav>
    </div>
  </header>
  <main>
    ${bodyContent}
  </main>
  <footer>
    Алихан Кадашов · Student ID: 251454 · Variant 2 (Recipe Book and Meal Planner)
  </footer>
</body>
</html>`;
}

function renderFormPage({ values = {}, errors = {}, statusTitle = 'Daily Calorie Need Calculator' }) {
  const v = {
    sex: values.sex || '',
    age: values.age || '',
    weight: values.weight || '',
    height: values.height || '',
    activity: values.activity || ''
  };

  const hasErrors = Object.keys(errors).length > 0;
  const errorSummary = hasErrors
    ? `<div class="alert-error" role="alert"><strong>Please fix the following errors:</strong><ul>${Object.values(errors)
        .map((msg) => `<li>${escapeHtml(msg)}</li>`)
        .join('')}</ul></div>`
    : '';

  const body = `
    <section class="card">
      <h1>${escapeHtml(statusTitle)}</h1>
      ${errorSummary}
      <form method="POST" action="/calculate" class="form-grid two-col">
        <div class="field">
          <label for="sex">Biological sex</label>
          <select id="sex" name="sex" required>
            <option value="" ${v.sex === '' ? 'selected' : ''}>Select sex</option>
            <option value="male" ${v.sex === 'male' ? 'selected' : ''}>Male</option>
            <option value="female" ${v.sex === 'female' ? 'selected' : ''}>Female</option>
          </select>
          ${errors.sex ? `<span class="field-error">${escapeHtml(errors.sex)}</span>` : ''}
        </div>

        <div class="field">
          <label for="age">Age (years)</label>
          <input id="age" name="age" type="number" min="10" max="120" step="1" value="${escapeHtml(v.age)}" required />
          ${errors.age ? `<span class="field-error">${escapeHtml(errors.age)}</span>` : ''}
        </div>

        <div class="field">
          <label for="weight">Weight (kg)</label>
          <input id="weight" name="weight" type="number" min="25" max="350" step="0.1" value="${escapeHtml(v.weight)}" required />
          ${errors.weight ? `<span class="field-error">${escapeHtml(errors.weight)}</span>` : ''}
        </div>

        <div class="field">
          <label for="height">Height (cm)</label>
          <input id="height" name="height" type="number" min="100" max="250" step="0.1" value="${escapeHtml(v.height)}" required />
          ${errors.height ? `<span class="field-error">${escapeHtml(errors.height)}</span>` : ''}
        </div>

        <div class="field" style="grid-column: 1 / -1;">
          <label for="activity">Activity level</label>
          <select id="activity" name="activity" required>
            <option value="" ${v.activity === '' ? 'selected' : ''}>Select activity level</option>
            <option value="sedentary" ${v.activity === 'sedentary' ? 'selected' : ''}>Sedentary (1.2×)</option>
            <option value="light" ${v.activity === 'light' ? 'selected' : ''}>Lightly active (1.375×)</option>
            <option value="moderate" ${v.activity === 'moderate' ? 'selected' : ''}>Moderately active (1.55×)</option>
            <option value="active" ${v.activity === 'active' ? 'selected' : ''}>Very active (1.725×)</option>
            <option value="very_active" ${v.activity === 'very_active' ? 'selected' : ''}>Extra active (1.9×)</option>
          </select>
          ${errors.activity ? `<span class="field-error">${escapeHtml(errors.activity)}</span>` : ''}
        </div>

        <div style="grid-column: 1 / -1;">
          <button type="submit">Calculate Calories</button>
        </div>
      </form>
    </section>
  `;

  return layoutHtml(statusTitle, body);
}

function renderResultPage({ input, result, recentHistory }) {
  const categoryText = CATEGORY_LABELS[result.category] || result.category;
  const badgeClass = `badge badge-${escapeHtml(result.category)}`;
  const lastTen = recentHistory.slice(0, 10);

  const historyItems = lastTen.length
    ? lastTen
        .map(
          (item) =>
            `<li>${escapeHtml(item.input.sex)}, ${escapeHtml(item.input.age)}y, ${escapeHtml(
              item.input.weight
            )}kg, ${escapeHtml(item.input.height)}cm (${escapeHtml(item.input.activity)}) → <strong>${escapeHtml(
              item.result.dailyNeed
            )} kcal/day</strong></li>`
        )
        .join('')
    : '<li>No calculations stored yet.</li>';

  const body = `
    <section class="card">
      <h1>Calorie Calculation Result</h1>
      <p>
        <strong>Category:</strong>
        <span class="${badgeClass}">${escapeHtml(categoryText)}</span>
      </p>
      <p><strong>Input:</strong> Sex: ${escapeHtml(input.sex)}, Age: ${escapeHtml(input.age)}, Weight: ${escapeHtml(
    input.weight
  )} kg, Height: ${escapeHtml(input.height)} cm, Activity: ${escapeHtml(input.activity)}</p>
      <p><strong>BMR (Mifflin–St Jeor):</strong> ${escapeHtml(result.bmr)} kcal/day</p>
      <p><strong>Daily Calorie Need:</strong> ${escapeHtml(result.dailyNeed)} kcal/day (factor ${escapeHtml(
    result.activityFactor
  )}×)</p>

      <div class="targets-grid">
        <div class="target-box">
          <div>Lose weight (−15%)</div>
          <strong>${escapeHtml(result.targets.lose)} kcal/day</strong>
        </div>
        <div class="target-box">
          <div>Maintain weight (keep)</div>
          <strong>${escapeHtml(result.targets.keep)} kcal/day</strong>
        </div>
        <div class="target-box">
          <div>Gain weight (+10%)</div>
          <strong>${escapeHtml(result.targets.gain)} kcal/day</strong>
        </div>
      </div>

      <div class="actions">
        <a href="/">Calculate again</a>
        <a href="#recent-history">Last 10 calculations</a>
        <a href="/api/history">View full JSON history</a>
      </div>
    </section>

    <section class="card" id="recent-history">
      <h2>Last 10 Calculations</h2>
      <ol class="history-list">
        ${historyItems}
      </ol>
    </section>
  `;

  return layoutHtml('Calorie Result', body);
}

function renderAboutPage() {
  const body = `
    <section class="card">
      <h1>About This Service</h1>
      <p><strong>Full Name:</strong> Алихан Кадашов</p>
      <p><strong>Student ID:</strong> 251454</p>
      <p><strong>Variant:</strong> 2 — Recipe Book and Meal Planner</p>
      <p><strong>Domain:</strong> Daily calorie need calculation using the Mifflin–St Jeor equation and activity multipliers for meal planning.</p>
    </section>
  `;
  return layoutHtml('About', body);
}

function renderErrorPage(statusCode, heading, message) {
  const body = `
    <section class="card">
      <h1>${statusCode} — ${escapeHtml(heading)}</h1>
      <p>${escapeHtml(message)}</p>
      <div class="actions">
        <a href="/">Back to calculator</a>
      </div>
    </section>
  `;
  return layoutHtml(`${statusCode} ${heading}`, body);
}

const ROUTES = new Map([
  [
    'GET /',
    async (_req, res) => {
      const htmlPath = path.join(PUBLIC_DIR, 'index.html');
      const html = await fs.readFile(htmlPath, 'utf8');
      sendHtml(res, 200, html);
    }
  ],
  [
    'GET /style.css',
    async (_req, res) => {
      const cssPath = path.join(PUBLIC_DIR, 'style.css');
      const css = await fs.readFile(cssPath, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
      res.end(css);
    }
  ],
  [
    'POST /calculate',
    async (req, res) => {
      const { fields } = await readBody(req);
      const validation = validateInput(fields);

      if (!validation.ok) {
        const html = renderFormPage({
          values: validation.values,
          errors: validation.errors,
          statusTitle: 'Invalid Input — Please Check Your Data'
        });
        sendHtml(res, 400, html);
        return;
      }

      const result = calculateCalories(validation.values);
      await appendHistoryEntry({ input: validation.values, result });
      const recentHistory = await readHistory();

      const html = renderResultPage({
        input: validation.values,
        result,
        recentHistory
      });
      sendHtml(res, 200, html);
    }
  ],
  [
    'GET /api/calculate',
    async (_req, res, parsedUrl) => {
      const query = parseQuery(parsedUrl);
      const validation = validateInput(query);

      if (!validation.ok) {
        sendJson(res, 400, {
          error: 'ValidationError',
          details: validation.errors
        });
        return;
      }

      const result = calculateCalories(validation.values);
      const entry = await appendHistoryEntry({ input: validation.values, result });

      sendJson(res, 200, {
        input: entry.input,
        result: entry.result,
        calculatedAt: entry.createdAt
      });
    }
  ],
  [
    'GET /api/history',
    async (_req, res, parsedUrl) => {
      const query = parseQuery(parsedUrl);
      let limit = 20;

      if (query.limit !== undefined) {
        const trimmed = String(query.limit).trim();
        const parsedLimit = Number(trimmed);
        if (
          trimmed === '' ||
          Number.isNaN(parsedLimit) ||
          !Number.isInteger(parsedLimit) ||
          parsedLimit < 1 ||
          parsedLimit > 100
        ) {
          sendJson(res, 400, {
            error: 'ValidationError',
            details: { limit: 'limit must be an integer between 1 and 100' }
          });
          return;
        }
        limit = parsedLimit;
      }

      const history = await readHistory();
      sendJson(res, 200, history.slice(0, limit));
    }
  ],
  [
    'DELETE /api/history',
    async (_req, res) => {
      await clearHistory();
      res.writeHead(204);
      res.end();
    }
  ],
  [
    'GET /about',
    async (_req, res) => {
      sendHtml(res, 200, renderAboutPage());
    }
  ]
]);

const KNOWN_PATHS = new Set(['/', '/style.css', '/calculate', '/api/calculate', '/api/history', '/about']);

const server = http.createServer((req, res) => {
  const startNs = process.hrtime.bigint();
  const method = (req.method || 'GET').toUpperCase();
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    console.log(
      `${new Date().toISOString()} ${method} ${pathname} ${res.statusCode} ${durationMs.toFixed(1)}ms`
    );
  });

  (async () => {
    try {
      const routeKey = `${method} ${pathname}`;
      const handler = ROUTES.get(routeKey);

      if (handler) {
        await handler(req, res, parsedUrl);
        return;
      }

      if (KNOWN_PATHS.has(pathname)) {
        const allowedMethods = [];
        for (const key of ROUTES.keys()) {
          const [m, p] = key.split(' ');
          if (p === pathname) {
            allowedMethods.push(m);
          }
        }
        res.setHeader('Allow', allowedMethods.join(', '));
        if (pathname.startsWith('/api/')) {
          sendJson(res, 405, { error: 'MethodNotAllowed', message: `Method ${method} not allowed` });
        } else {
          sendHtml(res, 405, renderErrorPage(405, 'Method Not Allowed', `Method ${method} is not allowed on ${pathname}.`));
        }
        return;
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: 'NotFound', message: `Route ${pathname} not found` });
      } else {
        sendHtml(res, 404, renderErrorPage(404, 'Not Found', `Page ${pathname} does not exist.`));
      }
    } catch (err) {
      if (res.headersSent) {
        return;
      }

      if (err instanceof PayloadTooLargeError || err.statusCode === 413) {
        if (pathname.startsWith('/api/')) {
          sendJson(res, 413, { error: 'PayloadTooLarge', message: 'Request body exceeds 10 KB' });
        } else {
          sendHtml(res, 413, renderErrorPage(413, 'Payload Too Large', 'Request body exceeds the 10 KB limit.'));
        }
        return;
      }

      if (err instanceof CorruptedHistoryError || err.code === 'CORRUPTED_HISTORY') {
        console.error('History storage error:', err.message);
        if (pathname.startsWith('/api/')) {
          sendJson(res, 500, { error: 'InternalServerError', message: 'Failed to read or write history storage' });
        } else {
          sendHtml(res, 500, renderErrorPage(500, 'Internal Server Error', 'Something went wrong while accessing history data.'));
        }
        return;
      }

      console.error('Unhandled server error:', err);
      if (pathname.startsWith('/api/')) {
        sendJson(res, 500, { error: 'InternalServerError', message: 'Unexpected server error' });
      } else {
        sendHtml(res, 500, renderErrorPage(500, 'Internal Server Error', 'An unexpected server error occurred.'));
      }
    }
  })();
});

if (require.main === module) {
  ensureHistoryFile()
    .then(() => {
      server.listen(PORT, () => {
        console.log(`Server listening on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to initialize storage:', err);
      process.exit(1);
    });
}

module.exports = {
  server,
  ROUTES
};