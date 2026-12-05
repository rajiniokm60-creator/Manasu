import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { CharacterProfile, ChatMessage } from '../types/chat';
import { CharacterAvatar } from './CharacterAvatar';

interface MessageBubbleProps {
  message: ChatMessage;
  character: CharacterProfile;
}

function formatMessageTime(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

export function MessageBubble({ message, character }: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (isUser) {
    return (
      <div className="flex flex-col items-end gap-1.5 pl-10 sm:pl-16">
        <div className="rounded-2xl rounded-br-sm bg-[#C45519] px-4 py-3 text-[15px] leading-relaxed text-white shadow-sm whitespace-pre-wrap break-words">
          {message.content}
        </div>
        <div className="flex items-center gap-2 px-1 text-[11px] text-zinc-500 tabular-nums">
          <span>You</span>
          <span aria-hidden="true">·</span>
          <time dateTime={new Date(message.timestamp).toISOString()}>
            {formatMessageTime(message.timestamp)}
          </time>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex items-end gap-2.5 pr-6 sm:pr-14">
      <CharacterAvatar
        name={character.name}
        src={character.avatarSrc}
        size="sm"
        className="mb-6"
      />
      <div className="flex flex-col items-start gap-1.5 min-w-0">
        <div className="rounded-2xl rounded-bl-sm bg-[#161820] border border-white/8 px-4 py-3 text-[15px] leading-relaxed text-zinc-100 whitespace-pre-wrap break-words">
          {message.content}
        </div>
        <div className="flex flex-wrap items-center gap-2 px-1 text-[11px] text-zinc-500 tabular-nums">
          <span className="text-zinc-400 font-medium">{character.name}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={new Date(message.timestamp).toISOString()}>
            {formatMessageTime(message.timestamp)}
          </time>

          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? 'Copied message' : 'Copy message'}
            className="inline-flex items-center gap-1 min-h-[32px] px-2 py-1 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B]"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
