import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Sparkles, UserCheck } from 'lucide-react';
import { Category, Creator } from '../types';

interface CreatorGalleryProps {
  creators: Creator[];
  selectedCategory: Category;
  onSelectCategory: (cat: Category) => void;
  onSelectCreator: (creator: Creator) => void;
  onViewAllCreators: () => void;
  searchQuery: string;
}

export function CreatorGallery({
  creators,
  selectedCategory,
  onSelectCategory,
  onSelectCreator,
  onViewAllCreators,
  searchQuery,
}: CreatorGalleryProps) {
  const [startIndex, setStartIndex] = useState(0);
  const [likedIds, setLikedIds] = useState<string[]>([]);

  const categories: Category[] = ['All', 'Travel', 'Tech', 'Lifestyle', 'Education', 'Food', 'Arts'];

  const filteredCreators = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return creators.filter((c) => {
      const matchesCategory = selectedCategory === 'All' || c.category === selectedCategory;
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.handle.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [creators, selectedCategory, searchQuery]);

  // Display 4 creators at a time on desktop
  const itemsPerPage = 4;
  const visibleCreators = useMemo(() => {
    if (filteredCreators.length <= itemsPerPage) return filteredCreators;
    return Array.from({ length: itemsPerPage }, (_, i) => {
      const idx = (startIndex + i) % filteredCreators.length;
      return filteredCreators[idx];
    });
  }, [filteredCreators, startIndex]);

  const handlePrev = () => {
    setStartIndex((prev) => (prev - 1 + filteredCreators.length) % Math.max(1, filteredCreators.length));
  };

  const handleNext = () => {
    setStartIndex((prev) => (prev + 1) % Math.max(1, filteredCreators.length));
  };

  const toggleLike = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setLikedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  return (
    <section
      id="creators"
      className="room-section py-24 sm:py-32 px-4 sm:px-6 lg:px-8 relative"
      aria-labelledby="gallery-title"
    >
      <div aria-hidden="true" className="room-bg-layer bg-day bg-gallery" />
      <div aria-hidden="true" className="room-bg-layer bg-night bg-gallery" />
      <div className="room-scrim scrim-gallery" />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-[var(--gold)] mb-3">
            <span>01 — The Gallery</span>
          </div>
          <h2
            id="gallery-title"
            className="font-royal text-3xl sm:text-5xl font-bold text-[var(--ink)] tracking-tight mb-4"
          >
            Meet the{' '}
            <span className="text-[var(--gold)] italic font-normal">Creators</span>
          </h2>
          <p className="font-body text-sm sm:text-base text-[var(--sub)] leading-relaxed">
            Explore diverse talent across niches and find the perfect creator for your brand.
          </p>
        </div>

        {/* Category Filters */}
        <div
          className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap mb-12"
          role="group"
          aria-label="Filter creators by category"
        >
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => {
                onSelectCategory(category);
                setStartIndex(0);
              }}
              className={`chip-filter ${selectedCategory === category ? 'active' : ''}`}
              aria-pressed={selectedCategory === category}
              data-testid={`filter-creator-${category.toLowerCase()}`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Creator Cards Grid */}
        {visibleCreators.length > 0 ? (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8"
            data-testid="creator-results"
          >
            {visibleCreators.map((creator) => {
              const isLiked = likedIds.includes(creator.id);
              return (
                <article
                  key={creator.id}
                  onClick={() => onSelectCreator(creator)}
                  className="creator-arch-card group cursor-pointer flex flex-col"
                  data-testid={`card-creator-${creator.id}`}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectCreator(creator);
                    }
                  }}
                >
                  {/* Portrait / Colonnade Arch View */}
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--sandstone)]/50">
                    <img
                      src={creator.image}
                      alt={`${creator.name}, ${creator.category} creator`}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />

                    {/* Gradient shadow overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-[var(--scene-bg)]/90 via-transparent to-transparent opacity-80" />

                    {/* Interactive Like Heart Button */}
                    <button
                      type="button"
                      onClick={(e) => toggleLike(e, creator.id)}
                      className={`like-heart-btn absolute top-4 right-4 z-10 ${
                        isLiked ? 'is-liked' : ''
                      }`}
                      aria-label={isLiked ? `Unlike ${creator.name}` : `Like ${creator.name}`}
                      aria-pressed={isLiked}
                    >
                      <Heart size={16} fill={isLiked ? 'currentColor' : 'none'} />
                    </button>

                    {/* Category pill on image */}
                    <div className="absolute bottom-3 left-4 z-10">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[var(--scene-bg)]/85 text-[var(--gold)] border border-[var(--line)]">
                        {creator.category}
                      </span>
                    </div>
                  </div>

                  {/* Creator Info Footer */}
                  <div className="p-5 flex flex-col justify-between flex-1 border-t border-[var(--line)]/60 bg-[var(--panel-solid)]">
                    <div>
                      <div className="text-xs font-semibold tracking-wider text-[var(--sub)] font-mono">
                        {creator.handle}
                      </div>
                      <h3 className="font-royal text-lg font-bold text-[var(--ink)] mt-1 group-hover:text-[var(--gold)] transition-colors">
                        {creator.name}
                      </h3>
                      <p className="text-xs text-[var(--sub)] mt-0.5">
                        {creator.city} · <span className="text-[var(--gold)]">{creator.engagement} eng.</span>
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[var(--line)]/40 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 text-[var(--ink)] font-semibold">
                        <UserCheck size={14} className="text-[var(--gold)]" />
                        <span>{creator.reach}</span>
                      </div>
                      <span className="text-[11px] text-[var(--gold)] font-medium flex items-center gap-1 group-hover:underline">
                        <span>Profile</span>
                        <Sparkles size={11} />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="glass-panel rounded-2xl p-12 text-center max-w-md mx-auto">
            <p className="text-base font-royal text-[var(--ink)] mb-3">No creators found</p>
            <p className="text-xs text-[var(--sub)] mb-6">
              We couldn&apos;t find anyone matching &ldquo;{searchQuery}&rdquo; in {selectedCategory}.
            </p>
            <button
              type="button"
              onClick={() => onSelectCategory('All')}
              className="btn-secondary text-xs"
            >
              Clear filters
            </button>
          </div>
        )}

        {/* Gallery Carousel Bottom Navigation */}
        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-6 border-t border-[var(--line)]/60 pt-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              disabled={filteredCreators.length <= itemsPerPage}
              className="w-10 h-10 rounded-full border border-[var(--line)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label="Previous creators"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={filteredCreators.length <= itemsPerPage}
              className="w-10 h-10 rounded-full border border-[var(--line)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label="Next creators"
            >
              <ChevronRight size={18} />
            </button>
            <span className="text-xs text-[var(--sub)] ml-3 font-medium">
              {filteredCreators.length} verified creators in this courtyard
            </span>
          </div>

          <button
            type="button"
            onClick={onViewAllCreators}
            className="btn-secondary text-xs !py-2.5 !px-5"
          >
            <span>View All Creators ({creators.length})</span>
          </button>
        </div>
      </div>
    </section>
  );
}
