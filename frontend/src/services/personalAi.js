const ORIGIN = 'https://manuelalvarez.dev';
const BASE = 'https://personal-ai-gateway.manuelalvarezdianez.workers.dev/v1';
export const PERSONAL_MODEL = 'deepseek/deepseek-v4.1-flash-1214';
export const PERSONAL_SETUP = 'https://manuelalvarez.dev/MSB/apps/personal-ai/';
const SESSION_KEY = 'msb.personal.ai.session.v1';

function getSession() {
    try {
        if (globalThis.location?.origin !== ORIGIN) return '';
        return globalThis.localStorage?.getItem(SESSION_KEY)?.trim() || '';
    } catch {
        return '';
    }
}

export function hasPersonalAiSession() {
    return Boolean(getSession());
}

export const personalAiError = 'DeepSeek personal no está disponible. Comprueba tu conexión o renueva el acceso personal. No se ha recurrido a otra IA.';

export async function personalChat(messages, temperature = 0.7, maxTokens = 3000) {
    const session = getSession();
    if (!session) throw new Error(personalAiError);
    const headers = { Authorization: `Bearer ${session}` };
    const options = { headers, cache: 'no-store', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer' };

    // Authenticate before transmitting the prompt. No inference during validation.
    try {
        const modelsResponse = await fetch(BASE + '/models', options);
        if (!modelsResponse.ok) throw new Error(personalAiError);
        const catalog = await modelsResponse.json();
        if (!Array.isArray(catalog.data) || !catalog.data.some(model => model.id === PERSONAL_MODEL)) {
            throw new Error(personalAiError);
        }
        // Revocation/disconnection in another tab must stop the request.
        if (getSession() !== session) throw new Error(personalAiError);
        const response = await fetch(BASE + '/chat/completions', {
            ...options,
            method: 'POST',
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: PERSONAL_MODEL, messages, temperature, max_tokens: maxTokens, stream: false })
        });
        if (!response.ok) throw new Error(personalAiError);
        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;
        if (typeof content !== 'string' || !content.trim()) throw new Error(personalAiError);
        return { response: content };
    } catch {
        // Never log tokens or prompts, or silently retry through a different provider.
        throw new Error(personalAiError);
    }
}
