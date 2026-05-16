import { checkRateLimit } from '../../lib/rateLimit';

// CORS headers applied to every response
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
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
      { error: 'Rate limit exceeded. Please wait a moment before trying again.' },
      429
    );
  }

  // Parse request body
  let body: { prompt?: string };
  try {
    body = await context.request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  const { prompt } = body;

  if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
    return jsonResponse({ error: 'prompt is required and must be a non-empty string' }, 400);
  }

  // Sanitize and validate prompt length
  const sanitizedPrompt = prompt.trim().slice(0, 500);

  // Construct Pollinations AI URL — free, no API key required
  // Returns image directly via URL, no need to proxy the image itself
  const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(sanitizedPrompt)}?width=512&height=512&nologo=true&model=flux`;

  return jsonResponse({ imageUrl });
}
