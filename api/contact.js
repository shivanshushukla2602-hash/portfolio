const { createHmac, randomBytes, randomUUID, timingSafeEqual } = require('node:crypto');
const { resolveMx, resolve4, resolve6 } = require('node:dns/promises');

const inbox = 'shivanshushukla2602@gmail.com';
const ttl = 10 * 60 * 1000;
const buckets = new Map();
const used = new Map();

// Best-effort per-instance abuse limits. Verification works across instances.
function allow(key, limit, duration = ttl) {
  const now = Date.now();
  for (const [id, bucket] of buckets) if (bucket.until <= now) buckets.delete(id);
  for (const [id, until] of used) if (until <= now) used.delete(id);
  const bucket = buckets.get(key) || { count:0, until:now + duration };
  if (bucket.count >= limit) return false;
  bucket.count++;
  buckets.set(key, bucket);
  return true;
}

function validEmail(email) {
  const [local, domain, ...extra] = email.split('@');
  return !extra.length && !!domain && email.length <= 254 && local.length <= 64 &&
    /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/.test(local) &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(domain);
}

async function acceptsMail(domain) {
  try {
    const records = await resolveMx(domain);
    if (records.length) return records.some(r => r.exchange && r.exchange !== '.');
  } catch (error) {
    if (error.code === 'ENOTFOUND') return false;
    if (error.code !== 'ENODATA') throw error;
  }
  // A domain without an MX may accept mail at its own IP address.
  const addresses = await Promise.allSettled([resolve4(domain), resolve6(domain)]);
  if (addresses.some(r => r.value?.length)) return true;
  const failure = addresses.find(r => r.reason && !['ENOTFOUND','ENODATA'].includes(r.reason.code));
  if (failure) throw failure.reason;
  return false;
}

function mailer() {
  const { BREVO_API_KEY, RESEND_API_KEY, PORTFOLIO_MAIL_FROM } = process.env;
  const brevo = Boolean(BREVO_API_KEY);
  if (!brevo && !(RESEND_API_KEY && PORTFOLIO_MAIL_FROM)) return null;
  const secret = BREVO_API_KEY || RESEND_API_KEY;
  return {
    sign(fields) {
      return createHmac('sha256', secret).update('portfolio-contact-v1\n')
        .update(JSON.stringify(fields)).digest();
    },
    async send(to, subject, text, id, replyTo) {
      const url = brevo ? 'https://api.brevo.com/v3/smtp/email' : 'https://api.resend.com/emails';
      const auth = brevo ? { 'api-key':secret } :
        { Authorization:'Bearer '+secret, 'Idempotency-Key':id };
      const payload = brevo ? {
        sender:{ name:'Shivanshu Shukla', email:inbox }, to:[{ email:to }],
        subject, textContent:text, headers:{ IdempotencyKey:id },
        replyTo:replyTo ? { email:replyTo } : undefined
      } : { from:PORTFOLIO_MAIL_FROM, to:[to], subject, text, reply_to:replyTo };
      const response = await fetch(url, {
        method:'POST', headers:{ ...auth, 'Content-Type':'application/json' },
        body:JSON.stringify(payload), signal:AbortSignal.timeout(10000)
      });
      const result = await response.json();
      if (!response.ok || !(brevo ? result.messageId : result.id)) throw Error('Mail unavailable');
    }
  };
}

module.exports = async function contact(req, res) {
  res.setHeader('Cache-Control','no-store');
  const fail = (status,error) => res.status(status).json({ error });
  const busy = () => fail(429,'Too many attempts. Please wait a few minutes and try again.');
  if (req.method !== 'POST') {
    res.setHeader('Allow','POST');
    return fail(405,'Use the contact form.');
  }
  if (req.headers['sec-fetch-site'] === 'cross-site') return fail(403,'Use the contact form.');
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return fail(415,'Expected JSON.');
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body) || body.website) return fail(400,'Invalid submission.');
  const read = key => typeof body[key] === 'string' ? body[key].trim() : '';
  const email = read('email'), subject = read('subject'), message = read('message');
  if (!validEmail(email)) return fail(400,'Enter a valid email address.');
  if (!message || message.length > 3000 || subject.length > 120 || /[\r\n]/.test(subject)) {
    return fail(400,'Check the subject and message.');
  }
  if (!['request','verify','send'].includes(body.action)) return fail(400,'Verify your email first.');
  const service = mailer();
  if (!service) return res.status(503).json({
    code:'MAIL_NOT_CONFIGURED', error:'Email verification is not set up yet. Your draft is still here.'
  });
  const ip = req.headers['x-vercel-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
  const draft = [email, subject, message];
  if (body.action === 'request') {
    if (!allow('request:'+ip, 6) || !allow('site', 60)) return busy();
    try {
      if (!await acceptsMail(email.split('@')[1])) return fail(400,'This domain cannot receive email. Check the address.');
    } catch {
      return fail(503,'Could not check the email domain. Try again shortly.');
    }
    if (!allow('wait:'+email.toLowerCase(),1,60000) || !allow('inbox:'+email.toLowerCase(),3)) return busy();
    const id = randomUUID(), expires = Date.now()+ttl;
    const code = randomBytes(5).toString('hex').toUpperCase();
    const proof = service.sign(['verify',id,expires,...draft,code]).toString('hex');
    try {
      await service.send(email,'Verify your email for Shivanshu’s portfolio',
        'Your verification code is '+code+'.\n\nEnter it in the portfolio within 10 minutes to send your message. If you did not request this, ignore this email.',randomUUID());
      return res.status(200).json({ challenge:{ id,expires,proof } });
    } catch {
      return fail(502,'Could not send the verification code. Check your address and try again later.');
    }
  }

  // A verification challenge cannot be used as permission to send.
  const verifying = body.action === 'verify';
  const { id,expires,proof } = (verifying ? body.challenge : body.authorization) || {};
  if (typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id) ||
      typeof proof !== 'string' || !/^[a-f0-9]{64}$/.test(proof) ||
      !Number.isSafeInteger(expires) || expires <= Date.now() || expires > Date.now()+ttl) {
    return fail(410,'Request a new verification code.');
  }
  if (!allow('verify:'+ip,30)) return busy();
  if (used.has(id)) return fail(409,'This verification has already been used.');
  const signature = Buffer.from(proof,'hex');
  if (verifying) {
    if (!allow('challenge:'+id,6)) return fail(410,'Too many attempts. Request a new code.');
    const code = read('code').toUpperCase();
    const expected = service.sign(['verify',id,expires,...draft,code]);
    if (!/^[A-F0-9]{10}$/.test(code) || !timingSafeEqual(expected,signature)) {
      return fail(403,'The code does not match this draft. Check the code or request another one.');
    }
    // Restrict permission to this inbox, address, draft and original expiry.
    const grant = service.sign(['send',id,expires,inbox,...draft]).toString('hex');
    return res.status(200).json({authorization:{id,expires,proof:grant}});
  }

  const expected = service.sign(['send',id,expires,inbox,...draft]);
  if (!timingSafeEqual(expected,signature)) return fail(403,'Verify this draft before sending.');
  used.set(id,expires);
  try {
    await service.send(inbox,subject || 'Message from your portfolio','From: '+email+'\n\n'+message,id,email);
    return res.status(200).json({ok:true});
  } catch {
    used.delete(id);
    return fail(502,'Delivery could not be confirmed. Your draft is still here.');
  }
};
