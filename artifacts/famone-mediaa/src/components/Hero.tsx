import { ArrowRight, ChevronDown, Feather, Landmark } from 'lucide-react';
import { AmbientLighting } from './AmbientLighting';

interface HeroProps {
  onCreatorClick: () => void;
  onBrandClick: () => void;
  onScrollDown: () => void;
}

export function Hero({ onCreatorClick, onBrandClick, onScrollDown }: HeroProps) {
  return (
    <section
      id="home"
      className="room-section min-h-[90vh] lg:min-h-[96vh] flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 py-20 text-center relative"
      aria-labelledby="hero-heading"
    >
      {/* Background image removed for a cleaner text-first layout */}
      <div className="room-scrim scrim-hero" />

      {/* Floating Ambient Lighting particles */}
      <AmbientLighting />

      <div className="hero-scene" aria-hidden="true">
        <div className="hero-portal">
          <div className="hero-arch hero-arch-left" />
          <div className="hero-arch hero-arch-right" />
          <div className="hero-arch-top" />
          <div className="hero-lantern hero-lantern-left" />
          <div className="hero-lantern hero-lantern-right" />
          <div className="hero-cropped-scene" />
          <div className="hero-floor" />
          <div className="hero-side-banner hero-side-banner-left">
            <span>Brand</span>
            <span>Collaborations</span>
          </div>
          <div className="hero-side-banner hero-side-banner-right">
            <span>Creator</span>
            <span>Opportunities</span>
          </div>
        </div>
      </div>

      {/* Center Hero Card / Architectural Alcove */}
      <div className="hero-card relative z-10 max-w-4xl mx-auto flex flex-col items-center animate-in fade-in zoom-in-95 duration-700">
        {/* Eyebrow Banner */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[var(--gold)]/40 bg-[var(--panel)]/90 backdrop-blur-md text-[var(--gold)] text-[10px] sm:text-xs font-semibold tracking-[0.22em] uppercase mb-6 shadow-sm">
          <span className="text-[var(--gold-bright)]">✦</span>
          <span>India&apos;s Next-Gen Creator Collaboration Platform</span>
          <span className="text-[var(--gold-bright)]">✦</span>
        </div>

        {/* Main Headline */}
        <h1
          id="hero-heading"
          className="font-royal text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-[var(--ink)] leading-[1.08] mb-6"
        >
          Where{' '}
          <span className="italic font-normal text-[var(--gold)] underline decoration-[var(--gold)]/30 underline-offset-8">
            Creators
          </span>{' '}
          &amp;{' '}
          <span className="text-[var(--ink)]">Brands</span>
          <br />
          Create Together
        </h1>

        {/* Subtitle */}
        <p className="font-body text-base sm:text-lg md:text-xl text-[var(--sub)] max-w-2xl mx-auto leading-relaxed mb-10">
          Discover authentic creators. Launch impactful campaigns. Build real opportunities in a
          sanctuary of creative craft.
        </p>

        {/* Dual Primary Call-to-Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto">
          {/* I'm a Creator Button */}
          <button
            type="button"
            onClick={onCreatorClick}
            className="btn-primary w-full sm:w-auto min-w-[200px] text-sm !py-3.5 !px-7 shadow-lg group"
            data-testid="button-hero-creator"
          >
            <Feather size={16} className="text-[var(--gold-bright)] group-hover:rotate-12 transition-transform" />
            <span>I&apos;m a Creator</span>
            <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
          </button>

          {/* I'm a Brand Button */}
          <button
            type="button"
            onClick={onBrandClick}
            className="btn-secondary w-full sm:w-auto min-w-[200px] text-sm !py-3.5 !px-7 shadow-lg group"
            data-testid="button-hero-brand"
          >
            <Landmark size={16} className="text-[var(--gold)] group-hover:scale-110 transition-transform" />
            <span>I&apos;m a Brand</span>
            <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Bottom Room Transition Prompt */}
        <div className="mt-16 sm:mt-20 flex flex-col items-center gap-2 text-[var(--sub)]">
          <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--gold)]">
            Step into the courtyard
          </span>
          <button
            type="button"
            onClick={onScrollDown}
            className="w-8 h-8 rounded-full border border-[var(--line)] flex items-center justify-center text-[var(--gold)] hover:border-[var(--gold)] hover:scale-110 transition-all animate-bounce"
            aria-label="Scroll to Creator Gallery"
          >
            <ChevronDown size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
