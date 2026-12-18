import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Check, Feather, Landmark, Sparkles, UserCheck, X } from 'lucide-react';
import { Campaign, Category, Creator, ModalState } from '../types';

interface ModalsProps {
  modalState: ModalState;
  onClose: () => void;
  onOpenGetStarted: (role?: 'creator' | 'brand') => void;
  allCreators?: Creator[];
  onSelectCreator?: (creator: Creator) => void;
}

export function Modals({
  modalState,
  onClose,
  onOpenGetStarted,
  allCreators = [],
  onSelectCreator,
}: ModalsProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [role, setRole] = useState<'creator' | 'brand'>('creator');
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [campaignApplied, setCampaignApplied] = useState(false);

  // Trap focus and handle escape
  useEffect(() => {
    if (!modalState) {
      setSubmitted(false);
      setCampaignApplied(false);
      setErrors({});
      return;
    }

    if (modalState.type === 'get-started' && modalState.defaultRole) {
      setRole(modalState.defaultRole);
    } else if (modalState.type === 'creator-join') {
      setRole('creator');
    } else if (modalState.type === 'brand-inquiry') {
      setRole('brand');
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalState, onClose]);

  if (!modalState) return null;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const newErrors: Record<string, string> = {};

    const name = String(form.get('name') ?? '').trim();
    const email = String(form.get('email') ?? '').trim();
    const details = String(form.get('details') ?? '').trim();

    if (name.length < 2) newErrors.name = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = 'Enter a valid email address.';
    if (details.length < 10) newErrors.details = 'Please provide at least 10 characters.';

    setErrors(newErrors);
    if (Object.keys(newErrors).length === 0) {
      setSubmitted(true);
    }
  };

  const handleCampaignApply = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const newErrors: Record<string, string> = {};

    const name = String(form.get('name') ?? '').trim();
    const email = String(form.get('email') ?? '').trim();

    if (name.length < 2) newErrors.name = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = 'Enter a valid email.';

    setErrors(newErrors);
    if (Object.keys(newErrors).length === 0) {
      setCampaignApplied(true);
    }
  };

  return (
    <div
      className="modal-overlay animate-in fade-in duration-200"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        className="modal-content-box"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full border border-[var(--line)] flex items-center justify-center text-[var(--sub)] hover:text-[var(--ink)] hover:border-[var(--gold)] transition-colors"
          aria-label="Close dialog"
        >
          <X size={16} />
        </button>

        {/* 1. Get Started / Join Modal */}
        {(modalState.type === 'get-started' ||
          modalState.type === 'creator-join' ||
          modalState.type === 'brand-inquiry') && (
          <div>
            {submitted ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 rounded-full border-2 border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold)] flex items-center justify-center mx-auto mb-4">
                  <Check size={32} />
                </div>
                <h3 className="font-royal text-2xl font-bold text-[var(--ink)] mb-2">
                  Welcome to the Courtyard
                </h3>
                <p className="font-body text-sm text-[var(--sub)] max-w-sm mx-auto leading-relaxed mb-6">
                  Thank you for your introduction. Our partnership lead will review your profile and reach out within 24 hours.
                </p>
                <button type="button" onClick={onClose} className="btn-primary text-xs">
                  <span>Return to the Showcase</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            ) : (
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--gold)]">
                  Palace Invitation
                </span>
                <h3 className="font-royal text-2xl sm:text-3xl font-bold text-[var(--ink)] mt-1 mb-2">
                  Step Into the Courtyard
                </h3>
                <p className="text-xs text-[var(--sub)] mb-6">
                  Tell us who you are and what you create. We make matching thoughtful and frictionless.
                </p>

                {/* Role Switcher Tabs */}
                <div className="flex rounded-xl bg-[var(--sandstone)]/40 p-1 mb-6 border border-[var(--line)]">
                  <button
                    type="button"
                    onClick={() => setRole('creator')}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition-all ${
                      role === 'creator'
                        ? 'bg-[var(--scene-bg)] text-[var(--ink)] shadow-sm border border-[var(--gold)]/50'
                        : 'text-[var(--sub)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <Feather size={14} className={role === 'creator' ? 'text-[var(--gold)]' : ''} />
                    <span>I&apos;m a Creator</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('brand')}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition-all ${
                      role === 'brand'
                        ? 'bg-[var(--scene-bg)] text-[var(--ink)] shadow-sm border border-[var(--gold)]/50'
                        : 'text-[var(--sub)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <Landmark size={14} className={role === 'brand' ? 'text-[var(--gold)]' : ''} />
                    <span>I&apos;m a Brand</span>
                  </button>
                </div>

                {/* Onboarding Form */}
                <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs">
                  <div>
                    <label className="block font-semibold text-[var(--ink)] mb-1">
                      {role === 'creator' ? 'Your Full Name' : 'Contact Person Name'}
                    </label>
                    <input
                      name="name"
                      type="text"
                      placeholder="e.g. Neha Kapoor"
                      className="w-full bg-[var(--panel)] border border-[var(--line)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--gold)]"
                    />
                    {errors.name && <p className="text-rose-500 text-[11px] mt-1">{errors.name}</p>}
                  </div>

                  <div>
                    <label className="block font-semibold text-[var(--ink)] mb-1">
                      Email Address
                    </label>
                    <input
                      name="email"
                      type="email"
                      placeholder="e.g. neha@creators.in"
                      className="w-full bg-[var(--panel)] border border-[var(--line)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--gold)]"
                    />
                    {errors.email && <p className="text-rose-500 text-[11px] mt-1">{errors.email}</p>}
                  </div>

                  <div>
                    <label className="block font-semibold text-[var(--ink)] mb-1">
                      {role === 'creator' ? 'Social Handle / Portfolio Link' : 'Brand Name & Website'}
                    </label>
                    <input
                      name="handle"
                      type="text"
                      placeholder={role === 'creator' ? '@yourhandle or portfolio.com' : 'Good Things Studio / goodthings.in'}
                      className="w-full bg-[var(--panel)] border border-[var(--line)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--gold)]"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[var(--ink)] mb-1">
                      {role === 'creator'
                        ? 'What kind of stories do you tell?'
                        : 'What type of campaigns are you planning?'}
                    </label>
                    <textarea
                      name="details"
                      rows={3}
                      placeholder={
                        role === 'creator'
                          ? 'Heritage travel films, minimal interior design, tech benchmarks...'
                          : 'Looking for 3 creators in lifestyle and food for an upcoming monsoon product launch...'
                      }
                      className="w-full bg-[var(--panel)] border border-[var(--line)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--gold)] resize-none"
                    />
                    {errors.details && (
                      <p className="text-rose-500 text-[11px] mt-1">{errors.details}</p>
                    )}
                  </div>

                  <button type="submit" className="btn-primary w-full justify-center text-xs !py-3 mt-2">
                    <span>Submit Introduction</span>
                    <ArrowRight size={14} />
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* 2. Campaign Detail & Application Modal */}
        {modalState.type === 'campaign' && (
          <div>
            {campaignApplied ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 rounded-full border-2 border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold)] flex items-center justify-center mx-auto mb-4">
                  <Check size={32} />
                </div>
                <h3 className="font-royal text-2xl font-bold text-[var(--ink)] mb-2">
                  Application Submitted
                </h3>
                <p className="font-body text-sm text-[var(--sub)] max-w-sm mx-auto leading-relaxed mb-6">
                  Your pitch for &ldquo;{modalState.campaign.title}&rdquo; has been dispatched to {modalState.campaign.brand}. You will hear back within 48 hours.
                </p>
                <button type="button" onClick={onClose} className="btn-primary text-xs">
                  <span>Back to Treasury</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--gold)]/20 text-[var(--gold)] border border-[var(--gold)]/40">
                    {modalState.campaign.brand}
                  </span>
                  <span className="text-xs text-[var(--sub)]">·</span>
                  <span className="text-xs text-[var(--gold)] font-medium">
                    {modalState.campaign.category}
                  </span>
                </div>

                <h3 className="font-royal text-2xl font-bold text-[var(--ink)] mb-2">
                  {modalState.campaign.title}
                </h3>
                <p className="font-body text-xs text-[var(--sub)] leading-relaxed mb-6">
                  {modalState.campaign.fullBrief}
                </p>

                {/* Key Metrics */}
                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border border-[var(--line)] bg-[var(--sandstone)]/30 mb-6 text-xs">
                  <div>
                    <span className="text-[10px] uppercase text-[var(--sub)] block">
                      Creator Compensation
                    </span>
                    <strong className="font-royal text-sm text-[var(--gold)]">
                      {modalState.campaign.fee}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-[var(--sub)] block">
                      Application Closes
                    </span>
                    <strong className="font-medium text-[var(--ink)]">
                      {modalState.campaign.deadline}
                    </strong>
                  </div>
                </div>

                {/* Deliverables Checklist */}
                <div className="mb-6">
                  <h4 className="font-semibold text-xs text-[var(--ink)] mb-2 uppercase tracking-wider">
                    Expected Deliverables
                  </h4>
                  <ul className="flex flex-col gap-1.5 text-xs text-[var(--sub)]">
                    {modalState.campaign.deliverables.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <Check size={13} className="text-emerald-500 flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Fast Apply Form */}
                <form
                  onSubmit={handleCampaignApply}
                  className="flex flex-col gap-3 pt-4 border-t border-[var(--line)] text-xs"
                >
                  <h4 className="font-semibold text-xs text-[var(--ink)] uppercase tracking-wider">
                    Fast Application
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <input
                        name="name"
                        type="text"
                        placeholder="Your Name"
                        required
                        className="w-full bg-[var(--panel)] border border-[var(--line)] rounded-xl px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--gold)]"
                      />
                    </div>
                    <div>
                      <input
                        name="email"
                        type="email"
                        placeholder="Email Address"
                        required
                        className="w-full bg-[var(--panel)] border border-[var(--line)] rounded-xl px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--gold)]"
                      />
                    </div>
                  </div>
                  <div>
                    <input
                      name="portfolio"
                      type="text"
                      placeholder="Creator Handle or Portfolio URL (e.g. @wanderwithneha)"
                      required
                      className="w-full bg-[var(--panel)] border border-[var(--line)] rounded-xl px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--gold)]"
                    />
                  </div>

                  <button type="submit" className="btn-primary w-full justify-center text-xs !py-2.5 mt-1">
                    <span>Submit Application</span>
                    <ArrowRight size={13} />
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* 3. Creator Profile Detail Modal */}
        {modalState.type === 'creator-profile' && (
          <div>
            <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start mb-6">
              <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[var(--gold)] flex-shrink-0 shadow-md">
                <img
                  src={modalState.creator.image}
                  alt={modalState.creator.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="text-center sm:text-left flex-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--gold)]">
                  {modalState.creator.category} Creator
                </span>
                <h3 className="font-royal text-2xl font-bold text-[var(--ink)] mt-0.5">
                  {modalState.creator.name}
                </h3>
                <p className="text-xs text-[var(--sub)] font-mono">{modalState.creator.handle}</p>
                <p className="text-xs text-[var(--sub)] mt-1">
                  Based in {modalState.creator.city}, India
                </p>
              </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border border-[var(--line)] bg-[var(--sandstone)]/30 mb-6 text-xs">
              <div className="text-center">
                <span className="text-[10px] uppercase text-[var(--sub)] block">Total Reach</span>
                <strong className="font-royal text-base text-[var(--ink)]">
                  {modalState.creator.reach}
                </strong>
              </div>
              <div className="text-center">
                <span className="text-[10px] uppercase text-[var(--sub)] block">Engagement</span>
                <strong className="font-royal text-base text-[var(--gold)]">
                  {modalState.creator.engagement}
                </strong>
              </div>
            </div>

            {/* Bio */}
            <div className="mb-5 text-xs">
              <h4 className="font-semibold text-[var(--ink)] mb-1 uppercase tracking-wider text-[11px]">
                About the Creator
              </h4>
              <p className="text-[var(--sub)] leading-relaxed">{modalState.creator.bio}</p>
            </div>

            {/* Featured Story */}
            <div className="mb-6 p-3.5 rounded-xl border border-[var(--line)] bg-[var(--panel-solid)] text-xs">
              <span className="text-[10px] uppercase text-[var(--gold)] font-semibold block mb-0.5">
                Signature Piece
              </span>
              <div className="font-medium text-[var(--ink)]">{modalState.creator.featuredWork}</div>
            </div>

            {/* Tags */}
            <div className="flex flex-wrap gap-1.5 mb-6">
              {modalState.creator.tags.map((t) => (
                <span
                  key={t}
                  className="px-2.5 py-1 rounded-full text-[10px] font-medium bg-[var(--scene-bg)] border border-[var(--line)] text-[var(--sub)]"
                >
                  #{t}
                </span>
              ))}
            </div>

            {/* Invite Button */}
            <button
              type="button"
              onClick={() => onOpenGetStarted('brand')}
              className="btn-primary w-full justify-center text-xs !py-3"
            >
              <span>Invite to Collaborate</span>
              <ArrowRight size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
