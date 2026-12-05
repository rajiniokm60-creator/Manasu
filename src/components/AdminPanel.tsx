import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  Mic,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import {
  CHARACTER_PROFILES,
  cloneDefaultProfiles,
  DEFAULT_MODEL_ID,
  FALLBACK_OPENROUTER_API_KEY,
  MODEL_PRESETS,
} from '../constants/defaults';
import { CharacterProfile, ChatSettings, SpeechLanguage } from '../types/chat';
import { CharacterAvatar } from './CharacterAvatar';
import { ManasuLogo } from './ManasuLogo';

interface AdminPanelProps {
  settings: ChatSettings;
  userModeUrl: string;
  messageCounts: Record<string, number>;
  onUpdateSettings: (nextSettings: ChatSettings) => void;
  onLaunchUserView: () => void;
  onClearAllChats: () => void;
}

export function AdminPanel({
  settings,
  userModeUrl,
  messageCounts,
  onUpdateSettings,
  onLaunchUserView,
  onClearAllChats,
}: AdminPanelProps) {
  const [selectedCharId, setSelectedCharId] = useState<string>(
    settings.profiles[0]?.id || CHARACTER_PROFILES[0].id
  );
  const [showKey, setShowKey] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const selectedProfile =
    settings.profiles.find((p) => p.id === selectedCharId) || settings.profiles[0];

  const totalMessages = Object.values(messageCounts).reduce((sum, n) => sum + n, 0);

  const updateField = <K extends keyof ChatSettings>(key: K, value: ChatSettings[K]) => {
    onUpdateSettings({
      ...settings,
      [key]: value,
    });
  };

  const updateProfile = (profileId: string, patch: Partial<CharacterProfile>) => {
    const nextProfiles = settings.profiles.map((profile) =>
      profile.id === profileId ? { ...profile, ...patch } : profile
    );
    updateField('profiles', nextProfiles);
  };

  const handleResetSelectedProfile = () => {
    const defaultMatch = CHARACTER_PROFILES.find((p) => p.id === selectedProfile.id);
    if (!defaultMatch) return;
    updateProfile(selectedProfile.id, {
      ...defaultMatch,
      starterPrompts: [...defaultMatch.starterPrompts],
    });
  };

  const handleResetAllProfiles = () => {
    updateField('profiles', cloneDefaultProfiles());
  };

  const handleCopyUserLink = async () => {
    const shareUrl =
      typeof window !== 'undefined'
        ? window.location.origin + window.location.pathname + '?mode=user'
        : userModeUrl;

    let copied = false;
    try {
      await navigator.clipboard.writeText(shareUrl);
      copied = true;
    } catch {
      try {
        const helper = document.createElement('textarea');
        helper.value = shareUrl;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        copied = document.execCommand('copy');
        document.body.removeChild(helper);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#0D0E12] text-[#F2F2F5] flex flex-col">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-20 h-14 border-b border-white/8 bg-[#12141A]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <ManasuLogo />
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              Manasu
            </span>
            <span className="text-zinc-600" aria-hidden="true">
              ·
            </span>
            <span className="text-sm font-medium text-zinc-400 truncate">
              Admin Panel
            </span>
          </div>

          <button
            type="button"
            onClick={onLaunchUserView}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#C45519] hover:bg-[#D66122] active:scale-[0.98] text-xs sm:text-sm font-medium text-white inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B]"
          >
            <span>Open User Panel</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white text-balance">
              Manasu — Admin Panel
            </h1>
            <p className="text-sm text-zinc-400">
              Configure your OpenRouter key, model, voice preferences, and character profiles. All changes save automatically to browser storage.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Launch, API, Model, Voice */}
          <div className="lg:col-span-5 space-y-6">
            {/* Launch & Share Card */}
            <section className="rounded-2xl bg-[#15171E] border border-white/10 p-5 space-y-4">
              <div className="space-y-1">
                <h2 className="font-display text-base font-semibold text-white">
                  User Testing & Launch
                </h2>
                <p className="text-xs leading-relaxed text-zinc-400">
                  User View is one-way: API keys, model IDs, and system prompts are completely hidden with no path back to this Admin Panel.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onLaunchUserView}
                  className="min-h-[46px] w-full rounded-xl bg-[#C45519] hover:bg-[#D66122] active:scale-[0.98] px-4 py-3 text-sm font-medium text-white inline-flex items-center justify-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B]"
                >
                  <span>Launch User View</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={handleCopyUserLink}
                  className="min-h-[46px] w-full rounded-xl bg-[#1D202A] hover:bg-[#262A36] active:scale-[0.98] border border-white/10 px-4 py-3 text-sm font-medium text-zinc-100 inline-flex items-center justify-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B]"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-emerald-400">User Link Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-[#E5894B] shrink-0" />
                      <span>Copy User Link</span>
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-1.5 pt-1">
                <span className="block text-xs font-medium text-zinc-300">
                  Direct User Mode URL
                </span>
                <input
                  type="text"
                  readOnly
                  value={userModeUrl}
                  aria-label="Direct User Mode URL"
                  onClick={(e) => e.currentTarget.select()}
                  className="w-full min-h-[40px] rounded-xl bg-[#0D0E12] border border-white/10 px-3 py-2 text-xs font-mono text-zinc-300 focus:outline-none focus:border-[#E5894B]"
                />
              </div>
            </section>

            {/* OpenRouter API & Model Card */}
            <section className="rounded-2xl bg-[#15171E] border border-white/10 p-5 space-y-5">
              <h2 className="font-display text-base font-semibold text-white">
                OpenRouter Connection
              </h2>

              <div className="space-y-2">
                <label htmlFor="admin-api-key" className="block text-xs font-medium text-zinc-300">
                  OpenRouter API Key
                </label>
                <div className="relative flex items-center">
                  <input
                    id="admin-api-key"
                    type={showKey ? 'text' : 'password'}
                    value={settings.apiKey}
                    onChange={(e) => updateField('apiKey', e.target.value)}
                    placeholder="sk-or-v1-..."
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full min-h-[44px] rounded-xl bg-[#0D0E12] border border-white/10 pl-3.5 pr-12 py-2.5 text-sm font-mono text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5894B] focus:ring-1 focus:ring-[#E5894B] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((prev) => !prev)}
                    aria-label={showKey ? 'Hide API key' : 'Show API key'}
                    className="absolute right-1 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B]"
                  >
                    {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {settings.apiKey.trim() ? (
                  <p className="text-xs text-emerald-400/90">
                    Using custom key saved in localStorage on this device.
                  </p>
                ) : FALLBACK_OPENROUTER_API_KEY ? (
                  <p className="text-xs text-emerald-400/90">
                    Using shared fallback API key from environment/config. Enter a key above to override on this device.
                  </p>
                ) : (
                  <p className="text-xs text-amber-300/90">
                    Enter a key above for this device, or configure VITE_OPENROUTER_API_KEY / FALLBACK_OPENROUTER_API_KEY before publishing for shared ?mode=user testing.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label htmlFor="admin-model-id" className="block text-xs font-medium text-zinc-300">
                  Model ID
                </label>
                <input
                  id="admin-model-id"
                  type="text"
                  value={settings.modelId}
                  onChange={(e) => updateField('modelId', e.target.value)}
                  onBlur={(e) => {
                    if (!e.target.value.trim()) {
                      updateField('modelId', DEFAULT_MODEL_ID);
                    }
                  }}
                  placeholder={DEFAULT_MODEL_ID}
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full min-h-[44px] rounded-xl bg-[#0D0E12] border border-white/10 px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#E5894B] focus:ring-1 focus:ring-[#E5894B] transition-colors"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {MODEL_PRESETS.map((preset) => {
                    const isActive = settings.modelId.trim() === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => updateField('modelId', preset.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B] ${
                          isActive
                            ? 'bg-[#C45519] text-white'
                            : 'bg-[#1D202A] text-zinc-300 hover:bg-[#262A36] hover:text-white border border-white/8'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Voice Input Settings Card */}
            <section className="rounded-2xl bg-[#15171E] border border-white/10 p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Mic className="w-4 h-4 text-[#E5894B] shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-sm font-medium text-zinc-200">
                      Speech Input Language
                    </span>
                    <span className="block text-xs text-zinc-500 mt-0.5">
                      Default mic recognition locale in User View
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0D0E12] border border-white/8 shrink-0">
                  {(['ta-IN', 'en-IN'] as SpeechLanguage[]).map((langCode) => (
                    <button
                      key={langCode}
                      type="button"
                      onClick={() => updateField('speechLang', langCode)}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B] ${
                        settings.speechLang === langCode
                          ? 'bg-[#C45519] text-white'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {langCode === 'ta-IN' ? 'ta-IN · Tamil' : 'en-IN · English'}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Saved History Maintenance */}
            {totalMessages > 0 && (
              <section className="rounded-2xl bg-[#15171E] border border-white/10 p-5 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-medium text-white">Saved Chat Histories</h2>
                  <p className="text-xs text-zinc-400 tabular-nums mt-0.5">
                    {totalMessages} {totalMessages === 1 ? 'message' : 'messages'} across all characters
                  </p>
                </div>

                {confirmClearAll ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllChats();
                        setConfirmClearAll(false);
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-medium text-white transition-colors"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#1D202A] text-xs font-medium text-zinc-300 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-xs font-medium text-red-300 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear All Chats</span>
                  </button>
                )}
              </section>
            )}
          </div>

          {/* Right Column: Editable 6 Character Profiles */}
          <section className="lg:col-span-7 rounded-2xl bg-[#15171E] border border-white/10 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Character Profiles ({settings.profiles.length})
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Select a companion to edit her bio, avatar, and System Prompt
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetAllProfiles}
                className="min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/5 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset All Profiles</span>
              </button>
            </div>

            {/* Character Selector Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {settings.profiles.map((profile) => {
                const isSelected = profile.id === selectedProfile.id;
                const count = messageCounts[profile.id] || 0;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => setSelectedCharId(profile.id)}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B] ${
                      isSelected
                        ? 'bg-[#C45519]/20 border-[#E5894B]/60 text-white'
                        : 'bg-[#0D0E12] border-white/8 text-zinc-300 hover:bg-[#1D202A]'
                    }`}
                  >
                    <CharacterAvatar
                      name={profile.name}
                      src={profile.avatarSrc}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <span className="block text-xs font-semibold truncate">
                        {profile.name}
                      </span>
                      <span className="block text-[11px] text-zinc-400 truncate tabular-nums">
                        {profile.city}
                        {count > 0 ? ` · ${count}` : ''}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Character Form */}
            {selectedProfile && (
              <div className="pt-4 border-t border-white/8 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <CharacterAvatar
                      name={selectedProfile.name}
                      src={selectedProfile.avatarSrc}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-semibold text-white truncate">
                        {selectedProfile.name}, {selectedProfile.age}
                      </h3>
                      <p className="text-xs text-[#F4A676] truncate">
                        {selectedProfile.city}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetSelectedProfile}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#1D202A] hover:bg-[#262A36] border border-white/8 text-xs font-medium text-zinc-300 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset {selectedProfile.name}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="char-name" className="block text-xs font-medium text-zinc-300">
                      Name
                    </label>
                    <input
                      id="char-name"
                      type="text"
                      value={selectedProfile.name}
                      onChange={(e) =>
                        updateProfile(selectedProfile.id, { name: e.target.value })
                      }
                      className="w-full min-h-[42px] rounded-xl bg-[#0D0E12] border border-white/10 px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E5894B] focus:ring-1 focus:ring-[#E5894B]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="char-age" className="block text-xs font-medium text-zinc-300">
                      Age
                    </label>
                    <input
                      id="char-age"
                      type="number"
                      min={18}
                      max={99}
                      value={selectedProfile.age}
                      onChange={(e) => {
                        const nextAge = Number.parseInt(e.target.value, 10);
                        updateProfile(selectedProfile.id, {
                          age: Number.isFinite(nextAge) ? nextAge : 18,
                        });
                      }}
                      className="w-full min-h-[42px] rounded-xl bg-[#0D0E12] border border-white/10 px-3 py-2 text-sm text-white tabular-nums focus:outline-none focus:border-[#E5894B] focus:ring-1 focus:ring-[#E5894B]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="char-city" className="block text-xs font-medium text-zinc-300">
                      City
                    </label>
                    <input
                      id="char-city"
                      type="text"
                      value={selectedProfile.city}
                      onChange={(e) =>
                        updateProfile(selectedProfile.id, { city: e.target.value })
                      }
                      className="w-full min-h-[42px] rounded-xl bg-[#0D0E12] border border-white/10 px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E5894B] focus:ring-1 focus:ring-[#E5894B]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="char-tagline" className="block text-xs font-medium text-zinc-300">
                    Vibe Tagline
                  </label>
                  <input
                    id="char-tagline"
                    type="text"
                    value={selectedProfile.tagline}
                    onChange={(e) =>
                      updateProfile(selectedProfile.id, { tagline: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl bg-[#0D0E12] border border-white/10 px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E5894B] focus:ring-1 focus:ring-[#E5894B]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="char-avatar" className="block text-xs font-medium text-zinc-300">
                    Avatar Image Path / URL
                  </label>
                  <input
                    id="char-avatar"
                    type="text"
                    value={selectedProfile.avatarSrc}
                    onChange={(e) =>
                      updateProfile(selectedProfile.id, { avatarSrc: e.target.value })
                    }
                    spellCheck={false}
                    className="w-full min-h-[42px] rounded-xl bg-[#0D0E12] border border-white/10 px-3 py-2 text-xs font-mono text-zinc-200 focus:outline-none focus:border-[#E5894B] focus:ring-1 focus:ring-[#E5894B]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="char-prompt" className="block text-xs font-medium text-zinc-300">
                    System Prompt
                  </label>
                  <textarea
                    id="char-prompt"
                    rows={6}
                    value={selectedProfile.systemPrompt}
                    onChange={(e) =>
                      updateProfile(selectedProfile.id, { systemPrompt: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#0D0E12] border border-white/10 px-3.5 py-3 text-sm leading-relaxed text-zinc-100 focus:outline-none focus:border-[#E5894B] focus:ring-1 focus:ring-[#E5894B] resize-y min-h-[140px]"
                  />
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Confirmation Toast for Copy User Link */}
      {copiedLink && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 flex items-center justify-center sm:justify-start gap-2 rounded-xl bg-[#181B23] border border-emerald-500/40 px-4 py-3 text-sm font-medium text-emerald-300 shadow-2xl"
        >
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>User Link Copied!</span>
        </div>
      )}
    </div>
  );
}
