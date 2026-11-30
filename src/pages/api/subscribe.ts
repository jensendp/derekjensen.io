export const prerender = false;

import type { APIRoute } from 'astro';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const BREVO_API = 'https://api.brevo.com/v3';
const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const ALLOWED_HOSTNAMES = ['derekjensen.io', 'www.derekjensen.io', 'localhost'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const limiters = new Map<string, Ratelimit>();

function getRatelimit(prefix: string, limit: number, window: `${number} ${'s' | 'm' | 'h' | 'd'}`): Ratelimit | null {
  const url = import.meta.env.UPSTASH_REDIS_REST_URL;
  const token = import.meta.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  let limiter = limiters.get(prefix);
  if (!limiter) {
    limiter = new Ratelimit({
      redis: new Redis({ url, token }),
      limiter: Ratelimit.slidingWindow(limit, window),
      prefix,
    });
    limiters.set(prefix, limiter);
  }
  return limiter;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Server-side Turnstile check. Fails closed: any error or missing config rejects the request. */
async function verifyTurnstile(token: string, secret: string, ip: string): Promise<boolean> {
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

export const POST: APIRoute = async ({ request }) => {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
    request.headers.get('cf-connecting-ip') ??
    '';

  const json = await request.json().catch(() => null);
  if (!json || typeof json !== 'object') {
    return Response.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const { email: rawEmail, firstName: rawFirstName, turnstileToken, website } = json as Record<string, unknown>;

  // Honeypot: real visitors never see or fill this field. Pretend it worked so bots don't adapt.
  if (typeof website === 'string' && website.trim() !== '') {
    return Response.json({ success: true });
  }

  const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  const firstName =
    typeof rawFirstName === 'string' && rawFirstName.trim() && rawFirstName.trim().length <= 50
      ? rawFirstName.trim()
      : '';

  // Bot check (fails closed: if the secret is missing we refuse rather than accept unchecked signups).
  const turnstileSecret = import.meta.env.TURNSTILE_SECRET_KEY;
  if (!turnstileSecret) {
    console.error('TURNSTILE_SECRET_KEY is not set; rejecting subscribe request.');
    return Response.json({ error: 'Signups are temporarily unavailable. Please try again later.' }, { status: 503 });
  }
  if (typeof turnstileToken !== 'string' || !turnstileToken || turnstileToken.length > 2048) {
    return Response.json({ error: 'Please complete the verification and try again.' }, { status: 400 });
  }
  if (!(await verifyTurnstile(turnstileToken, turnstileSecret, ip))) {
    return Response.json({ error: 'Verification failed. Please refresh the page and try again.' }, { status: 400 });
  }

  // Rate limits: per IP, and per address (stops one inbox being hit repeatedly). If Upstash is
  // configured but errors, fail closed; if it is not configured at all, log and rely on Turnstile.
  const ipLimiter = getRatelimit('subscribe', 5, '1 h');
  const emailLimiter = getRatelimit('subscribe-email', 2, '1 d');
  if (!ipLimiter || !emailLimiter) {
    console.warn('Upstash rate limiting is not configured for /api/subscribe.');
  } else {
    try {
      const byIp = await ipLimiter.limit(ip || '0.0.0.0');
      if (!byIp.success) {
        return Response.json(
          { error: 'Rate limit reached. Please try again later.' },
          { status: 429, headers: { 'Retry-After': '3600' } }
        );
      }
      const byEmail = await emailLimiter.limit(email);
      if (!byEmail.success) {
        // Quietly succeed: do not reveal whether an address was already submitted.
        return Response.json({ success: true });
      }
    } catch (err) {
      console.error('Rate limiter unavailable, rejecting subscribe request:', err);
      return Response.json({ error: 'Signups are temporarily unavailable. Please try again later.' }, { status: 503 });
    }
  }

  const apiKey = import.meta.env.BREVO_API_KEY;
  const senderEmail = import.meta.env.BREVO_SENDER_EMAIL;
  const listId = import.meta.env.BREVO_LIST_ID ? Number(import.meta.env.BREVO_LIST_ID) : null;

  if (!apiKey || !senderEmail) {
    return Response.json({ error: 'Service not configured.' }, { status: 500 });
  }

  const headers = {
    'api-key': apiKey,
    'Content-Type': 'application/json',
  };

  // Add contact to Brevo
  const contactBody: Record<string, unknown> = {
    email,
    attributes: firstName ? { FIRSTNAME: firstName } : {},
    updateEnabled: true,
  };
  if (listId) contactBody.listIds = [listId];

  const contactRes = await fetch(`${BREVO_API}/contacts`, {
    method: 'POST',
    headers,
    body: JSON.stringify(contactBody),
  });

  if (!contactRes.ok && contactRes.status !== 204) {
    return Response.json({ error: 'Could not subscribe. Please try again.' }, { status: 500 });
  }

  // The welcome email stays OFF until SUBSCRIBE_WELCOME_EMAIL=true is set in Vercel. It was paused
  // on 2026-11-30 after scripts abused this endpoint; set the flag once Turnstile is confirmed working.
  if (import.meta.env.SUBSCRIBE_WELCOME_EMAIL === 'true') {
    const safeFirstName = escapeHtml(firstName);
    const greeting = safeFirstName ? `Hey ${safeFirstName},` : 'Hey,';
    const textGreeting = firstName ? `Hey ${firstName},` : 'Hey,';

    const htmlContent = `
<p>${greeting}</p>
<p>Here's your link: <a href="https://derekjensen.io/tools/prompt-builder"><strong>derekjensen.io/tools/prompt-builder</strong></a></p>
<p>Describe your idea, answer 3 quick questions, and you'll get:</p>
<ul>
  <li>A project brief (problem, solution, who it's for)</li>
  <li>A kickoff prompt ready to paste into Claude</li>
  <li>A planning prompt that breaks your build into steps</li>
</ul>
<p>It takes about 60 seconds. I use this exact process every time I start something new.</p>
<hr />
<p>I'm Derek. I build real products with AI and share everything about how I do it — the tools, the prompts, the mistakes, and the wins.</p>
<p>Most of what I put out is free. Not as a teaser — because I genuinely think the more you can build, the better.</p>
<p>You'll hear from me when I have something worth sharing. No filler.</p>
<p>If you ever have a question or want to show me what you're building, just reply to this email. I read everything.</p>
<p>— Derek</p>`;

    const textContent = `${textGreeting}

Here's your link: https://derekjensen.io/tools/prompt-builder

Describe your idea, answer 3 quick questions, and you'll get:
- A project brief (problem, solution, who it's for)
- A kickoff prompt ready to paste into Claude
- A planning prompt that breaks your build into steps

It takes about 60 seconds. I use this exact process every time I start something new.

---

I'm Derek. I build real products with AI and share everything about how I do it — the tools, the prompts, the mistakes, and the wins.

Most of what I put out is free. Not as a teaser — because I genuinely think the more you can build, the better.

You'll hear from me when I have something worth sharing. No filler.

If you ever have a question or want to show me what you're building, just reply to this email. I read everything.

— Derek`;

    await fetch(`${BREVO_API}/smtp/email`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        to: [{ email, name: firstName || email }],
        sender: { name: 'Derek Jensen', email: senderEmail },
        replyTo: { email: senderEmail },
        subject: "Here's your free AI Prompt Builder",
        htmlContent,
        textContent,
      }),
    });
  }

  return Response.json({ success: true });
};
