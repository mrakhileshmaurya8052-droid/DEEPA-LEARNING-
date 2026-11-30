import {useMemo, useState} from 'react';
import {ArrowLeft, Search, X} from 'lucide-react';
import {motion} from 'motion/react';
import {AppStoreCard} from '../components/AppStoreCard';
import {GlowPopupBadge} from '../components/GlowPopupBadge';
import type {StoreApp} from '../types';

interface StorePageProps {
  apps: StoreApp[];
  loading: boolean;
  onBack: () => void;
}

export function StorePage({apps, loading, onBack}: StorePageProps) {
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter((app) => app.name.toLowerCase().includes(q));
  }, [apps, query]);

  const handleUnconfigured = (app: StoreApp) => {
    setNotice(`${app.name} link is not set yet. Set it from the Admin Panel.`);
    window.setTimeout(() => {
      setNotice((curr) =>
        curr && curr.startsWith(app.name) ? null : curr,
      );
    }, 3500);
  };

  return (
    <main className="relative min-h-screen w-full overflow-x-hidden bg-[#06070B] px-3.5 py-5 sm:px-6 sm:py-8">
      {/* Subtle Ambient Glows */}
      <div
        className="pointer-events-none fixed top-[-100px] left-1/2 -translate-x-1/2 h-[300px] w-[560px] rounded-full bg-indigo-500/15 blur-[130px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed top-[35%] left-1/2 -translate-x-1/2 h-[420px] w-[520px] rounded-full bg-amber-500/10 blur-[140px]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-5xl">
        {/* Top DEEPA STORE Ultra Premium Glow HD Popup */}
        <motion.div
          initial={{opacity: 0, y: -12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.3, ease: [0.16, 1, 0.3, 1]}}
          className="relative flex items-center justify-center mb-5 sm:mb-7"
        >
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Deepa Learning"
            className="absolute left-0 flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition-colors hover:border-amber-400/35 hover:text-white"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <GlowPopupBadge title="DEEPA STORE" checkmarkId={1} variant="store" />
        </motion.div>

        {/* Search Input Bar highlighted with matching Amber-Gold & Royal Indigo glow */}
        <div className="mx-auto mb-6 sm:mb-8 max-w-2xl">
          <div className="rounded-2xl p-[1.5px] bg-gradient-to-r from-amber-500/65 via-indigo-400/70 to-amber-500/65 shadow-[0_0_28px_-6px_rgba(245,158,11,0.38),0_0_38px_-6px_rgba(99,102,241,0.42)] focus-within:from-amber-400 focus-within:via-indigo-300 focus-within:to-amber-400 focus-within:shadow-[0_0_34px_-4px_rgba(251,191,36,0.55),0_0_46px_-4px_rgba(99,102,241,0.55)] transition-all duration-200">
            <div className="relative flex items-center rounded-[14.5px] bg-gradient-to-r from-[#130e0a] via-[#0e101c] to-[#130e0a] px-4 py-1">
              <Search className="h-4 w-4 shrink-0 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.65)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="SEARCH APP..."
                aria-label="Search app"
                className="w-full bg-transparent px-3 py-2.5 text-sm font-semibold tracking-wider text-white placeholder:text-amber-100/45 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-amber-200/75 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Optional ephemeral feedback when an app has no URL configured yet */}
        {notice && (
          <div
            role="status"
            className="mx-auto mb-5 max-w-xl rounded-xl border border-amber-400/30 bg-amber-950/50 px-4 py-2.5 text-center text-xs sm:text-sm text-amber-200"
          >
            {notice}
          </div>
        )}

        {/* Ultra HD Box-Type Both-Side App Grid */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {[1, 2, 3, 4].map((skeleton) => (
              <div
                key={skeleton}
                className="h-56 rounded-[24px] border border-white/10 bg-white/[0.03] animate-pulse"
              />
            ))}
          </div>
        ) : filteredApps.length === 0 ? (
          <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-[#0D101A]/80 p-8 text-center">
            <p className="text-sm text-slate-400">
              {query.trim() ? `No apps found for "${query.trim()}".` : 'No apps added yet.'}
            </p>
          </div>
        ) : (
          <section
            aria-label="Education Apps"
            className="grid grid-cols-2 lg:grid-cols-4 gap-x-3.5 gap-y-6 sm:gap-x-5 sm:gap-y-7 pt-3 pb-8"
          >
            {filteredApps.map((app) => (
              <AppStoreCard
                key={app.id}
                app={app}
                onUnconfiguredClick={handleUnconfigured}
              />
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
