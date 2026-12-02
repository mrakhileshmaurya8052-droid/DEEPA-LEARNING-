import {useState} from 'react';
import {ArrowRight, Crown, GraduationCap} from 'lucide-react';
import {PremiumCheckmark} from '../data/checkmarks';
import type {StoreApp} from '../types';

function getInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'AP';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  if (words.length === 2) {
    return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
  }
  return words
    .slice(0, 3)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase();
}

function getSafeHref(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

interface AppStoreCardProps {
  app: StoreApp;
  onUnconfiguredClick?: (app: StoreApp) => void;
}

export function AppStoreCard({app, onUnconfiguredClick}: AppStoreCardProps) {
  const [imgError, setImgError] = useState(false);
  const safeHref = getSafeHref(app.url);
  const hasLogo = Boolean(app.logoUrl.trim()) && !imgError;
  const initials = getInitials(app.name);
  const accent = app.accentColor || '#172554';

  return (
    <article className="ultra-hd-card group relative flex flex-col items-center justify-between rounded-[24px] px-4 pb-4 pt-6 sm:px-6 sm:pb-6 sm:pt-7 transition-all duration-200 hover:-translate-y-0.5">
      {/* Top VIP Crown Badge */}
      <div className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] px-3.5 py-0.5 shadow-[0_0_16px_rgba(249,115,22,0.55)]">
        <Crown className="h-3 w-3 text-white fill-white/25" />
        <span className="font-display text-[11px] font-extrabold tracking-wider text-white uppercase leading-none">
          VIP
        </span>
      </div>

      {/* Logo Box */}
      <div className="mt-1 flex flex-col items-center gap-3.5 w-full">
        <div
          className="relative flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center overflow-hidden rounded-2xl border-2 border-indigo-500/75 shadow-[0_0_24px_-4px_rgba(99,102,241,0.5)]"
          style={{
            background: hasLogo
              ? '#ffffff'
              : `radial-gradient(circle at 30% 25%, ${accent}cc, #0b0907 85%)`,
          }}
        >
          {hasLogo ? (
            <img
              src={app.logoUrl}
              alt={`${app.name} logo`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full border border-dashed border-amber-200/25 bg-black/25">
              {initials ? (
                <span className="font-display text-base sm:text-lg font-extrabold tracking-wider text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.45)]">
                  {initials}
                </span>
              ) : (
                <GraduationCap className="h-6 w-6 text-amber-300" />
              )}
            </div>
          )}
        </div>

        {/* App Name + Selected Ultra Glow HD Checkmark */}
        <div className="flex w-full items-center justify-center gap-1.5 px-1">
          <h2 className="font-display text-sm sm:text-base font-extrabold uppercase tracking-wider text-white truncate max-w-[85%] text-center">
            {app.name}
          </h2>
          <PremiumCheckmark id={app.checkmarkId} size={18} />
        </div>
      </div>

      {/* Action Button */}
      <div className="mt-4 w-full">
        {safeHref ? (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="open-app-btn flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full px-3 sm:px-4 py-2.5 text-[11px] sm:text-xs font-bold uppercase tracking-[0.08em] text-white whitespace-nowrap transition-transform duration-150 active:scale-[0.98]"
          >
            <span>OPEN THIS APP</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-white transition-transform duration-150 group-hover:translate-x-0.5" />
          </a>
        ) : (
          <button
            type="button"
            onClick={() => onUnconfiguredClick?.(app)}
            className="open-app-btn flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 sm:px-4 py-2.5 text-[11px] sm:text-xs font-bold uppercase tracking-[0.08em] text-white whitespace-nowrap transition-transform duration-150 active:scale-[0.98]"
          >
            <span>OPEN THIS APP</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-white transition-transform duration-150 group-hover:translate-x-0.5" />
          </button>
        )}
      </div>
    </article>
  );
}
