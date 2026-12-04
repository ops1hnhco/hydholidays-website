// Vercel serverless function: POST /api/enquiry
// Sends website enquiries to MAIL_TO through Zoho Mail SMTP.
// All credentials come from environment variables (see .env.example).
const nodemailer = require('nodemailer');
const { cors, clientIp, overLimit } = require('./_guard');

const env = (k, d) => (process.env[k] ?? d);
const MAX_LEN = 2000;

const FIELD_LABELS = {
  enquiry: 'Enquiry', summary: 'Summary', name: 'Name', phone: 'Phone', email: 'Email',
  service: 'Service', destination: 'Destination', travel_month: 'Travel month',
  travellers: 'Travellers', details: 'Details', page: 'Sent from page', lead_id: 'Reference',
};

// Ad attribution sent by app.js (D-10): only these keys are accepted, each at most 200 characters.
const ATTR_LABELS = {
  utm_source: 'utm_source', utm_medium: 'utm_medium', utm_campaign: 'utm_campaign', utm_content: 'utm_content',
  utm_term: 'utm_term', gclid: 'gclid', gbraid: 'gbraid', wbraid: 'wbraid', landing_path: 'Landing page', ts: 'First seen',
};
const ATTR_MAX = 200;

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = s => String(s ?? '').replace(/\r/g, '').trim().slice(0, MAX_LEN);
const oneLine = s => clean(s).replace(/[\n\t]+/g, ' ');

function transport() {
  if (env('MAIL_DRY_RUN') === '1') return nodemailer.createTransport({ jsonTransport: true });
  const port = Number(env('SMTP_PORT', '465'));
  return nodemailer.createTransport({
    host: env('SMTP_HOST', 'smtppro.zoho.in'),
    port,
    secure: port === 465, // 465 = SSL, 587 = STARTTLS
    auth: { user: env('SMTP_USER'), pass: env('SMTP_PASS') },
  });
}

module.exports = async (req, res) => {
  if (cors(req, res)) return; // preflight, wrong method or a request not from our pages

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};

  // Honeypot: real visitors never fill the hidden "company" field.
  if (clean(body.company)) return res.status(200).json({ ok: true });

  // 5 enquiries per visitor per 10 minutes, 300 a day in all (a flood of spam, not real demand)
  if (await overLimit(`enq:ip:${clientIp(req)}`, 5, 600)) return res.status(429).json({ ok: false, error: 'Too many enquiries, please try again later' });
  if (await overLimit(`enq:day:${new Date().toISOString().slice(0, 10)}`, Number(env('ENQUIRY_DAILY_LIMIT', '300')), 86400)) {
    return res.status(429).json({ ok: false, error: 'Too many enquiries, please try again later' });
  }

  const name = oneLine(body.name), phone = oneLine(body.phone), email = oneLine(body.email);
  // Email is optional (most visitors reply on WhatsApp); if given it must be valid.
  if (!name || phone.replace(/\D/g, '').length < 10 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return res.status(400).json({ ok: false, error: 'Name and a 10-digit phone number are required; email must be valid if given' });
  }

  // Reference made by the page (app.js newLeadId), also in the customer's WhatsApp text; anything else is dropped.
  body.lead_id = /^HH-[A-Z0-9]{4}$/.test(String(body.lead_id || '')) ? body.lead_id : '';
  const rows = Object.keys(FIELD_LABELS)
    .filter(k => clean(body[k]) && clean(body[k]) !== '-')
    .map(k => [FIELD_LABELS[k], clean(body[k])]);
  const subject = (oneLine(body.subject || `Website enquiry: ${body.enquiry || body.service || name}`).slice(0, 140) + (body.lead_id ? ` [${body.lead_id}]` : ''));

  const a = body.attribution;
  const attrRows = a && typeof a === 'object' && !Array.isArray(a)
    ? Object.keys(ATTR_LABELS)
      .filter(k => typeof a[k] === 'string' || typeof a[k] === 'number')
      .map(k => [ATTR_LABELS[k], oneLine(a[k]).slice(0, ATTR_MAX)])
      .filter(([, v]) => v)
    : [];

  const table = list => `<table cellpadding="8" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">${list
    .map(([k, v]) => `<tr><th align="left" style="background:#f2f4f3;border:1px solid #dfe4e3;vertical-align:top">${esc(k)}</th><td style="border:1px solid #dfe4e3;white-space:pre-wrap">${esc(v)}</td></tr>`)
    .join('')}</table>`;
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n')
    + (attrRows.length ? `\n\nAttribution\n${attrRows.map(([k, v]) => `${k}: ${v}`).join('\n')}` : '');
  const html = table(rows)
    + (attrRows.length ? `<h3 style="font-family:Arial,sans-serif;font-size:15px;margin:18px 0 6px">Attribution</h3>${table(attrRows)}` : '');

  try {
    const info = await transport().sendMail({
      from: { name: env('MAIL_FROM_NAME', 'Hyderabad Holidays Co. Website'), address: env('MAIL_FROM', 'contact@hydholidays.com') },
      to: env('MAIL_TO', 'contact@hydholidays.com'),
      ...(email ? { replyTo: { name, address: email } } : {}),
      subject, text, html,
    });
    if (env('MAIL_DRY_RUN') === '1') console.log(info.message.toString());
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Enquiry email failed:', err && err.message);
    return res.status(502).json({ ok: false, error: 'Could not send email' });
  }
};
