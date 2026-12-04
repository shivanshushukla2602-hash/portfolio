const inbox = 'shivanshushukla2602@gmail.com';
const attempts = new Map();
const windowMs = 10 * 60 * 1000;

function reserveAttempt(request) {
  const now = Date.now();
  const ip = request.headers['x-vercel-forwarded-for'] || request.socket?.remoteAddress || 'unknown';
  for (const [key, bucket] of attempts) {
    if (bucket.until <= now) attempts.delete(key);
  }
  const client = attempts.get(ip) || { used:0, until:now + windowMs };
  const total = attempts.get('site') || { used:0, until:now + windowMs };
  if (client.used >= 5 || total.used >= 30) return false;
  attempts.set(ip, { ...client, used:client.used + 1 });
  attempts.set('site', { ...total, used:total.used + 1 });
  return true;
}

module.exports = async function contact(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  const reply = (status, body) => response.status(status).json(body);
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return reply(405, { error:'Use the email composer to send a message.' });
  }
  if (request.headers['sec-fetch-site'] === 'cross-site') {
    return reply(403, { error:'Open the composer on the portfolio to send a message.' });
  }
  if (!/^application\/json(?:;|$)/i.test(request.headers['content-type'] || '')) {
    return reply(415, { error:'Expected a JSON message.' });
  }

  let body;
  try {
    body = request.body;
  } catch {
    return reply(400, { error:'The message could not be read.' });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return reply(400, { error:'The message could not be read.' });
  }

  const clean = field => typeof body[field] === 'string' ? body[field].trim() : '';
  const email = clean('email'), subject = clean('subject'), message = clean('message'), id = clean('id');
  const validAddress = /^[^\s@<>,;:]+@[^\s@<>,;:]+\.[^\s@<>,;:]+$/.test(email);
  if (clean('website')) return reply(400, { error:'The message could not be submitted.' });
  if (!validAddress || email.length > 254 || subject.length > 120 || /[\r\n]/.test(subject) ||
      !message || message.length > 3000 || !/^[a-z0-9-]{16,64}$/i.test(id)) {
    return reply(400, { error:'Check your reply email, subject, and message.' });
  }

  const { RESEND_API_KEY, PORTFOLIO_MAIL_FROM } = process.env;
  if (!RESEND_API_KEY || !PORTFOLIO_MAIL_FROM) {
    return reply(503, { error:'Email delivery is unavailable. Your draft is still here.' });
  }
  if (!reserveAttempt(request)) {
    return reply(429, { error:'Too many attempts. Please wait before trying again.' });
  }

  try {
    const result = await fetch('https://api.resend.com/emails', {
      method:'POST',
      headers:{
        Authorization:'Bearer ' + RESEND_API_KEY,
        'Content-Type':'application/json',
        'Idempotency-Key':'portfolio-contact/' + id
      },
      body:JSON.stringify({
        from:PORTFOLIO_MAIL_FROM,
        to:[inbox],
        reply_to:email,
        subject:subject || 'Message from your portfolio',
        text:message
      }),
      signal:AbortSignal.timeout(10000)
    });
    if (result.ok && (await result.json()).id) return reply(200, { ok:true });
  } catch {
    // Retain the draft in the browser when the email service is unreachable.
  }
  return reply(502, { error:'The email service could not confirm sending. Please try again.' });
};
