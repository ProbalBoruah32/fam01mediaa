import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/toaster';
import { ErrorBoundary } from '@/components/error-boundary';
import NotFound from '@/pages/not-found';

import { Navbar } from '@/components/Navbar';
import { Hero } from '@/components/Hero';
import { CreatorGallery } from '@/components/CreatorGallery';
import { CollaborationChamber } from '@/components/CollaborationChamber';
import { CampaignTreasury } from '@/components/CampaignTreasury';
import { CommunityCourtyard } from '@/components/CommunityCourtyard';
import { Footer } from '@/components/Footer';
import { Modals } from '@/components/Modals';
import { AllCreatorsModal } from '@/components/AllCreatorsModal';

import { CAMPAIGNS, CREATORS } from '@/data/sampleData';
import { Campaign, Category, Creator, ModalState, ThemeMode } from '@/types';

const queryClient = new QueryClient();

function HomePage() {
  // Theme state: Day vs Night view, persisted in localStorage
  const [mode, setMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('famone-theme');
      if (saved === 'night' || saved === 'day') return saved;
      // Default to Day View as requested
      return 'day';
    } catch {
      return 'day';
    }
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [creatorCategory, setCreatorCategory] = useState<Category>('All');
  const [campaignCategory, setCampaignCategory] = useState<Category>('All');
  const [modalState, setModalState] = useState<ModalState>(null);
  const [allCreatorsOpen, setAllCreatorsOpen] = useState(false);

  // Sync theme with localStorage and root classes
  useEffect(() => {
    try {
      localStorage.setItem('famone-theme', mode);
    } catch {}

    const root = document.documentElement;
    if (mode === 'night') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
  }, [mode]);

  const toggleTheme = () => {
    setMode((prev) => (prev === 'day' ? 'night' : 'day'));
  };

  const scrollTo = (id: string) => {
    const el = document.querySelector(id);
    if (el) {
      el.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }
  };

  return (
    <main className={`site-shell ${mode}-view min-h-screen`} data-testid="page-home">
      {/* Continuous royal carpet spine line flowing down the page */}
      <div className="carpet-spine" aria-hidden="true" />

      {/* Global Navbar */}
      <Navbar
        mode={mode}
        onToggleTheme={toggleTheme}
        onOpenGetStarted={() => setModalState({ type: 'get-started' })}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* Room 1: Grand Entrance — Hero */}
      <Hero
        onCreatorClick={() => setModalState({ type: 'creator-join' })}
        onBrandClick={() => setModalState({ type: 'brand-inquiry' })}
        onScrollDown={() => scrollTo('#creators')}
      />

      {/* Room 2: Creator Gallery */}
      <CreatorGallery
        creators={CREATORS}
        selectedCategory={creatorCategory}
        onSelectCategory={setCreatorCategory}
        onSelectCreator={(c: Creator) => setModalState({ type: 'creator-profile', creator: c })}
        onViewAllCreators={() => setAllCreatorsOpen(true)}
        searchQuery={searchQuery}
      />

      {/* Room 3: Collaboration Chamber (How It Works) */}
      <CollaborationChamber
        onLearnMore={() => setModalState({ type: 'get-started', defaultRole: 'brand' })}
      />

      {/* Room 4: Campaign Treasury */}
      <CampaignTreasury
        campaigns={CAMPAIGNS}
        selectedCategory={campaignCategory}
        onSelectCategory={setCampaignCategory}
        onSelectCampaign={(c: Campaign) => setModalState({ type: 'campaign', campaign: c })}
        searchQuery={searchQuery}
      />

      {/* Room 5: Community Courtyard & Celestial Rotunda */}
      <CommunityCourtyard
        onJoinAsCreator={() => setModalState({ type: 'creator-join' })}
        onJoinAsBrand={() => setModalState({ type: 'brand-inquiry' })}
      />

      {/* Global Palace Footer */}
      <Footer />

      {/* Interactive Modals */}
      <Modals
        modalState={modalState}
        onClose={() => setModalState(null)}
        onOpenGetStarted={(role) => setModalState({ type: 'get-started', defaultRole: role })}
        allCreators={CREATORS}
        onSelectCreator={(c) => setModalState({ type: 'creator-profile', creator: c })}
      />

      {/* Full Talent Roster Modal */}
      <AllCreatorsModal
        isOpen={allCreatorsOpen}
        onClose={() => setAllCreatorsOpen(false)}
        creators={CREATORS}
        onSelectCreator={(c) => setModalState({ type: 'creator-profile', creator: c })}
      />
    </main>
  );
}

function Router() {
  return (
    <ErrorBoundary>
      <Switch>
        <Route path="/" component={HomePage} />
        <Route component={NotFound} />
      </Switch>
    </ErrorBoundary>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
