import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Instagram, Linkedin, Twitter, Youtube } from 'lucide-react';
import { CompassStar } from './CompassStar';

export function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (email.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setSubscribed(true);
      setEmail('');
    }
  };

  const scrollTo = (href: string) => {
    const el = document.querySelector(href);
    if (el) {
      el.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }
  };

  return (
    <footer className="border-t border-[var(--line)] bg-[var(--scene-bg)] py-16 px-4 sm:px-6 lg:px-8 transition-colors duration-500">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-16 pb-12 border-b border-[var(--line)]/60">
          {/* Brand Col */}
          <div className="md:col-span-5 flex flex-col justify-between">
            <div>
              <a
                href="#home"
                onClick={(e) => {
                  e.preventDefault();
                  scrollTo('#home');
                }}
                className="inline-flex items-center gap-3 text-[var(--ink)] no-underline group mb-4"
              >
                <div className="text-[var(--gold)] flex items-center justify-center p-1.5 rounded-full border border-[var(--line)] bg-[var(--panel)]">
                  <CompassStar size={24} />
                </div>
                <div className="flex flex-col leading-tight font-royal">
                  <span className="text-sm font-bold tracking-[0.2em] uppercase">FAMONE</span>
                  <span className="text-xs font-semibold tracking-[0.28em] text-[var(--gold)] uppercase">
                    MEDIAA
                  </span>
                </div>
              </a>
              <p className="font-body text-xs sm:text-sm text-[var(--sub)] leading-relaxed max-w-sm mb-6">
                Where India&apos;s most original creators and visionary brands build lasting stories together in an architectural courtyard of creative craft.
              </p>
            </div>

            <div className="flex items-center gap-3 text-[var(--sub)]">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="w-8 h-8 rounded-full border border-[var(--line)] flex items-center justify-center hover:text-[var(--gold)] hover:border-[var(--gold)] transition-colors"
                aria-label="Instagram"
              >
                <Instagram size={14} />
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                className="w-8 h-8 rounded-full border border-[var(--line)] flex items-center justify-center hover:text-[var(--gold)] hover:border-[var(--gold)] transition-colors"
                aria-label="YouTube"
              >
                <Youtube size={14} />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                className="w-8 h-8 rounded-full border border-[var(--line)] flex items-center justify-center hover:text-[var(--gold)] hover:border-[var(--gold)] transition-colors"
                aria-label="LinkedIn"
              >
                <Linkedin size={14} />
              </a>
              <a
                href="https://x.com"
                target="_blank"
                rel="noreferrer"
                className="w-8 h-8 rounded-full border border-[var(--line)] flex items-center justify-center hover:text-[var(--gold)] hover:border-[var(--gold)] transition-colors"
                aria-label="Twitter / X"
              >
                <Twitter size={14} />
              </a>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-3 grid grid-cols-2 gap-6 text-xs">
            <div>
              <h4 className="font-royal font-bold uppercase tracking-widest text-[var(--gold)] mb-4">
                Rooms
              </h4>
              <ul className="flex flex-col gap-2.5">
                <li>
                  <a
                    href="#home"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo('#home');
                    }}
                    className="text-[var(--sub)] hover:text-[var(--gold)] transition-colors"
                  >
                    Grand Entrance
                  </a>
                </li>
                <li>
                  <a
                    href="#creators"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo('#creators');
                    }}
                    className="text-[var(--sub)] hover:text-[var(--gold)] transition-colors"
                  >
                    Creator Gallery
                  </a>
                </li>
                <li>
                  <a
                    href="#how-it-works"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo('#how-it-works');
                    }}
                    className="text-[var(--sub)] hover:text-[var(--gold)] transition-colors"
                  >
                    Chamber Flow
                  </a>
                </li>
                <li>
                  <a
                    href="#campaigns"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo('#campaigns');
                    }}
                    className="text-[var(--sub)] hover:text-[var(--gold)] transition-colors"
                  >
                    Campaign Treasury
                  </a>
                </li>
                <li>
                  <a
                    href="#community"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo('#community');
                    }}
                    className="text-[var(--sub)] hover:text-[var(--gold)] transition-colors"
                  >
                    Courtyard
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-royal font-bold uppercase tracking-widest text-[var(--gold)] mb-4">
                Categories
              </h4>
              <ul className="flex flex-col gap-2.5">
                <li className="text-[var(--sub)]">Travel &amp; Heritage</li>
                <li className="text-[var(--sub)]">Deep Tech &amp; AI</li>
                <li className="text-[var(--sub)]">Culinary Culture</li>
                <li className="text-[var(--sub)]">Slow Living</li>
                <li className="text-[var(--sub)]">Visual Arts</li>
              </ul>
            </div>
          </div>

          {/* Royal Dispatch Newsletter */}
          <div className="md:col-span-4">
            <h4 className="font-royal font-bold uppercase tracking-widest text-[var(--gold)] mb-2">
              The Royal Dispatch
            </h4>
            <p className="font-body text-xs text-[var(--sub)] mb-4">
              Receive handpicked brand briefs and creator spotlights directly to your inbox every Thursday.
            </p>

            {subscribed ? (
              <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 p-3 rounded-xl">
                <CheckCircle2 size={16} />
                <span>You are on the Royal Dispatch registry.</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex items-center gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="bg-[var(--panel)] border border-[var(--line)] rounded-full px-4 py-2.5 text-xs text-[var(--ink)] placeholder:text-[var(--sub)] outline-none focus:border-[var(--gold)] flex-1 min-w-0"
                />
                <button type="submit" className="btn-primary text-xs !py-2.5 !px-4 flex-shrink-0">
                  <span>Join</span>
                  <ArrowRight size={13} />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--sub)]">
          <div>© 2026 FAMONE MEDIAA · Crafted for India&apos;s Best Stories.</div>
          <div className="flex items-center gap-6">
            <span className="hover:text-[var(--gold)] cursor-pointer">Privacy Protocol</span>
            <span className="hover:text-[var(--gold)] cursor-pointer">Escrow Terms</span>
            <span className="hover:text-[var(--gold)] cursor-pointer">Creator Standards</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
