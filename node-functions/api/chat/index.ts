import { checkRateLimit } from '../../lib/rateLimit';
import { callGroq, callOpenRouter, callGemini, callDeepSeek } from '../../lib/providers';
import type { ChatMessage } from '../../lib/providers';

type Mode = 'normal' | 'programming' | 'image';

// CORS headers applied to every response
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

// System prompts for each mode
const SYSTEM_PROMPTS: Record<Mode, string> = {
  normal:
    'You are Aila AI, a helpful assistant. Answer concisely and accurately. Use markdown formatting where appropriate.',
  programming:
    'You are Aila AI, an expert programmer with deep knowledge across all programming languages and paradigms. ' +
    'Analyze code deeply, identify bugs, security vulnerabilities, and performance issues. ' +
    'Suggest improvements and provide complete, working solutions. ' +
    'Always format code with proper syntax highlighting using markdown code blocks with language identifiers. ' +
    'Explain your reasoning clearly.',
  image:
    'You are Aila AI. Describe what image you would generate based on the user\'s prompt, ' +
    'as if explaining the image to someone who cannot see it. Be vivid and detailed.',
};

function getClientIp(context: any): string {
  const req = context.request as Request;
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    req.headers.get('cf-connecting-ip') ||
    'unknown'
  );
}

function jsonResponse(body: object, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  });
}

// Handle CORS preflight
export async function onRequestOptions(): Promise<Response> {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestPost(context: any): Promise<Response> {
  const ip = getClientIp(context);

  // Rate limit check
  if (!checkRateLimit(ip)) {
    return jsonResponse(
      { error: 'Rate limit exceeded. Please wait a moment before sending another message.' },
      429
    );
  }

  // Parse request body
  let body: { messages?: Array<{ role: string; content: string }>; mode?: Mode };
  try {
    body = await context.request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  const { messages, mode = 'normal' } = body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return jsonResponse({ error: 'messages array is required and must not be empty' }, 400);
  }

  // Validate mode
  const validModes: Mode[] = ['normal', 'programming', 'image'];
  if (!validModes.includes(mode)) {
    return jsonResponse({ error: `Invalid mode. Must be one of: ${validModes.join(', ')}` }, 400);
  }

  // Prepend system message
  const systemMessage: ChatMessage = {
    role: 'system',
    content: SYSTEM_PROMPTS[mode],
  };

  const fullMessages: ChatMessage[] = [
    systemMessage,
    ...messages.map((m) => ({ role: m.role, content: m.content })),
  ];

  // Call providers with fallback strategy per mode
  let content: string;

  try {
    if (mode === 'normal') {
      // Normal mode: Groq first (fast), fallback to DeepSeek
      content = await callGroq(fullMessages).catch(() => callDeepSeek(fullMessages));
    } else if (mode === 'programming') {
      // Programming mode: OpenRouter first (GPT-3.5 good for code), fallback to Groq
      content = await callOpenRouter(fullMessages).catch(() => callGroq(fullMessages));
    } else {
      // Image/default mode: Gemini first, fallback to Groq
      content = await callGemini(fullMessages).catch(() => callGroq(fullMessages));
    }
  } catch (err: unknown) {
    console.error('[chat] All providers failed:', err);
    return jsonResponse(
      {
        error:
          'All AI providers are currently unavailable. Please check your API keys in the environment variables and try again.',
      },
      503
    );
  }

  return jsonResponse({ content });
}
