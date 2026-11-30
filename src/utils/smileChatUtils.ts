export interface RawChatHistoryItem {
  sender?: unknown;
  role?: unknown;
  text?: unknown;
}

export interface GeminiHistoryEntry {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface SmileModelAttempt {
  model: string;
  useSearch: boolean;
}

export interface ClassifiedGeminiError {
  httpStatus: number;
  clientMessage: string;
  retryable: boolean;
  skipModel: boolean;
}

const MAX_MESSAGE_CHARS = 4000;
const MAX_HISTORY_TURNS = 20;

export const SMILE_MODEL_ATTEMPTS: SmileModelAttempt[] = [
  { model: 'gemini-4-hydrogen', useSearch: true },
  { model: 'gemini-4-hydrogen', useSearch: false },
  { model: 'gemini-3.8-flash', useSearch: true },
  { model: 'gemini-3.8-flash', useSearch: false },
  { model: 'gemini-flash-latest', useSearch: false },
  { model: 'gemini-3.1-flash-lite', useSearch: false },
];

export function sanitizeChatMessage(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.slice(0, MAX_MESSAGE_CHARS);
}

export function isSafeHttpUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string') {
    return false;
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function buildGeminiChatHistory(rawHistory: unknown): GeminiHistoryEntry[] {
  if (!Array.isArray(rawHistory)) {
    return [];
  }

  const normalized: GeminiHistoryEntry[] = [];
  for (const item of rawHistory.slice(-MAX_HISTORY_TURNS)) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const candidate = item as RawChatHistoryItem;
    const text = sanitizeChatMessage(candidate.text);
    if (!text) {
      continue;
    }

    const rawRole = candidate.role ?? candidate.sender;
    const role: 'user' | 'model' | null =
      rawRole === 'user'
        ? 'user'
        : rawRole === 'assistant' || rawRole === 'model'
        ? 'model'
        : null;

    if (!role) {
      continue;
    }

    // Gemini chat history must start with a 'user' turn
    if (normalized.length === 0 && role !== 'user') {
      continue;
    }

    // Merge consecutive same-role turns so user/model always alternate cleanly
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === role) {
      prev.parts[0].text = `${prev.parts[0].text}\n\n${text}`.slice(0, MAX_MESSAGE_CHARS);
    } else {
      normalized.push({ role, parts: [{ text }] });
    }
  }

  return normalized;
}

export function extractSafeGroundingSources(groundingChunks: unknown): GroundingSource[] {
  if (!Array.isArray(groundingChunks)) {
    return [];
  }

  const sources: GroundingSource[] = [];
  const seenUris = new Set<string>();

  for (const chunk of groundingChunks) {
    if (!chunk || typeof chunk !== 'object') {
      continue;
    }
    const web = (chunk as { web?: { uri?: unknown; title?: unknown } }).web;
    if (!web || !isSafeHttpUrl(web.uri)) {
      continue;
    }
    const uri = web.uri.trim();
    if (seenUris.has(uri)) {
      continue;
    }
    seenUris.add(uri);

    let fallbackTitle = 'Source';
    try {
      fallbackTitle = new URL(uri).hostname.replace(/^www\./, '');
    } catch {
      fallbackTitle = 'Source';
    }

    const title =
      typeof web.title === 'string' && web.title.trim().length > 0
        ? web.title.trim().slice(0, 120)
        : fallbackTitle;

    sources.push({ title, uri });
  }

  return sources;
}

export function classifyGeminiError(err: unknown): ClassifiedGeminiError {
  const errObj = (err && typeof err === 'object' ? err : {}) as {
    status?: unknown;
    code?: unknown;
    message?: unknown;
    response?: { status?: unknown };
  };
  const statusNum = Number(errObj.status ?? errObj.code ?? errObj.response?.status ?? 0);
  const message =
    typeof errObj.message === 'string'
      ? errObj.message
      : typeof err === 'string'
      ? err
      : '';
  const upperMsg = message.toUpperCase();

  if (upperMsg.includes('API_KEY_INVALID') || upperMsg.includes('API KEY NOT VALID')) {
    return {
      httpStatus: 400,
      clientMessage: 'Gemini API key is invalid. Please check GEMINI_API_KEY in Settings > Secrets.',
      retryable: false,
      skipModel: true,
    };
  }

  if (statusNum === 401 || statusNum === 403 || upperMsg.includes('PERMISSION_DENIED')) {
    return {
      httpStatus: 403,
      clientMessage: 'Gemini API key lacks permission. Please check GEMINI_API_KEY in Settings > Secrets.',
      retryable: false,
      skipModel: true,
    };
  }

  if (statusNum === 429 || upperMsg.includes('RESOURCE_EXHAUSTED') || upperMsg.includes('QUOTA')) {
    return {
      httpStatus: 429,
      clientMessage: 'Gemini API quota or rate limit reached. Please try again in a moment.',
      retryable: true,
      skipModel: true,
    };
  }

  if (upperMsg.includes('TIMEOUT')) {
    return {
      httpStatus: 504,
      clientMessage: 'Request timed out. Please try again.',
      retryable: true,
      skipModel: true,
    };
  }

  if (statusNum === 404 || upperMsg.includes('NOT_FOUND') || upperMsg.includes('IS NOT FOUND')) {
    return {
      httpStatus: 502,
      clientMessage: 'Requested Gemini model is unavailable.',
      retryable: true,
      skipModel: true,
    };
  }

  return {
    httpStatus: 502,
    clientMessage: 'Unable to get a response from Gemini right now. Please try again.',
    retryable: true,
    skipModel: false,
  };
}
