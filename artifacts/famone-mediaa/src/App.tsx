import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, Check, Compass, Heart, Menu, Moon, Search, Sparkles, Sun, WalletCards, X } from 'lucide-react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient();
type Mode = 'day' | 'night';
type Audience = 'creator' | 'brand' | 'get-started' | 'campaign';
type Creator = { id: string; handle: string; name: string; category: string; reach: string; city: string; initial: string; image: string };
type Campaign = { id: string; brand: string; title: string; category: string; description: string; fee: string; deadline: string; image: string; };

const creators: Creator[] = [
  { id:'neha', handle:'@wanderwithneha', name:'Neha Kapoor', category:'Travel', reach:'2.1M', city:'Jaipur', initial:'N', image:'creator-travel.webp' },
  { id:'rohan', handle:'@thepbalcode', name:'Rohan Mehta', category:'Tech', reach:'1.5M', city:'Bengaluru', initial:'R', image:'creator-tech.webp' },
  { id:'aashi', handle:'@aestheticdiaries', name:'Aashi Verma', category:'Lifestyle', reach:'980K', city:'Mumbai', initial:'A', image:'creator-lifestyle.webp' },
  { id:'riya', handle:'@riyaoncanvas', name:'Riya Sen', category:'Arts', reach:'640K', city:'Kolkata', initial:'R', image:'creator-lifestyle.webp' },
  { id:'sana', handle:'@sanaeatslocal', name:'Sana Khan', category:'Food', reach:'812K', city:'Hyderabad', initial:'S', image:'creator-lifestyle.webp' },
  { id:'arjun', handle:'@arjunframes', name:'Arjun Rao', category:'Travel', reach:'1.2M', city:'Pune', initial:'A', image:'creator-travel.webp' },
  { id:'mira', handle:'@miraexplains', name:'Mira Iyer', category:'Education', reach:'756K', city:'Chennai', initial:'M', image:'creator-tech.webp' },
  { id:'kabir', handle:'@kabircreates', name:'Kabir Das', category:'Tech', reach:'590K', city:'Delhi', initial:'K', image:'creator-tech.webp' },
];
const campaigns: Campaign[] = [
  { id:'raahi', brand:'Raahi Travel Co.', title:'A slower kind of India', category:'Travel', description:'Tell the story of a place you return to. We are looking for thoughtful travel voices to map the quieter side of Rajasthan.', fee:'₹45,000–₹80,000', deadline:'Closes 28 June', image:'campaign-travel.webp' },
  { id:'orbit', brand:'Orbit Audio', title:'Soundtrack your everyday', category:'Tech', description:'Bring our new pocket speaker into the rituals, commutes and small celebrations that make a day yours.', fee:'₹32,000–₹60,000', deadline:'Closes 02 July', image:'campaign-tech.webp' },
  { id:'masala', brand:'Masala House', title:'Recipes with a little history', category:'Food', description:'Create a recipe-led short film celebrating the regional flavours and family stories behind Indian home cooking.', fee:'₹25,000–₹52,000', deadline:'Closes 05 July', image:'campaign-food.webp' },
  { id:'goodthings', brand:'Good Things Studio', title:'Make room for small joys', category:'Lifestyle', description:'A warm, personal campaign about the objects and habits that make a home feel like your own.', fee:'₹28,000–₹48,000', deadline:'Closes 09 July', image:'campaign-tech.webp' },
  { id:'learnwell', brand:'Learnwell', title:'One idea worth sharing', category:'Education', description:'Turn a useful idea into a clear, memorable story for the next generation of curious minds.', fee:'₹20,000–₹38,000', deadline:'Closes 12 July', image:'campaign-food.webp' },
  { id:'rang', brand:'Rang Atelier', title:'Colour outside the lines', category:'Arts', description:'A creator-led invitation to make, experiment and share what happens when there are no rules.', fee:'₹24,000–₹42,000', deadline:'Closes 15 July', image:'campaign-travel.webp' },
];
const creatorCategories = ['All','Travel','Tech','Lifestyle','Education','Food','Arts'];
const campaignCategories = ['All','Travel','Tech','Lifestyle','Food','Education','Arts'];
const navItems = [['Creators','#creators'],['Brands','#campaigns'],['Campaigns','#campaigns'],['How it works','#how-it-works'],['Our community','#community']];

function Home() {
  const [mode,setMode] = useState<Mode>(() => {
    try { return localStorage.getItem('famone-view') === 'night' ? 'night' : 'day'; } catch { return 'day'; }
  });
  const [mobileOpen,setMobileOpen] = useState(false);
  const [searchOpen,setSearchOpen] = useState(false);
  const [search,setSearch] = useState('');
  const [creatorCategory,setCreatorCategory] = useState('All');
  const [campaignCategory,setCampaignCategory] = useState('All');
  const [offset,setOffset] = useState(0);
  const [liked,setLiked] = useState<string[]>([]);
  const [modal,setModal] = useState<Audience|null>(null);
  const [selectedCampaign,setSelectedCampaign] = useState<Campaign|null>(null);
  const [submitted,setSubmitted] = useState(false);
  const [errors,setErrors] = useState<Record<string,string>>({});
  const searchRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement|null>(null);

  useEffect(() => { try { localStorage.setItem('famone-view',mode); } catch {} },[mode]);
  useEffect(() => {
    if (!modal) return;
    lastFocus.current = document.activeElement as HTMLElement;
    setSubmitted(false); setErrors({});
    const timer = window.setTimeout(() => closeButtonRef.current?.focus(),40);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setModal(null); setSelectedCampaign(null); }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]')];
        if (!focusable.length) return;
        if (event.shiftKey && document.activeElement === focusable[0]) { event.preventDefault(); focusable.at(-1)?.focus(); }
        else if (!event.shiftKey && document.activeElement === focusable.at(-1)) { event.preventDefault(); focusable[0].focus(); }
      }
    };
    window.addEventListener('keydown',onKey);
    return () => { clearTimeout(timer); window.removeEventListener('keydown',onKey); lastFocus.current?.focus(); };
  },[modal]);
  useEffect(() => { if (searchOpen) searchRef.current?.focus(); },[searchOpen]);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredCreators = useMemo(() => creators.filter(person =>
    (creatorCategory === 'All' || person.category === creatorCategory) &&
    (!normalizedSearch || `${person.name} ${person.handle} ${person.category} ${person.city}`.toLowerCase().includes(normalizedSearch))),[creatorCategory,normalizedSearch]);
  const filteredCampaigns = useMemo(() => campaigns.filter(item =>
    (campaignCategory === 'All' || item.category === campaignCategory) &&
    (!normalizedSearch || `${item.brand} ${item.title} ${item.category} ${item.description}`.toLowerCase().includes(normalizedSearch))),[campaignCategory,normalizedSearch]);
  const visibleCreators = useMemo(() => filteredCreators.length > 4 ? Array.from({length:4},(_,i)=>filteredCreators[(offset+i)%filteredCreators.length]) : filteredCreators,[filteredCreators,offset]);

  const openModal = (kind:Audience,campaign?:Campaign) => { setSelectedCampaign(campaign??null); setModal(kind); };
  const toggleLike = (id:string) => setLiked(current => current.includes(id) ? current.filter(item=>item!==id) : [...current,id]);
  const handleSubmit = (event:FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const nextErrors:Record<string,string> = {};
    const name=String(form.get('name')??'').trim();
    const email=String(form.get('email')??'').trim();
    const about=String(form.get('about')??'').trim();
    if(name.length<2) nextErrors.name='Please enter your name.';
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextErrors.email='Enter a valid email address.';
    if(about.length<10) nextErrors.about='Add a little more detail (at least 10 characters).';
    setErrors(nextErrors);
    if(Object.keys(nextErrors).length===0) setSubmitted(true);
  };
  const scrollTo = (id:string) => { setMobileOpen(false); document.querySelector(id)?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}); };
  const isCampaign = modal === 'campaign';
  const formTitle = modal === 'creator' ? 'Your next chapter starts here.' : modal === 'brand' ? 'Let’s find your people.' : 'Step into the courtyard.';
  const formIntro = modal === 'creator' ? 'Tell us what you make. We will send a note when your creator profile is ready.' : modal === 'brand' ? 'Share a little about your team and the stories you want to tell.' : 'A thoughtful introduction is all it takes to get things moving.';

  return (
    <main className={`site-shell ${mode}-view`} data-testid="page-home">
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#home" aria-label="FAMONE MEDIAA home" data-testid="link-home" onClick={(e)=>{e.preventDefault();scrollTo('#home');}}>
            <span className="brand-mark" aria-hidden="true">✳</span><span className="brand-word">FAMONE<br/>MEDIAA</span>
          </a>
          <nav className="nav-links" aria-label="Main navigation">
            {navItems.map(([label,href])=><a href={href} key={label} onClick={(e)=>{e.preventDefault();scrollTo(href);}} data-testid={`link-nav-${label.toLowerCase().replaceAll(' ','-')}`}>{label}</a>)}
          </nav>
          <div className="header-actions">
            <div className="search-wrap">
              <button type="button" className="icon-button" aria-label={searchOpen?'Close search':'Search creators and campaigns'} aria-expanded={searchOpen} onClick={()=>{setSearchOpen(!searchOpen);if(searchOpen)setSearch('');}} data-testid="button-search"><Search size={17}/></button>
              {searchOpen && <input ref={searchRef} className="search-input" type="search" aria-label="Search creators and campaigns" placeholder="Try travel, Neha, Orbit…" value={search} onChange={e=>setSearch(e.target.value)} data-testid="input-search"/>}
            </div>
            <button type="button" className="theme-switch" onClick={()=>setMode(mode==='day'?'night':'day')} aria-label={`Switch to ${mode==='day'?'night':'day'} view`} data-testid="button-theme-toggle">{mode==='day'?<Moon size={14}/>:<Sun size={14}/>}<span>{mode==='day'?'Night view':'Day view'}</span></button>
            <button className="button" onClick={()=>openModal('get-started')} data-testid="button-get-started">Get started <ArrowRight size={14}/></button>
            <button type="button" className="icon-button mobile-menu-button" aria-label={mobileOpen?'Close navigation':'Open navigation'} aria-expanded={mobileOpen} onClick={()=>setMobileOpen(!mobileOpen)} data-testid="button-mobile-menu">{mobileOpen?<X size={18}/>:<Menu size={18}/>}</button>
          </div>
        </div>
        {mobileOpen && <nav className="mobile-nav" aria-label="Mobile navigation">{navItems.map(([label,href])=><a href={href} key={label} onClick={e=>{e.preventDefault();scrollTo(href);}} data-testid={`mobile-link-${label.toLowerCase().replaceAll(' ','-')}`}>{label}</a>)}<button className="button" onClick={()=>{setMobileOpen(false);openModal('get-started');}} data-testid="mobile-button-get-started">Get started <ArrowRight size={14}/></button></nav>}
      </header>

      <section className="hero" id="home" aria-labelledby="hero-title">
        <div className="hero-scenes" aria-hidden="true"><span className="scene-day">Day courtyard</span><span className="scene-night">Lantern courtyard</span></div>
        <div className="hero-content">
          <div className="eyebrow"><span className="ornament">✧</span> India's creator collaboration courtyard <span className="ornament">✧</span></div>
          <h1 id="hero-title">Where <em>creators</em><br/>and brands create<br/>together.</h1>
          <p className="hero-copy">A meeting place for good ideas and the people who bring them to life. Find your next collaboration, right here.</p>
          <div className="hero-actions">
            <button className="button" onClick={()=>openModal('creator')} data-testid="button-hero-creator">I’m a creator <ArrowRight size={15}/></button>
            <button className="button outline" onClick={()=>openModal('brand')} data-testid="button-hero-brand"><Sparkles size={15}/> I’m a brand</button>
          </div>
          <div className="hero-foot"><span>Make something meaningful</span><ArrowDown size={13}/></div>
        </div>
      </section>

      <section className="section gallery-section" id="creators" aria-labelledby="creators-title">
        <div className="section-inner">
          <div className="section-heading"><span className="section-number">01 — THE GALLERY</span><h2 id="creators-title">Meet the creators</h2><p>Big ideas come from all kinds of places. Find the voice that feels right for your story.</p></div>
          <div className="filters" role="group" aria-label="Filter creators by category">{creatorCategories.map(category=><button key={category} className="filter-chip" aria-pressed={creatorCategory===category} onClick={()=>{setCreatorCategory(category);setOffset(0);}} data-testid={`filter-creator-${category.toLowerCase()}`}>{category}</button>)}</div>
          {visibleCreators.length ? <div className="creator-grid" data-testid="creator-results">{visibleCreators.map(person=><article className="creator-card" key={person.id} data-testid={`card-creator-${person.id}`}>
            <div className="portrait"><img src={`/images/${person.image}`} alt={`${person.name}, ${person.category} creator`} loading="lazy" decoding="async" data-testid={`img-creator-${person.id}`}/><span className="portrait-shape" aria-hidden="true">{person.initial}</span></div>
            <button className={`like-button ${liked.includes(person.id)?'liked':''}`} aria-label={`${liked.includes(person.id)?'Unlike':'Like'} ${person.name}`} aria-pressed={liked.includes(person.id)} onClick={()=>toggleLike(person.id)} data-testid={`button-like-${person.id}`}><Heart size={17} fill={liked.includes(person.id)?'currentColor':'none'}/></button>
            <div className="creator-detail"><div className="creator-handle">{person.handle}</div><div className="creator-info"><span>{person.category} · {person.city}</span><span>{person.reach}</span></div><div className="creator-category">{person.name}</div></div>
          </article>)}</div> : <div className="empty-state" data-testid="empty-creators"><Search size={21}/><p>No creators found. Try another name or category.</p><button className="button outline" onClick={()=>{setSearch('');setCreatorCategory('All');}} data-testid="button-clear-creator-filters">Clear filters</button></div>}
          <div className="gallery-bottom"><div className="carousel-arrows"><button className="icon-button" aria-label="Previous creators" onClick={()=>setOffset(i=>(i-1+filteredCreators.length)%Math.max(filteredCreators.length,1))} data-testid="button-creators-previous"><ArrowLeft size={16}/></button><button className="icon-button" aria-label="Next creators" onClick={()=>setOffset(i=>(i+1)%Math.max(filteredCreators.length,1))} data-testid="button-creators-next"><ArrowRight size={16}/></button></div><p>{filteredCreators.length} creators in this courtyard</p><button className="button outline" onClick={()=>{setCreatorCategory('All');scrollTo('#creators');}} data-testid="button-view-all-creators">Explore creators <ArrowRight size={14}/></button></div>
        </div>
      </section>

      <section className="section" id="how-it-works" aria-labelledby="how-title">
        <div className="section-inner">
          <div className="section-heading"><span className="section-number">02 — THE COLLABORATION CHAMBER</span><h2 id="how-title">Good things happen<br/>when we meet.</h2><p>From the first hello to the final story, the important things stay clear.</p></div>
          <div className="step-grid">
            <article className="step-card" data-step="01"><div className="step-icon"><Compass size={23}/></div><h3>Discover</h3><p>Browse creators and campaigns with a point of view. Find the right fit, not just a big number.</p></article>
            <article className="step-card" data-step="02"><div className="step-icon"><Sparkles size={23}/></div><h3>Collaborate</h3><p>Start a conversation, shape the brief together and make space for the best idea to emerge.</p></article>
            <article className="step-card" data-step="03"><div className="step-icon"><WalletCards size={23}/></div><h3>Get paid</h3><p>Agree on the details up front. Create work you are proud of and know where you stand.</p></article>
          </div>
        </div>
      </section>

      <section className="section campaign-section" id="campaigns" aria-labelledby="campaign-title">
        <div className="section-inner">
          <div className="section-heading"><span className="section-number">03 — THE CAMPAIGN TREASURY</span><h2 id="campaign-title">An idea worth<br/>opening the door for.</h2><p>Real briefs from brands building something with care. Your next good story might be here.</p></div>
          <div className="filters" role="group" aria-label="Filter campaigns by category">{campaignCategories.map(category=><button key={category} className="filter-chip" aria-pressed={campaignCategory===category} onClick={()=>setCampaignCategory(category)} data-testid={`filter-campaign-${category.toLowerCase()}`}>{category}</button>)}</div>
          {filteredCampaigns.length ? <div className="campaign-grid" data-testid="campaign-results">{filteredCampaigns.map(item=><article className="campaign-card" key={item.id} data-testid={`card-campaign-${item.id}`}>
            <div className="campaign-art"><img src={`/images/${item.image}`} alt={`${item.category} campaign by ${item.brand}`} loading="lazy" decoding="async" data-testid={`img-campaign-${item.id}`}/><span>{item.category} · open call</span></div>
            <div className="campaign-body"><div className="campaign-brand">{item.brand}</div><h3>{item.title}</h3><p>{item.description}</p><div className="campaign-meta"><span>{item.fee}</span><span>{item.deadline}</span></div><button className="button outline" onClick={()=>openModal('campaign',item)} data-testid={`button-campaign-details-${item.id}`}>View campaign <ArrowRight size={14}/></button></div>
          </article>)}</div> : <div className="empty-state" data-testid="empty-campaigns"><Search size={21}/><p>No campaigns match that search. Try another category.</p><button className="button outline" onClick={()=>{setSearch('');setCampaignCategory('All');}} data-testid="button-clear-campaign-filters">Clear filters</button></div>}
        </div>
      </section>

      <section className="section" id="community" aria-labelledby="community-title">
        <div className="section-inner community">
          <div className="community-copy"><span className="section-number">04 — A GROWING COMMUNITY</span><h2 id="community-title">The best work<br/>feels like a meeting<br/>of minds.</h2><p>More than a marketplace, this is a place to build lasting creative partnerships — with room for every voice, city and curious idea.</p><div className="stat-row"><div className="stat"><strong>8,400+</strong><span>Creator voices</span></div><div className="stat"><strong>260+</strong><span>Brand partners</span></div></div></div>
          <div className="quote-stack">
            <article className="quote-card"><div className="quote-mark">“</div><blockquote>For the first time, the brief felt like an invitation instead of a checklist. We made something that sounded like me.</blockquote><div className="quote-by"><span className="quote-avatar">NK</span><span><strong>Neha Kapoor</strong><br/>Travel storyteller, Jaipur</span></div></article>
            <article className="quote-card"><div className="quote-mark">“</div><blockquote>We found a creator who understood the feeling behind our product. The campaign did the rest.</blockquote><div className="quote-by"><span className="quote-avatar">AM</span><span><strong>Aditya Menon</strong><br/>Brand lead, Good Things Studio</span></div></article>
          </div>
        </div>
      </section>

      <section className="invitation" aria-labelledby="invite-title">
        <span className="eyebrow">Come on in</span><h2 id="invite-title">There’s room for your story here.</h2><p>Bring the idea you can’t stop thinking about.</p>
        <div className="invite-actions"><button className="button" onClick={()=>openModal('creator')} data-testid="button-invite-creator">Join as a creator <ArrowRight size={14}/></button><button className="button outline" onClick={()=>openModal('brand')} data-testid="button-invite-brand">Find your creators <ArrowRight size={14}/></button></div>
      </section>
      <footer className="footer"><a className="brand" href="#home" onClick={e=>{e.preventDefault();scrollTo('#home');}} data-testid="footer-link-home"><span className="brand-mark" aria-hidden="true">✳</span><span className="brand-word">FAMONE<br/>MEDIAA</span></a><small>© 2025 FAMONE MEDIAA · Made for good stories.</small><div className="footer-links"><a href="#creators" onClick={e=>{e.preventDefault();scrollTo('#creators');}} data-testid="footer-link-creators">Creators</a><a href="#campaigns" onClick={e=>{e.preventDefault();scrollTo('#campaigns');}} data-testid="footer-link-campaigns">Campaigns</a><a href="#how-it-works" onClick={e=>{e.preventDefault();scrollTo('#how-it-works');}} data-testid="footer-link-how-it-works">How it works</a></div></footer>

      {modal && <div className="modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget){setModal(null);setSelectedCampaign(null);}}} data-testid="dialog-backdrop">
        <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" aria-describedby="dialog-description" ref={dialogRef} data-testid="dialog-content">
          <button className="icon-button dialog-close" ref={closeButtonRef} aria-label="Close dialog" onClick={()=>{setModal(null);setSelectedCampaign(null);}} data-testid="button-dialog-close"><X size={17}/></button>
          {isCampaign && selectedCampaign ? <CampaignDialog campaign={selectedCampaign} onJoin={()=>setModal('creator')}/> : submitted ? <div className="success-panel" role="status" data-testid="status-form-success"><div className="success-icon"><Check size={24}/></div><h2 id="dialog-title">You’re on our list.</h2><p id="dialog-description">Thanks for the introduction. We’ll be in touch soon with a personal next step.</p><button className="button" onClick={()=>setModal(null)} data-testid="button-success-done">Back to the courtyard</button></div> : <><span className="eyebrow">{modal==='creator'?'Creator welcome':modal==='brand'?'Brand invitation':'A good first hello'}</span><h2 id="dialog-title">{formTitle}</h2><p id="dialog-description">{formIntro}</p><form onSubmit={handleSubmit} noValidate className="form-grid" data-testid="form-introduction">
            <div className="field"><label htmlFor="intro-name">Your name</label><input id="intro-name" name="name" autoComplete="name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name?'error-name':undefined} data-testid="input-name"/>{errors.name&&<div id="error-name" className="field-error">{errors.name}</div>}</div>
            <div className="field"><label htmlFor="intro-email">Email address</label><input id="intro-email" name="email" type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email?'error-email':undefined} data-testid="input-email"/>{errors.email&&<div id="error-email" className="field-error">{errors.email}</div>}</div>
            <div className="field"><label htmlFor="intro-about">{modal==='brand'?'What are you looking to create?':'What do you make?'}</label><textarea id="intro-about" name="about" placeholder="A little about you, your work, or your next idea…" aria-invalid={Boolean(errors.about)} aria-describedby={errors.about?'error-about':undefined} data-testid="input-about"/>{errors.about&&<div id="error-about" className="field-error">{errors.about}</div>}</div>
            <div className="field"><label htmlFor="intro-category">Your world</label><select id="intro-category" name="category" defaultValue=""><option value="" disabled>Choose a category</option>{creatorCategories.slice(1).map(category=><option key={category}>{category}</option>)}</select></div>
            <button className="button" type="submit" data-testid="button-submit-introduction">Send introduction <ArrowRight size={14}/></button>
          </form></>}
        </div>
      </div>}
    </main>
  );
}

function CampaignDialog({campaign,onJoin}:{campaign:Campaign;onJoin:()=>void}) {
  return <div data-testid={`campaign-detail-${campaign.id}`}><span className="eyebrow">{campaign.brand} · {campaign.category}</span><h2 id="dialog-title">{campaign.title}</h2><p id="dialog-description">{campaign.description}</p><div className="form-grid"><div className="campaign-meta"><span>Creator fee</span><strong>{campaign.fee}</strong></div><div className="campaign-meta"><span>Application window</span><strong>{campaign.deadline}</strong></div><p>We welcome original perspectives, thoughtful storytelling and creators who care about the details. Share your interest and we’ll help you take it from there.</p><button className="button" onClick={onJoin} data-testid={`button-apply-${campaign.id}`}>I’m interested <ArrowRight size={14}/></button></div></div>;
}
function RoutedErrorBoundary({children}:{children:ReactNode}) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}
function Router() {
  return <RoutedErrorBoundary><Switch><Route path="/" component={Home}/><Route component={NotFound}/></Switch></RoutedErrorBoundary>;
}
function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/,'')}><Router/></WouterRouter><Toaster/></TooltipProvider></QueryClientProvider>;
}
export default App;
