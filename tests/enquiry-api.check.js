// Checks api/enquiry.js with MAIL_DRY_RUN=1 (no email is sent): D-10 attribution handling.
// Run from the repo root after `npm ci`:   node --test tests/enquiry-api.check.js
const test = require('node:test');
const assert = require('node:assert');

process.env.MAIL_DRY_RUN = '1';
process.env.ALLOWED_ORIGINS = 'https://www.hydholidays.com';
const handler = require('../api/enquiry.js');

// Capture the dry-run message that the handler logs instead of sending.
async function call(body, ip) {
  const logged = [];
  const log = console.log;
  console.log = (...a) => logged.push(a.join(' '));
  const res = { code: 0, json: null, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(j) { this.json = j; return this; }, end() { return this; } };
  try {
    await handler({ method: 'POST', headers: { origin: 'https://www.hydholidays.com', 'x-forwarded-for': ip }, body }, res);
  } finally { console.log = log; }
  return { res, mail: logged.join('\n') };
}
const base = { name: 'QA TEST D-10', phone: '+91 98765 43210', enquiry: 'Thailand · 5N/6D', page: 'thailand-tour-package.html' };

test('attribution is added to the email, allow-listed and capped at 200 characters', async () => {
  const { res, mail } = await call({ ...base, attribution: {
    gclid: 'TEST123', utm_campaign: 'hhc_search_international_hyd', utm_source: 'google', landing_path: '/thailand-tour-package.html',
    utm_term: 'x'.repeat(500), evil: 'DROP-ME', email: 'leak@example.com',
  } }, '10.0.0.1');
  assert.strictEqual(res.code, 200);
  assert.match(mail, /Attribution/);
  assert.match(mail, /gclid: TEST123/);
  assert.match(mail, /utm_campaign: hhc_search_international_hyd/);
  assert.match(mail, /Landing page: \/thailand-tour-package\.html/);
  assert.ok(mail.includes('utm_term: ' + 'x'.repeat(200)) && !mail.includes('x'.repeat(201)), 'value capped at 200');
  assert.doesNotMatch(mail, /DROP-ME|leak@example\.com/);
});

test('no attribution: the email has no Attribution section', async () => {
  const { res, mail } = await call({ ...base }, '10.0.0.2');
  assert.strictEqual(res.code, 200);
  assert.doesNotMatch(mail, /Attribution/);
});

test('malformed attribution is ignored, not an error', async () => {
  for (const [i, attribution] of [['a', 'b'], 'gclid=1', 42, null].entries()) {
    const { res, mail } = await call({ ...base, attribution }, '10.0.1.' + i);
    assert.strictEqual(res.code, 200);
    assert.doesNotMatch(mail, /Attribution/);
  }
});
