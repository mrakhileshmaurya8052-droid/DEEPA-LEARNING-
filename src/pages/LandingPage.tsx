import {useState} from 'react';
import {ArrowRight, Sparkles} from 'lucide-react';
import {motion} from 'motion/react';
import {GlowPopupBadge} from '../components/GlowPopupBadge';

const PORTRAIT_SRC = '/assets/aistudio/file_00000000228481fa9fa2923f145a5414_276f4377.png';

interface LandingPageProps {
  onExplore: () => void;
}

export function LandingPage({onExplore}: LandingPageProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#06070B] flex flex-col items-center justify-between px-4 py-6 sm:py-10">
      {/* Subtle Ultra HD Atmospheric Glows */}
      <div
        className="pointer-events-none absolute top-[-120px] left-1/2 -translate-x-1/2 h-[340px] w-[520px] rounded-full bg-amber-500/15 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-[-100px] left-1/2 -translate-x-1/2 h-[320px] w-[500px] rounded-full bg-indigo-600/18 blur-[130px]"
        aria-hidden="true"
      />

      {/* Top Ultra HD Glow Popup: DEEPA LEARNING + Checkmark */}
      <motion.div
        initial={{opacity: 0, y: -14, scale: 0.96}}
        animate={{opacity: 1, y: 0, scale: 1}}
        transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
        className="relative z-10 mt-2 sm:mt-4 flex justify-center w-full"
      >
        <GlowPopupBadge title="DEEPA LEARNING" checkmarkId={1} variant="learning" />
      </motion.div>

      {/* Center Portrait + IAS DEEPA YADAV Ultra Attractive Ultra Glow */}
      <motion.section
        initial={{opacity: 0, y: 16}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.42, delay: 0.08, ease: [0.16, 1, 0.3, 1]}}
        className="relative z-10 my-6 flex w-full max-w-[420px] sm:max-w-[500px] flex-col items-center"
      >
        {/* Luminous Frame */}
        <div className="relative w-full rounded-[28px] p-[2px] bg-gradient-to-r from-[#ff9933]/85 via-white/75 to-[#22c55e]/85 shadow-[-14px_0_48px_-12px_rgba(255,153,51,0.45),14px_0_48px_-12px_rgba(34,197,94,0.45)]">
          <div className="overflow-hidden rounded-[26px] bg-[#0B0C12]">
            <div className="relative aspect-[5/4] w-full overflow-hidden">
              {!imageFailed ? (
                <img
                  src={PORTRAIT_SRC}
                  alt="IAS Deepa Yadav sitting at executive study desk"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-amber-950/50 via-[#0e101a] to-[#07080d] p-6 text-center">
                  <Sparkles className="h-12 w-12 text-amber-300 mb-3" />
                  <span className="font-display text-xl font-bold india-tricolor-glow-text">
                    IAS DEEPA YADAV
                  </span>
                </div>
              )}
            </div>

            {/* IAS DEEPA YADAV Ultra Attractive India Tricolour Glow Title */}
            <div className="relative border-t border-white/10 bg-gradient-to-b from-[#0e1018] to-[#07080d] px-4 py-4 text-center">
              <span
                className="pointer-events-none absolute inset-x-10 top-0 h-[2px] bg-gradient-to-r from-[#ff9933] via-white to-[#22c55e] opacity-80"
                aria-hidden="true"
              />
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-[0.14em] india-tricolor-glow-text">
                IAS DEEPA YADAV
              </h1>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Bottom Primary Action: EXPLORE NOW */}
      <motion.div
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.38, delay: 0.14, ease: [0.16, 1, 0.3, 1]}}
        className="relative z-10 mb-3 sm:mb-6 flex w-full max-w-[420px] sm:max-w-[500px] justify-center"
      >
        <div className="india-explore-wrap w-full rounded-full p-[2px] transition-all duration-150 hover:scale-[1.015] active:scale-[0.98]">
          <button
            type="button"
            onClick={onExplore}
            className="flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#090b14] px-8 py-3.5 font-display text-base sm:text-lg font-extrabold uppercase tracking-[0.14em] whitespace-nowrap"
          >
            <span className="india-tricolor-glow-text">EXPLORE NOW</span>
            <ArrowRight className="h-5 w-5 shrink-0 stroke-[2.5] text-emerald-300 drop-shadow-[0_0_8px_rgba(34,197,94,0.75)]" />
          </button>
        </div>
      </motion.div>
    </main>
  );
}
