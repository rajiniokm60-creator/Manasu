import { resolveEffectiveApiKey } from '../constants/defaults';
import { ChatMessage, ChatSettings } from '../types/chat';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MAX_HISTORY_MESSAGES = 30;

interface OpenRouterResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  error?: {
    message?: string;
    code?: number | string;
  };
}

export async function sendChatCompletion(
  history: ChatMessage[],
  settings: ChatSettings,
  systemPrompt: string,
  signal?: AbortSignal
): Promise<string> {
  const apiKey = resolveEffectiveApiKey(settings.apiKey);
  const modelId = settings.modelId.trim();
  const cleanSystemPrompt = systemPrompt.trim();

  if (!apiKey) {
    throw new Error('Please add your OpenRouter API key in Settings before sending a message.');
  }

  if (!modelId) {
    throw new Error('Please enter a valid Model ID in Settings.');
  }

  const recentHistory = history.slice(-MAX_HISTORY_MESSAGES).map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));

  const messages = [
    ...(cleanSystemPrompt ? [{ role: 'system' as const, content: cleanSystemPrompt }] : []),
    ...recentHistory,
  ];

  const response = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : '',
      'X-Title': 'Manasu',
    },
    body: JSON.stringify({
      model: modelId,
      messages,
      temperature: 0.85,
    }),
    signal,
  });

  let data: OpenRouterResponse | null = null;
  try {
    data = (await response.json()) as OpenRouterResponse;
  } catch {
    // Non-JSON response fallback
  }

  if (!response.ok) {
    const apiMessage = data?.error?.message;
    if (response.status === 401) {
      throw new Error(apiMessage || 'Invalid OpenRouter API key. Check your key in Settings.');
    }
    if (response.status === 402) {
      throw new Error(apiMessage || 'Insufficient OpenRouter credits for this model.');
    }
    if (response.status === 429) {
      throw new Error(apiMessage || 'Rate limit reached on OpenRouter. Please try again shortly.');
    }
    throw new Error(apiMessage || `OpenRouter request failed (${response.status}).`);
  }

  const reply = data?.choices?.[0]?.message?.content?.trim();
  if (!reply) {
    throw new Error('The model returned an empty response. Try sending again or switching models.');
  }

  return reply;
}
