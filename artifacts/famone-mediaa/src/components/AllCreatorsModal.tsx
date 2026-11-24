import { useMemo, useState } from 'react';
import { Search, Sparkles, UserCheck, X } from 'lucide-react';
import { Category, Creator } from '../types';

interface AllCreatorsModalProps {
  isOpen: boolean;
  onClose: () => void;
  creators: Creator[];
  onSelectCreator: (c: Creator) => void;
}

export function AllCreatorsModal({
  isOpen,
  onClose,
  creators,
  onSelectCreator,
}: AllCreatorsModalProps) {
  const [activeCategory, setActiveCategory] = useState<Category>('All');
  const [search, setSearch] = useState('');

  const categories: Category[] = ['All', 'Travel', 'Tech', 'Lifestyle', 'Education', 'Food', 'Arts'];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return creators.filter((c) => {
      const matchCat = activeCategory === 'All' || c.category === activeCategory;
      const matchSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.handle.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [creators, activeCategory, search]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-overlay animate-in fade-in duration-200"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="modal-content-box !max-w-4xl"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full border border-[var(--line)] flex items-center justify-center text-[var(--sub)] hover:text-[var(--ink)] hover:border-[var(--gold)] transition-colors"
          aria-label="Close dialog"
        >
          <X size={16} />
        </button>

        <div className="mb-6">
          <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--gold)]">
            Courtyard Talent Roster
          </span>
          <h3 className="font-royal text-2xl sm:text-3xl font-bold text-[var(--ink)] mt-1">
            Explore All Creators
          </h3>
          <p className="text-xs text-[var(--sub)] mt-1">
            Discover verified voices across Indian storytelling traditions and digital media niches.
          </p>
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--gold)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, handle, city, or tags..."
              className="w-full bg-[var(--panel)] border border-[var(--line)] rounded-full pl-9 pr-4 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--sub)] outline-none focus:border-[var(--gold)]"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`chip-filter !text-[11px] !py-1.5 !px-3.5 whitespace-nowrap ${
                  activeCategory === cat ? 'active' : ''
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Creator List Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 max-h-[55vh] overflow-y-auto pr-1">
          {filtered.map((creator) => (
            <div
              key={creator.id}
              onClick={() => {
                onClose();
                onSelectCreator(creator);
              }}
              className="glass-panel p-4 rounded-xl cursor-pointer hover:border-[var(--gold)] flex items-center gap-3.5 transition-all group"
            >
              <div className="w-14 h-14 rounded-full overflow-hidden border border-[var(--gold)]/50 flex-shrink-0">
                <img
                  src={creator.image}
                  alt={creator.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-[var(--gold)] uppercase">
                    {creator.category}
                  </span>
                  <span className="text-[10px] text-[var(--sub)] font-semibold flex items-center gap-1">
                    <UserCheck size={11} className="text-[var(--gold)]" />
                    {creator.reach}
                  </span>
                </div>
                <h4 className="font-royal text-sm font-bold text-[var(--ink)] truncate group-hover:text-[var(--gold)] transition-colors">
                  {creator.name}
                </h4>
                <p className="text-[11px] text-[var(--sub)] font-mono truncate">{creator.handle}</p>
                <p className="text-[10px] text-[var(--sub)] mt-0.5">{creator.city}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
