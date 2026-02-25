import { NextRequest, NextResponse } from 'next/server';

// ── Simple in-memory rate limiter (resets when server restarts) ─────────────
// For production, swap with Upstash Redis for persistence across serverless instances
const rateMap = new Map<string, { count: number; resetAt: number }>();

const RATE_LIMIT = 30;           // requests per window per IP
const RATE_WINDOW_MS = 60 * 60 * 1000; // 1 hour window

function checkRateLimit(ip: string): { ok: boolean; remaining: number } {
    const now = Date.now();
    const entry = rateMap.get(ip);

    if (!entry || now > entry.resetAt) {
        rateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
        return { ok: true, remaining: RATE_LIMIT - 1 };
    }

    if (entry.count >= RATE_LIMIT) {
        return { ok: false, remaining: 0 };
    }

    entry.count++;
    return { ok: true, remaining: RATE_LIMIT - entry.count };
}

// ── System prompt ────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are an expert Technical Resume Writer for Computer Science roles. Enhance the following rough draft into a highly professional, ATS-optimized resume bullet point or summary paragraph.

STRICT RULES:
1. If it is a bullet point, start with a strong past-tense action verb (e.g., Architected, Engineered, Developed, Optimized, Automated).
2. Focus on impact and quantifiable results wherever possible.
3. Preserve ALL mentioned technologies, tools, and proper nouns exactly.
4. Keep the output concise: one or two sentences maximum for bullets, 3-5 sentences for summaries.
5. Return ONLY the final enhanced text. No quotes. No explanation. No preamble.`;

// ── Groq API call ────────────────────────────────────────────────────────────
async function callGroq(text: string): Promise<string> {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error('GROQ_API_KEY not configured');

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: 'llama-3.1-8b-instant', // 14,400 req/day on free tier
            messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                { role: 'user', content: `INPUT: ${text}` },
            ],
            temperature: 0.7,
            max_tokens: 300,
        }),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({})) as { error?: { message?: string } };
        throw new Error(err?.error?.message || `Groq API error ${res.status}`);
    }

    const data = await res.json() as {
        choices?: { message?: { content?: string } }[]
    };
    const result = data?.choices?.[0]?.message?.content;
    if (!result) throw new Error('Empty response from Groq');
    return result.trim();
}

// ── Route handler ─────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
    // Get client IP for rate limiting
    const ip =
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        req.headers.get('x-real-ip') ||
        'unknown';

    // Rate limit check
    const { ok, remaining } = checkRateLimit(ip);
    if (!ok) {
        return NextResponse.json(
            { error: 'Rate limit exceeded. Please wait an hour before trying again.' },
            {
                status: 429,
                headers: { 'X-RateLimit-Remaining': '0' },
            }
        );
    }

    // Parse body
    let text = '';
    try {
        const body = await req.json() as { text?: string };
        text = body.text?.trim() || '';
    } catch {
        return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    if (!text) {
        return NextResponse.json({ error: 'text is required' }, { status: 400 });
    }

    if (text.length > 2000) {
        return NextResponse.json({ error: 'Text too long (max 2000 chars)' }, { status: 400 });
    }

    // Call Groq
    try {
        const enhanced = await callGroq(text);
        return NextResponse.json(
            { enhanced },
            { headers: { 'X-RateLimit-Remaining': String(remaining) } }
        );
    } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        console.error('[enhance] Groq error:', msg);

        // If Groq key not configured, return a clear error so client can fall back
        if (msg.includes('GROQ_API_KEY not configured')) {
            return NextResponse.json({ error: 'SERVER_NO_KEY' }, { status: 503 });
        }

        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
