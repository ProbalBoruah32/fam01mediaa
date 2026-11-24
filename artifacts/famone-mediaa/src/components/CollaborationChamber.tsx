import { ArrowRight, Coins, Compass, Handshake, ShieldCheck, Sparkles } from 'lucide-react';

interface CollaborationChamberProps {
  onLearnMore: () => void;
}

export function CollaborationChamber({ onLearnMore }: CollaborationChamberProps) {
  const steps = [
    {
      number: '01',
      title: 'Discover',
      tagline: 'Celestial Talent Matching',
      description:
        'Browse curated creators and high-impact brand campaigns. Filter by genuine aesthetic, audience demographics, and verified engagement benchmarks.',
      icon: Compass,
      highlights: ['Verified creator metrics', 'Niche-specific curation', 'AI-assisted matching'],
    },
    {
      number: '02',
      title: 'Collaborate',
      tagline: 'Transparent Co-Creation',
      description:
        'Shape the creative brief together, set defined milestones, and review video/photo deliverables directly inside a streamlined collaboration workspace.',
      icon: Handshake,
      highlights: ['Direct brand-creator chat', 'Clear milestone checklists', 'Iterative review cycles'],
    },
    {
      number: '03',
      title: 'Get Paid',
      tagline: 'Secured Escrow & Instant Payouts',
      description:
        'Every campaign fee is locked in milestone escrow prior to kickoff. Once deliverables are approved, creators receive instant, reliable bank/UPI payouts.',
      icon: Coins,
      highlights: ['100% upfront escrow funding', 'Zero payment delays', 'Automated tax compliance'],
    },
  ];

  return (
    <section
      id="how-it-works"
      className="room-section py-24 sm:py-32 px-4 sm:px-6 lg:px-8 relative"
      aria-labelledby="chamber-title"
    >
      <div aria-hidden="true" className="room-bg-layer bg-day bg-chamber" />
      <div aria-hidden="true" className="room-bg-layer bg-night bg-chamber" />
      <div className="room-scrim scrim-chamber" />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-[var(--gold)] mb-3">
            <span>02 — The Collaboration Chamber</span>
          </div>
          <h2
            id="chamber-title"
            className="font-royal text-3xl sm:text-5xl font-bold text-[var(--ink)] tracking-tight mb-4"
          >
            How It <span className="text-[var(--gold)] italic font-normal">Works</span>
          </h2>
          <p className="font-body text-sm sm:text-base text-[var(--sub)] leading-relaxed">
            A simple, transparent path to meaningful creative collaborations.
          </p>
        </div>

        {/* 3 Illuminated Architectural Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <article
                key={step.number}
                className="step-chamber-card flex flex-col justify-between group"
              >
                <div>
                  {/* Icon & Badge */}
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-14 h-14 rounded-2xl border border-[var(--gold)]/40 bg-[var(--scene-bg)]/80 flex items-center justify-center text-[var(--gold)] shadow-sm group-hover:scale-110 group-hover:border-[var(--gold)] transition-transform duration-300">
                      <Icon size={26} />
                    </div>
                    <span className="text-xs font-mono font-bold tracking-widest text-[var(--gold)] border border-[var(--line)] px-2.5 py-1 rounded-full bg-[var(--scene-bg)]/50">
                      STEP {step.number}
                    </span>
                  </div>

                  {/* Title & Tagline */}
                  <div className="text-xs font-semibold tracking-wider uppercase text-[var(--gold)] mb-1">
                    {step.tagline}
                  </div>
                  <h3 className="font-royal text-2xl font-bold text-[var(--ink)] mb-3">
                    {step.title}
                  </h3>

                  {/* Body description */}
                  <p className="font-body text-xs sm:text-sm text-[var(--sub)] leading-relaxed mb-6">
                    {step.description}
                  </p>
                </div>

                {/* Highlights list */}
                <div className="pt-5 border-t border-[var(--line)]/50">
                  <ul className="flex flex-col gap-2">
                    {step.highlights.map((h) => (
                      <li key={h} className="text-xs text-[var(--ink)] flex items-center gap-2">
                        <Sparkles size={12} className="text-[var(--gold)] flex-shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>

        {/* Trust Banner with Escrow Guarantee */}
        <div className="mt-14 glass-panel rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 max-w-4xl mx-auto text-center sm:text-left">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full border border-[var(--gold)] bg-[var(--scene-bg)] flex items-center justify-center text-[var(--gold)] flex-shrink-0">
              <ShieldCheck size={24} />
            </div>
            <div>
              <h4 className="font-royal text-base sm:text-lg font-bold text-[var(--ink)]">
                The FAMONE Trust Protocol
              </h4>
              <p className="text-xs text-[var(--sub)] mt-0.5">
                Every rupee is milestone-backed and held in verified escrow. Zero ghosting. Zero delayed payments.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLearnMore}
            className="btn-secondary text-xs !py-2.5 !px-5 flex-shrink-0"
          >
            <span>Learn More</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </section>
  );
}
