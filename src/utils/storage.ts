import {
  CHARACTER_PROFILES,
  cloneDefaultProfiles,
  DEFAULT_SETTINGS,
} from '../constants/defaults';
import { CharacterProfile, ChatMessage, ChatSettings } from '../types/chat';

const LEGACY_MESSAGES_KEY = 'katha_chat_messages_v1';
const LEGACY_MESSAGES_KEY_PREFIX = 'katha_chat_messages_v2_';
const LEGACY_SETTINGS_KEY = 'katha_chat_settings_v1';

const MESSAGES_KEY_PREFIX = 'manasu_chat_messages_v1_';
const SETTINGS_KEY = 'manasu_chat_settings_v1';

function getMessagesKey(characterId: string): string {
  return `${MESSAGES_KEY_PREFIX}${characterId}`;
}

function parseMessageList(raw: string | null): ChatMessage[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ChatMessage =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.content === 'string' &&
        typeof item.timestamp === 'number'
    );
  } catch {
    return [];
  }
}

export function loadCharacterMessages(characterId: string): ChatMessage[] {
  try {
    const key = getMessagesKey(characterId);
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      return parseMessageList(raw);
    }

    const legacyV2Raw = localStorage.getItem(`${LEGACY_MESSAGES_KEY_PREFIX}${characterId}`);
    if (legacyV2Raw) {
      const migratedV2 = parseMessageList(legacyV2Raw);
      if (migratedV2.length > 0) {
        localStorage.setItem(key, JSON.stringify(migratedV2));
        return migratedV2;
      }
    }

    if (characterId === 'ananya') {
      const legacyRaw = localStorage.getItem(LEGACY_MESSAGES_KEY);
      if (legacyRaw) {
        const migrated = parseMessageList(legacyRaw);
        if (migrated.length > 0) {
          localStorage.setItem(key, JSON.stringify(migrated));
          return migrated;
        }
      }
    }

    return [];
  } catch {
    return [];
  }
}

export function saveCharacterMessages(characterId: string, messages: ChatMessage[]): void {
  try {
    localStorage.setItem(getMessagesKey(characterId), JSON.stringify(messages));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearCharacterMessages(characterId: string): void {
  try {
    localStorage.removeItem(getMessagesKey(characterId));
    localStorage.removeItem(`${LEGACY_MESSAGES_KEY_PREFIX}${characterId}`);
    if (characterId === 'ananya') {
      localStorage.removeItem(LEGACY_MESSAGES_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function clearAllCharacterMessages(profiles: CharacterProfile[]): void {
  for (const profile of profiles) {
    clearCharacterMessages(profile.id);
  }
}

export function loadCharacterMessageCounts(
  profiles: CharacterProfile[] = CHARACTER_PROFILES
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const profile of profiles) {
    counts[profile.id] = loadCharacterMessages(profile.id).length;
  }
  return counts;
}

export function loadSettings(): ChatSettings {
  const defaultProfiles = cloneDefaultProfiles();

  try {
    let raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      const legacyRaw = localStorage.getItem(LEGACY_SETTINGS_KEY);
      if (legacyRaw) {
        raw = legacyRaw;
        localStorage.setItem(SETTINGS_KEY, legacyRaw);
      }
    }
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);

    const legacyPrompts =
      parsed?.characterPrompts && typeof parsed.characterPrompts === 'object'
        ? (parsed.characterPrompts as Record<string, unknown>)
        : {};

    const savedProfilesArray = Array.isArray(parsed?.profiles)
      ? (parsed.profiles as Array<Partial<CharacterProfile>>)
      : [];

    const mergedProfiles: CharacterProfile[] = defaultProfiles.map((base) => {
      const saved = savedProfilesArray.find((p) => p && p.id === base.id);
      const legacyPrompt = legacyPrompts[base.id];

      const ageValue =
        typeof saved?.age === 'number' && Number.isFinite(saved.age) && saved.age > 0
          ? saved.age
          : base.age;

      return {
        id: base.id,
        name:
          typeof saved?.name === 'string' && saved.name.trim()
            ? saved.name
            : base.name,
        age: ageValue,
        city:
          typeof saved?.city === 'string' && saved.city.trim()
            ? saved.city
            : base.city,
        tagline:
          typeof saved?.tagline === 'string' && saved.tagline.trim()
            ? saved.tagline
            : base.tagline,
        avatarSrc:
          typeof saved?.avatarSrc === 'string' && saved.avatarSrc.trim()
            ? saved.avatarSrc
            : base.avatarSrc,
        systemPrompt:
          typeof saved?.systemPrompt === 'string' && saved.systemPrompt.trim()
            ? saved.systemPrompt
            : typeof legacyPrompt === 'string' && legacyPrompt.trim()
              ? legacyPrompt
              : base.systemPrompt,
        starterPrompts:
          Array.isArray(saved?.starterPrompts) && saved.starterPrompts.length > 0
            ? saved.starterPrompts.filter((s): s is string => typeof s === 'string')
            : [...base.starterPrompts],
      };
    });

    return {
      apiKey: typeof parsed?.apiKey === 'string' ? parsed.apiKey : DEFAULT_SETTINGS.apiKey,
      modelId:
        typeof parsed?.modelId === 'string' && parsed.modelId.trim()
          ? parsed.modelId
          : DEFAULT_SETTINGS.modelId,
      profiles: mergedProfiles,
      speechLang:
        parsed?.speechLang === 'ta-IN' || parsed?.speechLang === 'en-IN'
          ? parsed.speechLang
          : DEFAULT_SETTINGS.speechLang,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: ChatSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
