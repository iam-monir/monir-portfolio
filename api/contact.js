// Vercel Serverless Function: POST /api/contact
// Sends the contact-form message to your inbox using the Resend API (https://resend.com).
// Required environment variables (Vercel > Project > Settings > Environment Variables):
//   RESEND_API_KEY  - your Resend API key
//   CONTACT_TO      - the inbox that receives messages (e.g. @gmailmonir245530.com)
//   CONTACT_FROM    - optional sender, default "Portfolio <onboarding@resend.dev>"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clean = (v, max) => String(v ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

  // Honeypot: real visitors never fill this hidden field.
  if (body.website) return res.status(200).json({ ok: true });

  const name = clean(body.name, 80);
  const email = clean(body.email, 120);
  const message = String(body.message ?? '').trim().slice(0, 2000);
  if (!name || !EMAIL_RE.test(email) || message.length < 10) {
    return res.status(400).json({ error: 'Please provide a valid name, email and message.' });
  }

  const { RESEND_API_KEY, CONTACT_TO, CONTACT_FROM } = process.env;
  if (!RESEND_API_KEY || !CONTACT_TO) {
    return res.status(500).json({ error: 'Email service is not configured.' });
  }

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: CONTACT_FROM || 'Portfolio <onboarding@resend.dev>',
        to: [CONTACT_TO],
        reply_to: email,
        subject: `Portfolio message from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`
      })
    });
    if (!r.ok) return res.status(502).json({ error: 'Could not send the email.' });
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(502).json({ error: 'Could not send the email.' });
  }
};
