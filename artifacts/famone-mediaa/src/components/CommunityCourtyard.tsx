import { ArrowRight, Feather, Landmark, Quote, Star } from 'lucide-react';
import { PLATFORM_STATS, TESTIMONIALS } from '../data/sampleData';

interface CommunityCourtyardProps {
  onJoinAsCreator: () => void;
  onJoinAsBrand: () => void;
}

export function CommunityCourtyard({ onJoinAsCreator, onJoinAsBrand }: CommunityCourtyardProps) {
  return (
    <section
      id="community"
      className="room-section py-24 sm:py-32 px-4 sm:px-6 lg:px-8 relative"
      aria-labelledby="courtyard-title"
    >
      <div aria-hidden="true" className="room-bg-layer bg-day bg-courtyard" />
      <div aria-hidden="true" className="room-bg-layer bg-night bg-courtyard" />
      <div className="room-scrim scrim-courtyard" />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-[var(--gold)] mb-3">
            <span>04 — The Community Courtyard</span>
          </div>
          <h2
            id="courtyard-title"
            className="font-royal text-3xl sm:text-5xl md:text-6xl font-bold text-[var(--ink)] tracking-tight mb-5"
          >
            The Best Work Feels Like a{' '}
            <span className="text-[var(--gold)] italic font-normal">Meeting of Minds</span>
          </h2>
          <p className="font-body text-sm sm:text-base md:text-lg text-[var(--sub)] leading-relaxed">
            More than a platform, this is a palace of creative partnerships — with room for every authentic voice, city, and curious idea.
          </p>
        </div>

        {/* Platform Verification Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-20">
          {PLATFORM_STATS.map((stat) => (
            <div
              key={stat.label}
              className="glass-panel rounded-2xl p-6 text-center border-t-2 border-t-[var(--gold)]"
            >
              <div className="font-royal text-3xl sm:text-4xl font-extrabold text-[var(--gold)] mb-1">
                {stat.value}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-[var(--ink)] mb-1">
                {stat.label}
              </div>
              <div className="text-[11px] text-[var(--sub)] leading-tight">{stat.detail}</div>
            </div>
          ))}
        </div>

        {/* Testimonials Stack */}
        <div className="mb-24">
          <div className="text-center mb-8">
            <span className="text-xs font-semibold uppercase tracking-widest text-[var(--gold)]">
              Voices from the Courtyard
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.id}
                className="glass-panel rounded-2xl p-7 flex flex-col justify-between relative group hover:border-[var(--gold)] transition-colors"
              >
                <div>
                  {/* Star Rating & Quote mark */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-1 text-[var(--gold)]">
                      {Array.from({ length: t.rating }).map((_, i) => (
                        <Star key={i} size={14} fill="currentColor" />
                      ))}
                    </div>
                    <Quote size={22} className="text-[var(--gold)]/30" />
                  </div>

                  <blockquote className="font-royal text-sm sm:text-base text-[var(--ink)] italic leading-relaxed mb-6">
                    &ldquo;{t.quote}&rdquo;
                  </blockquote>
                </div>

                <div className="pt-4 border-t border-[var(--line)]/50 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full border border-[var(--gold)] bg-[var(--sandstone)] text-[var(--ink)] font-royal font-bold text-xs flex items-center justify-center flex-shrink-0">
                    {t.avatar}
                  </div>
                  <div>
                    <div className="font-royal text-sm font-bold text-[var(--ink)]">{t.name}</div>
                    <div className="text-[11px] text-[var(--sub)]">{t.role}</div>
                    <div className="text-[10px] text-[var(--gold)] font-medium mt-0.5">
                      {t.location}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Final Grand Royal Invitation Box */}
        <div className="glass-panel rounded-3xl p-8 sm:p-14 max-w-4xl mx-auto text-center border-2 border-[var(--gold)]/60 relative overflow-hidden shadow-2xl">
          {/* Subtle gold radial glow behind text */}
          <div
            className="absolute inset-0 bg-radial from-[var(--gold-bright)]/10 via-transparent to-transparent pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10">
            <span className="inline-block text-xs font-semibold uppercase tracking-[0.28em] text-[var(--gold)] mb-3">
              ✦ Come On In ✦
            </span>
            <h3 className="font-royal text-3xl sm:text-5xl font-bold text-[var(--ink)] mb-4">
              There&apos;s Room for Your Story Here
            </h3>
            <p className="font-body text-sm sm:text-base text-[var(--sub)] max-w-xl mx-auto leading-relaxed mb-8">
              Bring the idea you can&apos;t stop thinking about. Whether you make films, write code, or build brands with soul — let&apos;s build your next chapter.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                type="button"
                onClick={onJoinAsCreator}
                className="btn-primary w-full sm:w-auto text-sm !py-3.5 !px-8 group"
                data-testid="button-invite-creator"
              >
                <Feather size={15} className="text-[var(--gold-bright)]" />
                <span>Join as a Creator</span>
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                type="button"
                onClick={onJoinAsBrand}
                className="btn-secondary w-full sm:w-auto text-sm !py-3.5 !px-8 group"
                data-testid="button-invite-brand"
              >
                <Landmark size={15} className="text-[var(--gold)]" />
                <span>Find Your Creators</span>
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
