import {
  AlertCircle,
  ArrowLeft,
  ArrowUp,
  Mic,
  MicOff,
  RotateCcw,
  Square,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { CharacterAvatar } from './components/CharacterAvatar';
import { HomeScreen } from './components/HomeScreen';
import { MessageBubble } from './components/MessageBubble';
import { TypingIndicator } from './components/TypingIndicator';
import { getCharacterById, resolveEffectiveApiKey } from './constants/defaults';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { sendChatCompletion } from './services/openrouter';
import { ChatMessage, ChatSettings } from './types/chat';
import {
  clearAllCharacterMessages,
  loadCharacterMessageCounts,
  loadCharacterMessages,
  loadSettings,
  saveCharacterMessages,
  saveSettings,
} from './utils/storage';

type ViewMode = 'admin' | 'user';

function isUserModeUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash.trim().toLowerCase();
  return params.get('mode') === 'user' || hash === '#user' || hash.startsWith('#user?');
}

function getInitialViewMode(): ViewMode {
  return isUserModeUrl() ? 'user' : 'admin';
}

function getUserModeUrl(): string {
  if (typeof window === 'undefined') return '?mode=user';
  return window.location.origin + window.location.pathname + '?mode=user';
}

function createMessageId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>(() => getInitialViewMode());
  const [activeCharacterId, setActiveCharacterId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [settings, setSettings] = useState<ChatSettings>(() => loadSettings());
  const [messageCounts, setMessageCounts] = useState<Record<string, number>>(() =>
    loadCharacterMessageCounts(loadSettings().profiles)
  );
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const activeCharacter = activeCharacterId
    ? getCharacterById(settings.profiles, activeCharacterId) ?? null
    : null;

  const handleSpeechTranscript = useCallback((transcript: string) => {
    setInput(transcript);
  }, []);

  const {
    isSupported: isSpeechRecognitionSupported,
    isListening,
    speechError,
    startListening,
    stopListening,
    clearSpeechError,
  } = useSpeechRecognition({
    lang: settings.speechLang || 'ta-IN',
    onTranscript: handleSpeechTranscript,
  });

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleStorage = () => {
      const latest = loadSettings();
      setSettings(latest);
      setMessageCounts(loadCharacterMessageCounts(latest.profiles));
    };
    const handleHashOrRoute = () => {
      if (isUserModeUrl()) {
        setViewMode('user');
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('hashchange', handleHashOrRoute);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('hashchange', handleHashOrRoute);
    };
  }, []);

  useEffect(() => {
    if (!activeCharacterId) return;
    saveCharacterMessages(activeCharacterId, messages);
    setMessageCounts((prev) => ({
      ...prev,
      [activeCharacterId]: messages.length,
    }));
  }, [activeCharacterId, messages]);

  useEffect(() => {
    if (!activeCharacterId) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeCharacterId, messages, isTyping, errorMessage]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [input]);

  const handleLaunchUserView = () => {
    saveSettings(settings);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', getUserModeUrl());
    }
    setMessageCounts(loadCharacterMessageCounts(settings.profiles));
    setActiveCharacterId(null);
    setViewMode('user');
  };

  const handleClearAllChatsFromAdmin = () => {
    clearAllCharacterMessages(settings.profiles);
    setMessages([]);
    setMessageCounts(loadCharacterMessageCounts(settings.profiles));
  };

  const handleSelectCharacter = (characterId: string) => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    if (isListening) stopListening();

    const loaded = loadCharacterMessages(characterId);
    setActiveCharacterId(characterId);
    setMessages(loaded);
    setInput('');
    setIsTyping(false);
    setErrorMessage(null);
    clearSpeechError();
  };

  const handleBackToHome = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    if (isListening) stopListening();

    setIsTyping(false);
    setErrorMessage(null);
    clearSpeechError();
    setMessageCounts(loadCharacterMessageCounts(settings.profiles));
    setActiveCharacterId(null);
  };

  const requestAssistantReply = async (
    characterId: string,
    conversation: ChatMessage[]
  ) => {
    const character = getCharacterById(settings.profiles, characterId);
    if (!character) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsTyping(true);
    setErrorMessage(null);

    try {
      const replyText = await sendChatCompletion(
        conversation,
        settings,
        character.systemPrompt,
        controller.signal
      );

      if (controller.signal.aborted) return;

      const assistantMessage: ChatMessage = {
        id: createMessageId(),
        role: 'assistant',
        content: replyText,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const hasEffectiveKey = resolveEffectiveApiKey(settings.apiKey).length > 0;
      setErrorMessage(
        hasEffectiveKey
          ? 'Could not reach the companion right now. Please try again.'
          : 'Chat service is not configured yet.'
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsTyping(false);
      }
    }
  };

  const handleSendText = async (rawText: string) => {
    if (!activeCharacter) return;
    const trimmed = rawText.trim();
    if (!trimmed || isTyping) return;

    if (isListening) {
      stopListening();
    }

    if (!resolveEffectiveApiKey(settings.apiKey)) {
      setErrorMessage('Chat service is not configured yet.');
      return;
    }

    const userMessage: ChatMessage = {
      id: createMessageId(),
      role: 'user',
      content: trimmed,
      timestamp: Date.now(),
    };

    const nextConversation = [...messages, userMessage];
    setMessages(nextConversation);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    await requestAssistantReply(activeCharacter.id, nextConversation);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void handleSendText(input);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void handleSendText(input);
    }
  };

  const handleStopGenerating = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsTyping(false);
  };

  const handleRetry = () => {
    if (!activeCharacter || messages.length === 0 || isTyping) return;
    void requestAssistantReply(activeCharacter.id, messages);
  };

  const handleToggleMic = () => {
    if (isListening) {
      stopListening();
      return;
    }
    startListening(input);
  };

  // Default Landing Route: Admin Panel
  if (viewMode === 'admin') {
    return (
      <AdminPanel
        settings={settings}
        userModeUrl={getUserModeUrl()}
        messageCounts={messageCounts}
        onUpdateSettings={setSettings}
        onLaunchUserView={handleLaunchUserView}
        onClearAllChats={handleClearAllChatsFromAdmin}
      />
    );
  }

  // User View: 6-Profile Selection Home Screen (zero back navigation to Admin)
  if (!activeCharacter) {
    return (
      <HomeScreen
        profiles={settings.profiles}
        messageCounts={messageCounts}
        onSelectCharacter={handleSelectCharacter}
      />
    );
  }

  // User View: Dedicated Chat Screen (clean header + minimal voice/text bottom bar)
  return (
    <div className="h-dvh w-full flex bg-[#0D0E12] text-[#F2F2F5] overflow-hidden">
      {/* Desktop Character Sidebar (zero admin/model/settings controls) */}
      <aside className="hidden lg:flex lg:w-80 xl:w-[340px] shrink-0 flex-col justify-between border-r border-white/8 bg-[#12141A] p-6 overflow-y-auto chat-scroll">
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleBackToHome}
              className="min-h-[40px] -ml-2 px-2.5 py-1.5 rounded-xl text-sm font-medium text-zinc-300 hover:text-white hover:bg-white/5 inline-flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Companions</span>
            </button>
            <span className="text-xs text-zinc-500 tabular-nums">
              {messages.length} {messages.length === 1 ? 'message' : 'messages'}
            </span>
          </div>

          <div className="rounded-2xl bg-[#161820] border border-white/8 p-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <CharacterAvatar
                name={activeCharacter.name}
                src={activeCharacter.avatarSrc}
                size="lg"
              />
              <div className="min-w-0">
                <h1 className="font-display text-lg font-semibold text-white truncate">
                  {activeCharacter.name}, {activeCharacter.age}
                </h1>
                <p className="text-xs text-[#F4A676] mt-0.5 truncate">
                  {activeCharacter.city}
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-zinc-300">
              {activeCharacter.tagline}
            </p>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-xs font-medium text-zinc-400">Conversation Starters</h2>
            <div className="space-y-2">
              {activeCharacter.starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isTyping}
                  onClick={() => void handleSendText(prompt)}
                  className="w-full text-left rounded-xl bg-[#161820] hover:bg-[#1D202A] border border-white/8 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-300 hover:text-white transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B]"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Chat Column */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Clean Sticky Top Header: Back arrow + Character Name & City/Tagline + Close (X) */}
        <header className="h-14 shrink-0 border-b border-white/8 bg-[#12141A]/90 backdrop-blur-md px-2 sm:px-6 flex items-center justify-between gap-2 z-20">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={handleBackToHome}
              aria-label="Back to profile selection"
              title="Back"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-300 hover:text-white hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B]"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <CharacterAvatar
              name={activeCharacter.name}
              src={activeCharacter.avatarSrc}
              size="md"
              className="lg:hidden"
            />
            <div className="min-w-0">
              <div className="font-display text-base font-semibold text-white truncate">
                {activeCharacter.name}, {activeCharacter.age}
              </div>
              <p className="text-xs text-zinc-400 truncate max-w-[210px] sm:max-w-md">
                {activeCharacter.city} • {activeCharacter.tagline}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleBackToHome}
            aria-label="Close chat"
            title="Close chat"
            className="min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-xl text-zinc-300 hover:text-white hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B]"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Scrollable Chat History */}
        <main className="flex-1 overflow-y-auto chat-scroll px-3 sm:px-6 py-5">
          <div className="max-w-3xl mx-auto flex flex-col gap-5 min-h-full">
            {messages.length === 0 ? (
              <div className="my-auto py-8 flex flex-col items-center text-center max-w-md mx-auto space-y-6">
                <CharacterAvatar
                  name={activeCharacter.name}
                  src={activeCharacter.avatarSrc}
                  size="lg"
                />
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#F4A676]">Manasu</p>
                  <h2 className="font-display text-xl sm:text-2xl font-semibold text-white text-balance">
                    Chat with {activeCharacter.name}
                  </h2>
                  <p className="text-sm leading-relaxed text-zinc-400">
                    {activeCharacter.city} • {activeCharacter.tagline}
                  </p>
                </div>

                <div className="w-full space-y-2 pt-1">
                  {activeCharacter.starterPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isTyping}
                      onClick={() => void handleSendText(prompt)}
                      className="w-full min-h-[44px] text-left rounded-2xl bg-[#161820] hover:bg-[#1D202A] border border-white/8 px-4 py-3 text-sm text-zinc-200 hover:text-white transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B]"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg) => (
                  <MessageBubble
                    key={msg.id}
                    message={msg}
                    character={activeCharacter}
                  />
                ))}
                {isTyping && <TypingIndicator character={activeCharacter} />}
              </>
            )}

            {/* Inline Error Banner (zero admin/API details) */}
            {errorMessage && (
              <div
                role="alert"
                className="rounded-2xl bg-red-950/40 border border-red-500/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 text-sm text-red-200">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C45519] hover:bg-[#D66122] text-xs font-medium text-white transition-colors whitespace-nowrap self-end sm:self-auto"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Retry</span>
                  </button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} className="h-1 shrink-0" />
          </div>
        </main>

        {/* Minimal Sticky Bottom Composer: Text Input + Microphone + Send */}
        <footer className="shrink-0 border-t border-white/8 bg-[#12141A] px-3 sm:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="max-w-3xl mx-auto space-y-2">
            {speechError && (
              <div
                role="status"
                className="flex items-center justify-between gap-2 rounded-xl bg-amber-950/40 border border-amber-500/30 px-3 py-2 text-xs text-amber-200"
              >
                <span>{speechError}</span>
                <button
                  type="button"
                  onClick={clearSpeechError}
                  aria-label="Dismiss voice notice"
                  className="p-1 text-amber-300 hover:text-white rounded"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="flex items-end gap-2"
            >
              <div
                className={`flex-1 min-w-0 rounded-2xl bg-[#181B23] border transition-colors px-3.5 py-2 flex items-center ${
                  isListening
                    ? 'border-[#E5894B] ring-1 ring-[#E5894B]'
                    : 'border-white/10 focus-within:border-[#E5894B] focus-within:ring-1 focus-within:ring-[#E5894B]'
                }`}
              >
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    isListening
                      ? 'Listening...'
                      : `Message ${activeCharacter.name}...`
                  }
                  aria-label={`Message ${activeCharacter.name}`}
                  className="w-full max-h-[140px] bg-transparent text-[15px] leading-relaxed text-white placeholder:text-zinc-500 resize-none focus:outline-none"
                />
              </div>

              {/* Microphone Voice Input Button */}
              <button
                type="button"
                onClick={handleToggleMic}
                disabled={isTyping}
                aria-label={
                  isListening
                    ? 'Stop voice recording'
                    : isSpeechRecognitionSupported
                      ? 'Start voice input'
                      : 'Voice input unavailable in this browser'
                }
                title={
                  isListening
                    ? 'Stop recording'
                    : isSpeechRecognitionSupported
                      ? 'Speak to type'
                      : 'Voice input unsupported in this browser'
                }
                className={`min-h-[44px] min-w-[44px] h-[44px] w-[44px] shrink-0 flex items-center justify-center rounded-2xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B] disabled:opacity-50 ${
                  isListening
                    ? 'bg-red-600 hover:bg-red-500 border-red-400/60 text-white'
                    : 'bg-[#181B23] hover:bg-[#232734] border-white/10 text-zinc-200 hover:text-white'
                }`}
              >
                {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              {isTyping ? (
                <button
                  type="button"
                  onClick={handleStopGenerating}
                  aria-label="Stop response"
                  title="Stop response"
                  className="min-h-[44px] min-w-[44px] h-[44px] w-[44px] shrink-0 flex items-center justify-center rounded-2xl bg-[#262A36] hover:bg-[#323746] text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B]"
                >
                  <Square className="w-4 h-4 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label="Send message"
                  title="Send message"
                  className="min-h-[44px] min-w-[44px] h-[44px] w-[44px] shrink-0 flex items-center justify-center rounded-2xl bg-[#C45519] hover:bg-[#D66122] active:scale-[0.96] disabled:bg-[#1D202A] disabled:text-zinc-600 text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B]"
                >
                  <ArrowUp className="w-5 h-5" />
                </button>
              )}
            </form>
          </div>
        </footer>
      </div>
    </div>
  );
}
