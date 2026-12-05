import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { CharacterProfile } from '../types/chat';
import { ManasuLogo } from './ManasuLogo';

interface HomeScreenProps {
  profiles: CharacterProfile[];
  messageCounts: Record<string, number>;
  onSelectCharacter: (characterId: string) => void;
}

interface CharacterCardProps {
  profile: CharacterProfile;
  messageCount: number;
  onSelect: () => void;
}

function CharacterCard({ profile, messageCount, onSelect }: CharacterCardProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <article
      onClick={onSelect}
      className="group relative aspect-[3/4] w-full overflow-hidden rounded-3xl bg-[#15171E] border border-white/10 cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#E5894B]/40"
    >
      {/* Portrait Photo or Fallback */}
      {!imgError ? (
        <img
          src={profile.avatarSrc}
          alt={`${profile.name}, ${profile.age} from ${profile.city}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#3A2418] via-[#1C1E26] to-[#0D0E12] flex items-center justify-center"
        >
          <span className="font-display text-6xl font-bold text-[#F4C7A6]/30">
            {profile.name.charAt(0)}
          </span>
        </div>
      )}

      {/* Measured Contrast Scrim */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0D0E12] via-[#0D0E12]/70 via-45% to-transparent"
      />

      {/* Card Content Overlay */}
      <div className="relative z-10 h-full flex flex-col justify-end p-5 sm:p-6 gap-4">
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-bold text-white tracking-tight">
              {profile.name}, {profile.age}
            </h2>
            <span className="text-xs font-medium text-[#F4A676] shrink-0">
              {profile.city}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-zinc-200 line-clamp-2">
            {profile.tagline}
          </p>

          {messageCount > 0 && (
            <p className="text-xs text-zinc-400 pt-0.5 tabular-nums">
              {messageCount} {messageCount === 1 ? 'message' : 'messages'} saved
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          className="min-h-[44px] w-full rounded-xl bg-[#C45519] hover:bg-[#D66122] active:scale-[0.98] px-4 py-2.5 text-sm font-medium text-white inline-flex items-center justify-center gap-2 transition-all shadow-lg shadow-black/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5894B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D0E12]"
        >
          <span>{messageCount > 0 ? 'Continue Chat' : 'Chat Now'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </article>
  );
}

export function HomeScreen({
  profiles,
  messageCounts,
  onSelectCharacter,
}: HomeScreenProps) {
  return (
    <div className="min-h-dvh w-full bg-[#0D0E12] text-[#F2F2F5] flex flex-col">
      {/* Compact Sticky Top Bar (zero admin/settings buttons in User View) */}
      <header className="sticky top-0 z-20 h-14 border-b border-white/8 bg-[#12141A]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <ManasuLogo />
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              Manasu
            </span>
          </div>
        </div>
      </header>

      {/* Main Responsive Character Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-white text-balance">
            Choose Your Companion
          </h1>
          <p className="text-base sm:text-lg text-zinc-400">
            யாருடன் பேச விரும்புகிறீர்கள்?
          </p>
        </div>

        <section
          aria-label="Companion profiles"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 pb-8"
        >
          {profiles.map((profile) => (
            <CharacterCard
              key={profile.id}
              profile={profile}
              messageCount={messageCounts[profile.id] || 0}
              onSelect={() => onSelectCharacter(profile.id)}
            />
          ))}
        </section>
      </main>
    </div>
  );
}
