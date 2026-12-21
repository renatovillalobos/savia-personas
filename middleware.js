// Protects the development version (dev.saviapersonas.com and Vercel previews)
// with a username/password prompt. The live site is never blocked.
//
// Password: Vercel → Settings → Environment Variables → DEV_PASSWORD (Preview).
// Any username works; only the password is checked.
// If DEV_PASSWORD is missing, nobody can get in (fails closed).

export const config = { matcher: '/:path*' };

const LIVE_HOSTS = ['saviapersonas.com', 'www.saviapersonas.com'];

export default function middleware(request) {
  const host = new URL(request.url).hostname;
  if (process.env.VERCEL_ENV === 'production' || LIVE_HOSTS.includes(host)) {
    return; // live site: open to everyone
  }

  const password = process.env.DEV_PASSWORD;
  if (!password) {
    return new Response('Acceso restringido.', { status: 503 });
  }

  const auth = request.headers.get('authorization') || '';
  if (auth.startsWith('Basic ')) {
    try {
      const decoded = atob(auth.slice(6));
      const given = decoded.slice(decoded.indexOf(':') + 1);
      if (given === password) return; // correct: show the site
    } catch (e) {
      // bad header: fall through to the prompt
    }
  }

  return new Response('Acceso restringido.', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Savia Personas (dev)", charset="UTF-8"',
      'X-Robots-Tag': 'noindex',
    },
  });
}
