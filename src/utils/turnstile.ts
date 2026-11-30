const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const ALLOWED_HOSTNAMES = ['derekjensen.io', 'www.derekjensen.io', 'localhost'];

/**
 * Server-side Turnstile check. Fails closed: any network error, non-OK response, failed
 * verification, or unexpected hostname returns false.
 */
export async function verifyTurnstile(token: string, secret: string, ip: string): Promise<boolean> {
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set('remoteip', ip);
    const res = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean; hostname?: string };
    if (!data.success) return false;
    return !data.hostname || ALLOWED_HOSTNAMES.includes(data.hostname);
  } catch (err) {
    console.error('Turnstile verification failed:', err);
    return false;
  }
}
