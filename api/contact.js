// Contact form → email (via Resend, https://resend.com).
//
// Environment variables in Vercel (Settings → Environment Variables):
//   RESEND_API_KEY  the API key from Resend (required)
//   CONTACT_TO      where the messages arrive, e.g. Ainara's email (required)
//   CONTACT_FROM    sender, e.g. "Savia Personas <web@saviapersonas.com>"
//                   (optional; until the domain is verified in Resend,
//                   leave it empty and "onboarding@resend.dev" is used)

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }

  let body = req.body || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const nombre = String(body.nombre || '').trim().slice(0, 100);
  const email = String(body.email || '').trim().slice(0, 200);
  const mensaje = String(body.mensaje || '').trim().slice(0, 5000);

  // Hidden field: real people leave it empty, spam bots fill it in.
  if (body.empresa_web) return res.status(200).json({ ok: true });

  if (!nombre || !mensaje || !EMAIL_RE.test(email)) {
    return res.status(400).json({ ok: false, error: 'invalid' });
  }

  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO;
  if (!key || !to) {
    console.error('contact: RESEND_API_KEY or CONTACT_TO is missing');
    return res.status(500).json({ ok: false, error: 'not_configured' });
  }

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM || 'Savia Personas <onboarding@resend.dev>',
      to: to.split(',').map((s) => s.trim()),
      reply_to: email,
      subject: `Nuevo contacto web: ${nombre}`,
      text: `Nombre: ${nombre}\nEmail: ${email}\n\n${mensaje}`,
      html: `<p><strong>Nombre:</strong> ${escape(nombre)}<br><strong>Email:</strong> ${escape(email)}</p><p>${escape(mensaje).replace(/\n/g, '<br>')}</p>`,
    }),
  });

  if (!r.ok) {
    console.error('contact: Resend error', r.status, await r.text());
    return res.status(502).json({ ok: false, error: 'send_failed' });
  }
  return res.status(200).json({ ok: true });
}
