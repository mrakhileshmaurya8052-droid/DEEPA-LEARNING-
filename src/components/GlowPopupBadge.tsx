import {PremiumCheckmark} from '../data/checkmarks';

interface GlowPopupBadgeProps {
  title: string;
  checkmarkId?: number;
  variant?: 'learning' | 'store';
}

export function GlowPopupBadge({
  title,
  checkmarkId = 1,
  variant = 'learning',
}: GlowPopupBadgeProps) {
  const isStore = variant === 'store';

  return (
    <div
      className={`relative inline-flex items-center justify-center gap-2.5 rounded-2xl px-6 py-3 sm:px-8 sm:py-3.5 backdrop-blur-xl transition-transform duration-200 ${
        isStore
          ? 'ultra-glow-store-popup bg-gradient-to-b from-[#17110d]/95 via-[#0f101d]/95 to-[#090a14]/95 border border-amber-400/45'
          : 'ultra-glow-popup bg-[#0c0d14]/92 border border-white/15'
      }`}
    >
      <span
        className={`pointer-events-none absolute inset-x-5 -top-[1.5px] h-[2px] rounded-full opacity-95 ${
          isStore
            ? 'bg-gradient-to-r from-indigo-400 via-amber-300 to-indigo-400'
            : 'bg-gradient-to-r from-[#ff9933] via-white to-[#22c55e]'
        }`}
        aria-hidden="true"
      />
      <span
        className={`font-display text-lg sm:text-2xl font-extrabold tracking-[0.14em] uppercase whitespace-nowrap ${
          isStore
            ? 'bg-gradient-to-r from-amber-200 via-white to-amber-300 bg-clip-text text-transparent drop-shadow-[0_0_18px_rgba(251,191,36,0.65)]'
            : 'india-tricolor-glow-text'
        }`}
      >
        {title}
      </span>
      <PremiumCheckmark id={checkmarkId} size={24} />
    </div>
  );
}
