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
  const res = { code: 0, body: null, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(j) { this.body = j; return this; }, end() { return this; } };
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
  assert.deepStrictEqual(res.body, { ok: true });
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

// The email itself, built without sending (independent of how the dry run encodes the message).
const { buildMail } = handler;
const lone = s => /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(s);

test('the email escapes HTML, keeps attribution out of the subject and labels it unverified', () => {
  const m = buildMail({ ...base, attribution: { utm_campaign: '<script>alert(1)</script>', gclid: 'G"&\'1' } }, base.name);
  assert.match(m.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(m.html, /G&quot;&amp;&#39;1/);
  assert.doesNotMatch(m.html, /<script>/);
  assert.match(m.text, /Attribution \(sent by the visitor's browser, not verified\)/);
  assert.strictEqual(m.subject, 'Website enquiry: Thailand · 5N/6D');
  assert.doesNotMatch(m.subject, /script|G"/);
});

test('line breaks, control and bidi characters are flattened; an emoji at the limit is not split', () => {
  const m = buildMail({ ...base, attribution: {
    utm_campaign: 'a\r\nSubject: x\u2028Paid\u2029\u0085\u202Egnp.exe\u0000!',
    utm_content: 'a'.repeat(199) + '\u{1F600}tail',
    utm_term: 'b'.repeat(199) + '\uD83D',
  } }, base.name);
  const line = m.text.split('\n').find(l => l.startsWith('utm_campaign: '));
  assert.strictEqual(line, 'utm_campaign: a Subject: x Paid gnp.exe !');
  assert.ok(m.text.includes('utm_content: ' + 'a'.repeat(199) + '\u{1F600}\n'), 'emoji kept whole at the 200th character');
  assert.strictEqual(m.text.split('\n').find(l => l.startsWith('utm_term: ')), 'utm_term: ' + 'b'.repeat(199), 'lone surrogate dropped');
  assert.ok(!lone(m.text) && !lone(m.html), 'no lone surrogates in the email');
});

test('only own, allow-listed string or finite number values are used', () => {
  const proto = Object.create({ gclid: 'INHERITED' });
  proto.utm_source = 'google';
  const m = buildMail({ ...base, attribution: proto }, base.name);
  assert.match(m.text, /utm_source: google/);
  assert.doesNotMatch(m.text, /INHERITED/);
  const n = buildMail({ ...base, attribution: { utm_source: { x: 1 }, utm_medium: ['cpc'], utm_term: true, gclid: Infinity, wbraid: NaN, utm_content: 7 } }, base.name);
  assert.strictEqual(n.text.split('\n').filter(l => /^(utm_|gclid|wbraid)/.test(l)).join('|'), 'utm_content: 7');
});

test('the Arabic Letter Mark is removed and cleaning a value twice changes nothing', () => {
  const { attrVal } = handler;
  assert.strictEqual(attrVal('camp\u061Caign'), 'camp aign');
  const m = buildMail({ ...base, attribution: { utm_source: 'g\u061Cx' } }, base.name);
  assert.ok(!m.text.includes('\u061C') && !m.html.includes('\u061C'));
  for (const v of ['a \uD800 b', ' x\u2028\u2028y ', 'z'.repeat(199) + ' \uDC00q', 'k'.repeat(199) + '\u{1F600}', '\u0000\u061C\uD83D']) {
    assert.strictEqual(attrVal(attrVal(v)), attrVal(v), JSON.stringify(v));
  }
  assert.strictEqual(attrVal('a \uD800 b'), 'a b');
});

test('malformed attribution is ignored, not an error', async () => {
  for (const [i, attribution] of [['a', 'b'], 'gclid=1', 42, null].entries()) {
    const { res, mail } = await call({ ...base, attribution }, '10.0.1.' + i);
    assert.strictEqual(res.code, 200);
    assert.doesNotMatch(mail, /Attribution/);
  }
});
