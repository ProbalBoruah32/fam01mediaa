import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { CompassStar } from './CompassStar';
import { ThemeMode } from '../types';

interface NavbarProps {
  mode: ThemeMode;
  onToggleTheme: () => void;
  onOpenGetStarted: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export function Navbar({
  mode,
  onToggleTheme,
  onOpenGetStarted,
  searchQuery,
  onSearchChange,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const navLinks = [
    { label: 'Creators', href: '#creators' },
    { label: 'Brands', href: '#how-it-works' },
    { label: 'Campaigns', href: '#campaigns' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'About', href: '#community' },
  ];

  // Active section spy on scroll
  useEffect(() => {
    const sections = ['home', 'creators', 'how-it-works', 'campaigns', 'community'];
    const handleScroll = () => {
      const scrollPos = window.scrollY + 120;
      for (let i = sections.length - 1; i >= 0; i--) {
        const el = document.getElementById(sections[i]);
        if (el && el.offsetTop <= scrollPos) {
          setActiveSection(sections[i]);
          break;
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [searchOpen]);

  const scrollTo = (href: string) => {
    setMobileMenuOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--line)] bg-[var(--scene-bg)]/85 backdrop-blur-md transition-colors duration-500">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            scrollTo('#home');
          }}
          className="flex items-center gap-3 text-[var(--ink)] no-underline group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)] rounded-lg p-1"
          aria-label="FAMONE MEDIAA Home"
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

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Main navigation">
          {navLinks.map((link) => {
            const isActive = activeSection === link.href.substring(1);
            return (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollTo(link.href);
                }}
                className={`text-xs font-medium uppercase tracking-[0.12em] transition-colors duration-200 ${
                  isActive
                    ? 'text-[var(--gold)] font-bold border-b border-[var(--gold)] pb-1'
                    : 'text-[var(--sub)] hover:text-[var(--gold)]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Header Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Live Search Trigger & Input */}
          <div className="relative">
            {searchOpen ? (
              <div className="flex items-center bg-[var(--panel)] border border-[var(--gold)] rounded-full px-3 py-1.5 shadow-md">
                <Search size={14} className="text-[var(--gold)] mr-2 flex-shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search creators, tech, travel..."
                  className="bg-transparent border-none outline-none text-xs text-[var(--ink)] w-36 sm:w-56 placeholder:text-[var(--sub)]"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    onSearchChange('');
                  }}
                  className="text-[var(--sub)] hover:text-[var(--ink)] ml-1"
                  aria-label="Close search"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="w-9 h-9 rounded-full flex items-center justify-center border border-[var(--line)] bg-[var(--panel)] text-[var(--ink)] hover:text-[var(--gold)] hover:border-[var(--gold)] transition-colors"
                aria-label="Open search"
              >
                <Search size={15} />
              </button>
            )}
          </div>

          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--line)] bg-[var(--panel)] text-[var(--ink)] text-xs font-medium hover:border-[var(--gold)] transition-all duration-300"
            aria-label={`Switch to ${mode === 'day' ? 'Night' : 'Day'} View`}
            title={`Switch to ${mode === 'day' ? 'Night' : 'Day'} View`}
          >
            {mode === 'day' ? (
              <>
                <Moon size={14} className="text-[var(--gold)]" />
                <span className="hidden sm:inline">Night View</span>
              </>
            ) : (
              <>
                <Sun size={14} className="text-[var(--gold-bright)]" />
                <span className="hidden sm:inline">Day View</span>
              </>
            )}
          </button>

          {/* Get Started Button */}
          <button
            type="button"
            onClick={onOpenGetStarted}
            className="btn-primary text-xs !py-2 !px-4 hidden sm:inline-flex"
          >
            <span>Get Started</span>
            <ArrowRight size={13} />
          </button>

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden w-9 h-9 rounded-full flex items-center justify-center border border-[var(--line)] bg-[var(--panel)] text-[var(--ink)]"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[var(--line)] bg-[var(--scene-bg)] px-6 py-5 flex flex-col gap-4 animate-in slide-in-from-top duration-200">
          <nav className="flex flex-col gap-3" aria-label="Mobile navigation links">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollTo(link.href);
                }}
                className="text-sm font-medium tracking-wider uppercase text-[var(--ink)] hover:text-[var(--gold)] py-1.5 border-b border-[var(--line)]/50"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="pt-2 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenGetStarted();
              }}
              className="btn-primary w-full justify-center text-xs"
            >
              <span>Get Started</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
