// AI Enhancement utility — 4-tier fallback:
// 1. Our server-side /api/enhance (Groq, free 14k req/day) — works for everyone
// 2. Chrome Built-in AI (window.ai) — Chrome with flag enabled
// 3. User's own Gemini API key (stored in localStorage) — BYOK fallback
// 4. Local rule-based enhancer — always works, offline, basic

const SYSTEM_PROMPT_CLIENT = `You are an expert Technical Resume Writer for Computer Science roles. Enhance the following rough draft into a highly professional, ATS-optimized bullet point. STRICT RULES: 1. Start with a strong past-tense action verb. 2. Focus on impact and results. 3. Preserve all mentioned technologies. 4. Keep it one or two sentences. 5. Return ONLY the final enhanced text.`;

// ── Types ─────────────────────────────────────────────────────────────────────
declare global {
    interface Window {
        ai?: {
            languageModel?: {
                capabilities: () => Promise<{ available: string }>;
                create: (opts: object) => Promise<{ prompt: (text: string) => Promise<string> }>;
            };
        };
    }
}

// ── 1. Server-side API route (Groq) ──────────────────────────────────────────
async function tryServerEnhance(text: string): Promise<string | null> {
    try {
        const res = await fetch('/api/enhance', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        });

        if (res.status === 429) {
            throw new Error('RATE_LIMITED');
        }

        if (!res.ok) {
            const body = await res.json().catch(() => ({})) as { error?: string };
            if (body.error === 'SERVER_NO_KEY') return null; // Fall through to BYOK
            throw new Error(body.error || `Server error ${res.status}`);
        }

        const data = await res.json() as { enhanced?: string };
        return data.enhanced?.trim() || null;
    } catch (err) {
        if (err instanceof Error && err.message === 'RATE_LIMITED') throw err;
        // Network error or server not configured — fall through silently
        return null;
    }
}

// ── 2. Chrome Built-in AI ─────────────────────────────────────────────────────
async function tryWindowAI(text: string): Promise<string | null> {
    try {
        const ai = (window as Window).ai;
        if (!ai?.languageModel) return null;
        const caps = await ai.languageModel.capabilities();
        if (caps.available === 'no') return null;
        const session = await ai.languageModel.create({ systemPrompt: SYSTEM_PROMPT_CLIENT });
        const result = await session.prompt(`INPUT: ${text}`);
        return result.trim();
    } catch {
        return null;
    }
}

// ── 3. Gemini REST API (BYOK) ─────────────────────────────────────────────────
async function tryGemini(text: string, apiKey: string): Promise<string> {
    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: `${SYSTEM_PROMPT_CLIENT}\n\nINPUT: ${text}` }] }],
                generationConfig: { temperature: 0.7, maxOutputTokens: 256 },
            }),
        }
    );

    if (!res.ok) {
        const err = await res.json().catch(() => ({})) as { error?: { message?: string } };
        throw new Error(err?.error?.message || `API error ${res.status}`);
    }

    const data = await res.json() as {
        candidates?: { content?: { parts?: { text?: string }[] } }[]
    };
    const result = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!result) throw new Error('Empty response from Gemini');
    return result.trim();
}

// ── 4. Local rule-based fallback ──────────────────────────────────────────────
const ACTION_VERBS = [
    'Architected', 'Engineered', 'Developed', 'Implemented', 'Designed',
    'Built', 'Deployed', 'Optimized', 'Integrated', 'Automated',
    'Streamlined', 'Delivered', 'Launched', 'Crafted', 'Established',
];

function localEnhance(text: string): string {
    let t = text.trim();
    if (!t) return t;
    t = t.charAt(0).toUpperCase() + t.slice(1);

    const FILLER = /^(I (worked on|built|created|made|did|developed)|worked on|created|made|responsible for|helped|assisted)\s+/i;
    const hasActionVerb = /^[A-Z][a-z]+ed\b/.test(t);

    if (!hasActionVerb || FILLER.test(t)) {
        let stripped = t.replace(FILLER, '');
        stripped = stripped.charAt(0).toLowerCase() + stripped.slice(1);
        const verb = ACTION_VERBS[Math.floor(Math.random() * ACTION_VERBS.length)];
        t = `${verb} ${stripped}`;
    }

    if (!/[.!?]$/.test(t)) t = t + '.';
    return t;
}

// ── Main export ───────────────────────────────────────────────────────────────
export async function enhanceText(
    text: string,
    apiKey?: string,
    useLocalFallback = false
): Promise<string> {
    if (!text.trim()) return text;

    // 1. Try our server (Groq) — works for all users automatically
    const serverResult = await tryServerEnhance(text);
    if (serverResult) return serverResult;

    // 2. Chrome Built-in AI
    const windowAIResult = await tryWindowAI(text);
    if (windowAIResult) return windowAIResult;

    // 3. User BYOK Gemini key
    const key = apiKey || localStorage.getItem('ai_api_key') || '';
    if (key) return tryGemini(text, key);

    // 4. Local fallback (no API needed)
    if (useLocalFallback) return localEnhance(text);

    // Nothing available — ask for key
    throw new Error('NO_API_KEY');
}

export function hasStoredApiKey(): boolean {
    try { return !!localStorage.getItem('ai_api_key'); } catch { return false; }
}

export function isWindowAIAvailable(): boolean {
    try { return !!(window as Window).ai?.languageModel; } catch { return false; }
}
