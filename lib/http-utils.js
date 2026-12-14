const MAX_BODY_BYTES = 10 * 1024; // 10 KB

class PayloadTooLargeError extends Error {
  constructor() {
    super('Request body exceeds 10 KB limit');
    this.name = 'PayloadTooLargeError';
    this.statusCode = 413;
  }
}

function sendHtml(res, statusCode, html, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'text/html; charset=utf-8',
    ...extraHeaders
  });
  res.end(html);
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders
  });
  res.end(JSON.stringify(payload, null, 2));
}

function parseQuery(parsedUrl) {
  const obj = {};
  for (const [key, value] of parsedUrl.searchParams.entries()) {
    obj[key] = value;
  }
  return obj;
}

async function readBody(req, maxBytes = MAX_BODY_BYTES) {
  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > maxBytes) {
      req.destroy();
      throw new PayloadTooLargeError();
    }
    chunks.push(buf);
  }

  const rawText = Buffer.concat(chunks).toString('utf8');
  const params = new URLSearchParams(rawText);
  const fields = {};
  for (const [key, value] of params.entries()) {
    fields[key] = value;
  }
  return { rawText, fields };
}

module.exports = {
  MAX_BODY_BYTES,
  PayloadTooLargeError,
  sendHtml,
  sendJson,
  parseQuery,
  readBody
};