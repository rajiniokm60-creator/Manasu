export type MessageRole = 'user' | 'assistant';

export type SpeechLanguage = 'ta-IN' | 'en-IN';

export interface CharacterProfile {
  id: string;
  name: string;
  age: number;
  city: string;
  tagline: string;
  avatarSrc: string;
  systemPrompt: string;
  starterPrompts: string[];
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: number;
}

export interface ChatSettings {
  apiKey: string;
  modelId: string;
  profiles: CharacterProfile[];
  speechLang: SpeechLanguage;
}

export interface ModelPreset {
  label: string;
  id: string;
}
