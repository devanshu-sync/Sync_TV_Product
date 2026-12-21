// POST /api/contact — the Contact us page (contact.html). Ported from the dashboard API's src/contact.js.
//
// Sends two emails through SMTP (Nodemailer):
//   1. the visitor's details to our own inbox (CONTACT_TO), with Reply-To set to the visitor. If this
//      fails the visitor sees an error, so no request is lost silently;
//   2. a fixed thank-you note to the address the visitor typed. It never contains anything the visitor
//      wrote, so the form cannot be used to send someone else's text to a stranger. If only this one
//      fails, it is logged and the visitor still sees success.
//
// Set the mail server in Vercel (see .env.auth.example); until then the form answers "not set up yet".
// Locally, without one, the emails are printed to the console instead of sent.
const nodemailer = require('nodemailer');
const { IS_DEPLOYED, readJson, send } = require('./_lib/auth');

class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }

// At most 5 sends per visitor per hour. Kept in this function instance's memory, so it is a brake, not a wall.
const HOUR = 3600000, MAX_SENDS = 5, sends = global.__contactSends || (global.__contactSends = new Map());
function tooMany(ip) {
  const now = Date.now();
  for (const [k, v] of sends) if (now - v[v.length - 1] > HOUR) sends.delete(k);
  const mine = (sends.get(ip) || []).filter((t) => now - t < HOUR);
  if (mine.length >= MAX_SENDS) return true;
  sends.set(ip, mine.concat(now));
  return false;
}
// x-real-ip is set by Vercel itself; a visitor cannot fake it
const ipOf = (req) => String(req.headers['x-real-ip'] || (req.socket && req.socket.remoteAddress) || '');

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

let transport = null;
function mailer() {
  if (transport) return transport;
  const host = (process.env.SMTP_HOST || '').trim();
  const user = process.env.GMAIL_USER;
  const pass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, ''); // Google shows it in groups of 4
  if (host) {
    // SES: email-smtp.<region>.amazonaws.com, SMTP credentials from the SES console (not the IAM access key
    // itself). 587 / 2587 use STARTTLS; 465 / 2465 are TLS from the start.
    const port = Number(process.env.SMTP_PORT) || 587;
    const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : (port === 465 || port === 2465);
    if (!fromAddress()) {
      console.error('contact: SMTP_HOST is set but MAIL_FROM is empty (it must be an address verified in SES).');
      throw new HttpError(503, 'Email is not set up yet. Please try again later.');
    }
    transport = nodemailer.createTransport({
      host, port, secure, requireTLS: !secure,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' } : undefined,
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
    });
  } else if (user && pass) {
    transport = nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
  } else if (!IS_DEPLOYED) {
    transport = nodemailer.createTransport({ jsonTransport: true }); // dry run: nothing leaves the machine
  } else {
    throw new HttpError(503, 'Email is not set up yet. Please try again later.');
  }
  return transport;
}

function fromAddress() {
  return (process.env.MAIL_FROM || '').trim() || (process.env.SMTP_HOST ? '' : process.env.GMAIL_USER || '');
}

// the Contact us page's two dropdowns: only these values are accepted
const ROLES = ['Advertiser', 'Agency', 'Broadcaster / Publisher', 'Other'];
const INTERESTS = ['Cross-Media Measurement', 'Outcomes Measurement', 'Media Optimisation',
  'Broadcaster Reporting', 'Case Study / Proof of Concept', 'Other'];

const clean = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, max) : '');
const oneLine = (v) => v.replace(/[\r\n]+/g, ' ');
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function thankYou() {
  const text = [
    'Hi there,',
    '',
    'Thanks for getting in touch with SyncMedia. We have received your request and someone from our team will reply within one business day.',
    '',
    'In the meantime you can browse the most aired TV ads in Indonesia on our dashboard.',
    '',
    'The SyncMedia team',
    '',
    'You are receiving this because this address was entered in the contact form on our website. If that was not you, you can ignore this email.',
  ].join('\n');
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1B0F45;max-width:520px">
  <p>Hi there,</p>
  <p>Thanks for getting in touch with <b>SyncMedia</b>. We have received your request and someone from our team will reply within one business day.</p>
  <p>In the meantime you can browse the most aired TV ads in Indonesia on our dashboard.</p>
  <p>The SyncMedia team</p>
  <p style="font-size:12px;color:#6B7280">You are receiving this because this address was entered in the contact form on our website. If that was not you, you can ignore this email.</p>
</div>`;
  return { subject: 'Thanks for contacting SyncMedia', text, html };
}

function notice(f, req) {
  const rows = [['Name', f.name], ['Email', f.email], ['Job title', f.jobTitle],
    ['Company', f.company], ['Describes them', f.role], ['Interested in', f.interest], ['How can we help', f.message],
    ['Page', f.page], ['Sent', new Date().toISOString()], ['IP', ipOf(req)]].filter(([, v]) => v);
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  const html = `<table style="font-family:Arial,Helvetica,sans-serif;font-size:14px;border-collapse:collapse">${rows
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#6B7280;vertical-align:top">${k}</td><td style="padding:4px 0;white-space:pre-wrap">${esc(String(v))}</td></tr>`)
    .join('')}</table>`;
  return { subject: oneLine(`New contact request: ${f.name}${f.company ? ` (${f.company})` : ''}`).slice(0, 150), text, html };
}

async function contact(req) {
  const b = await readJson(req).catch(() => { throw new HttpError(400, 'Could not read the form.'); });
  // honeypot: a field people never see; bots fill it. Pretend it worked.
  if (clean(b.website, 200)) return;

  const line = (v, n) => oneLine(clean(v, n));
  // everything but the message is required
  const missing = [['firstName', 'your first name'], ['lastName', 'your last name'], ['email', 'your work email'],
    ['company', 'your company name'], ['jobTitle', 'your job title']].find(([k]) => !clean(b[k], 10));
  if (missing) throw new HttpError(400, `Please enter ${missing[1]}.`);
  const f = {
    name: line(b.firstName, 60) + ' ' + line(b.lastName, 60),
    jobTitle: line(b.jobTitle, 100),
    email: line(b.email, 200).toLowerCase(),
    company: line(b.company, 120),
    role: ROLES.includes(b.role) ? b.role : '',
    interest: INTERESTS.includes(b.interest) ? b.interest : '',
    message: clean(b.message, 2000),
    page: String(req.headers.host || '') + '/contact.html',
  };
  if (!EMAIL_RE.test(f.email)) throw new HttpError(400, 'Please enter a valid email address.');
  if (!f.role) throw new HttpError(400, 'Please choose what best describes you.');
  if (!f.interest) throw new HttpError(400, "Please choose what you're interested in.");

  const t = mailer();
  if (tooMany(ipOf(req))) throw new HttpError(429, 'Too many messages from here. Please try again in an hour.');
  const fromAddr = fromAddress() || 'no-reply@localhost';
  const from = { name: process.env.MAIL_FROM_NAME || 'SyncMedia', address: fromAddr };
  const team = (process.env.CONTACT_TO || '').trim() || fromAddr;

  try {
    await t.sendMail({ from, to: team, replyTo: { name: f.name, address: f.email }, ...notice(f, req) });
  } catch (e) {
    console.error('contact: team notice failed:', e.message);
    throw new HttpError(502, 'Sorry, we could not send your message. Please try again later.');
  }
  const toVisitor = await t.sendMail({ from, to: f.email, ...thankYou() })
    .catch((e) => { console.error('contact: thank-you email failed:', e.message); return {}; }); // the team has it
  if (toVisitor.message) console.log('contact (dry run, not sent):', JSON.parse(toVisitor.message).to);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
  try {
    await contact(req);
    return send(res, 200, { ok: true });
  } catch (e) {
    if (!e.status) console.error('contact:', e);
    return send(res, e.status || 500, { error: e.status ? e.message : 'Something went wrong. Please try again.' });
  }
};
