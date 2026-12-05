import { CharacterProfile } from '../types/chat';
import { CharacterAvatar } from './CharacterAvatar';

interface TypingIndicatorProps {
  character: CharacterProfile;
}

export function TypingIndicator({ character }: TypingIndicatorProps) {
  return (
    <div
      className="flex items-end gap-2.5 pr-12"
      role="status"
      aria-live="polite"
      aria-label={`${character.name} is typing`}
    >
      <CharacterAvatar
        name={character.name}
        src={character.avatarSrc}
        size="sm"
        className="mb-1"
      />
      <div className="flex items-center gap-3 rounded-2xl rounded-bl-sm bg-[#161820] border border-white/8 px-4 py-3">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="w-2 h-2 rounded-full bg-[#E5894B] typing-dot-1" />
          <span className="w-2 h-2 rounded-full bg-[#E5894B] typing-dot-2" />
          <span className="w-2 h-2 rounded-full bg-[#E5894B] typing-dot-3" />
        </div>
        <span className="text-xs text-zinc-400">{character.name} is typing...</span>
      </div>
    </div>
  );
}
