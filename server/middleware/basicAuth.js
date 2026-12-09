import { createHash, timingSafeEqual } from 'crypto';

const USER = process.env.BASIC_AUTH_USER;
const PASS = process.env.BASIC_AUTH_PASS;

// Fail closed: a missing .env entry must never leave the app unprotected.
if (!USER || !PASS) {
  console.error('BASIC_AUTH_USER and BASIC_AUTH_PASS must both be set in .env');
  process.exit(1);
}

// Hash both sides so timingSafeEqual always compares equal-length buffers.
const digest = (value) => createHash('sha256').update(value).digest();
const safeEqual = (a, b) => timingSafeEqual(digest(a), digest(b));

export default function basicAuth(req, res, next) {
  const [scheme, encoded] = (req.get('authorization') || '').split(' ');

  if (scheme?.toLowerCase() === 'basic' && encoded) {
    const decoded = Buffer.from(encoded, 'base64').toString('utf8');
    const sep = decoded.indexOf(':');
    if (sep !== -1) {
      // Compare both before deciding, so timing does not reveal which one was wrong.
      const userOk = safeEqual(decoded.slice(0, sep), USER);
      const passOk = safeEqual(decoded.slice(sep + 1), PASS);
      if (userOk && passOk) return next();
    }
  }

  res.set('WWW-Authenticate', 'Basic realm="Yoshino", charset="UTF-8"');
  res.status(401).send('Authentication required');
}
