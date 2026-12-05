import { useEffect, useState } from 'react';

interface CharacterAvatarProps {
  name: string;
  src: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CharacterAvatarProps['size']>, string> = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-16 h-16 text-xl',
};

export function CharacterAvatar({
  name,
  src,
  size = 'md',
  className = '',
}: CharacterAvatarProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-[#3A2418] to-[#1D1F28] border border-white/10 flex items-center justify-center font-display font-semibold text-[#F4C7A6] select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      {!hasError ? (
        <img
          src={src}
          alt={`${name} portrait`}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <span aria-hidden="true">{name.charAt(0)}</span>
      )}
    </div>
  );
}
