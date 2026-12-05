import { useId } from 'react';

export function ManasuLogo() {
  const gradientId = useId();

  return (
    <span
      aria-hidden="true"
      className="w-7 h-7 shrink-0 rounded-lg bg-[#181A22] border border-white/10 flex items-center justify-center shadow-sm"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="block"
      >
        <defs>
          <linearGradient id={gradientId} x1="3" y1="4" x2="21" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF8A5B" />
            <stop offset="55%" stopColor="#F05D5E" />
            <stop offset="100%" stopColor="#E04D7D" />
          </linearGradient>
        </defs>
        <path
          d="M12 20.25C12 20.25 4.25 15.1 4.25 9.4C4.25 6.85 6.2 4.85 8.65 4.85C10.22 4.85 11.45 5.65 12 6.65C12.55 5.65 13.78 4.85 15.35 4.85C17.8 4.85 19.75 6.85 19.75 9.4C19.75 15.1 12 20.25 12 20.25Z"
          fill={`url(#${gradientId})`}
        />
        <path
          d="M8.6 8.35C7.65 8.7 7.15 9.55 7.25 10.65"
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="15.3" cy="8.7" r="0.95" fill="rgba(255,255,255,0.8)" />
      </svg>
    </span>
  );
}
