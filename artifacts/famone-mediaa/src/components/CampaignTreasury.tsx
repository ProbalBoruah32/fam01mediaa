import { useMemo, useState } from 'react';
import { ArrowRight, Calendar, DollarSign, Sparkles, Tag, Users } from 'lucide-react';
import { Campaign, Category } from '../types';

interface CampaignTreasuryProps {
  campaigns: Campaign[];
  selectedCategory: Category;
  onSelectCategory: (cat: Category) => void;
  onSelectCampaign: (campaign: Campaign) => void;
  searchQuery: string;
}

export function CampaignTreasury({
  campaigns,
  selectedCategory,
  onSelectCategory,
  onSelectCampaign,
  searchQuery,
}: CampaignTreasuryProps) {
  const categories: Category[] = ['All', 'Travel', 'Tech', 'Food', 'Lifestyle', 'Education', 'Arts'];

  const filteredCampaigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return campaigns.filter((item) => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        !q ||
        item.brand.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [campaigns, selectedCategory, searchQuery]);

  return (
    <section
      id="campaigns"
      className="room-section py-24 sm:py-32 px-4 sm:px-6 lg:px-8 relative"
      aria-labelledby="treasury-title"
    >
      <div aria-hidden="true" className="room-bg-layer bg-day bg-treasury" />
      <div aria-hidden="true" className="room-bg-layer bg-night bg-treasury" />
      <div className="room-scrim scrim-treasury" />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Section Header with Royal Velvet Banner */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-[var(--gold)] mb-3">
            <span>03 — The Campaign Treasury</span>
          </div>
          <h2
            id="treasury-title"
            className="font-royal text-3xl sm:text-5xl font-bold text-[var(--ink)] tracking-tight mb-4"
          >
            Featured <span className="text-[var(--gold)] italic font-normal">Campaigns</span>
          </h2>
          <p className="font-body text-sm sm:text-base text-[var(--sub)] leading-relaxed">
            Real brands. Real stories. Real impact. Step into curated open briefs from India&apos;s leading pioneers.
          </p>
        </div>

        {/* Category Filters */}
        <div
          className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap mb-12"
          role="group"
          aria-label="Filter campaigns by category"
        >
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => onSelectCategory(category)}
              className={`chip-filter ${selectedCategory === category ? 'active' : ''}`}
              aria-pressed={selectedCategory === category}
              data-testid={`filter-campaign-${category.toLowerCase()}`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Campaign Cards Grid */}
        {filteredCampaigns.length > 0 ? (
          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            data-testid="campaign-results"
          >
            {filteredCampaigns.map((item) => (
              <article
                key={item.id}
                onClick={() => onSelectCampaign(item)}
                className="campaign-treasury-card group cursor-pointer"
                data-testid={`card-campaign-${item.id}`}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCampaign(item);
                  }
                }}
              >
                {/* Visual Imagery */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--sandstone)]">
                  <img
                    src={item.image}
                    alt={`${item.category} campaign by ${item.brand}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[var(--scene-bg)]/90 via-transparent to-transparent opacity-80" />

                  {/* Brand Tag Top Left */}
                  <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--scene-bg)]/90 text-[var(--gold)] border border-[var(--gold)]/40 backdrop-blur-md">
                      {item.brand}
                    </span>
                  </div>

                  {/* Open Call Badge Top Right */}
                  <div className="absolute top-4 right-4 z-10 flex items-center gap-1 bg-emerald-950/80 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-medium backdrop-blur-md">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>{item.spotsLeft} Spots Open</span>
                  </div>

                  {/* Niche Tag Bottom Left */}
                  <div className="absolute bottom-3 left-4 z-10 flex items-center gap-1.5 text-xs text-[var(--gold)] font-medium">
                    <Tag size={13} />
                    <span>{item.category}</span>
                  </div>
                </div>

                {/* Campaign Body */}
                <div className="p-6 flex flex-col justify-between flex-1 bg-[var(--panel-solid)]">
                  <div>
                    <h3 className="font-royal text-xl font-bold text-[var(--ink)] group-hover:text-[var(--gold)] transition-colors mb-2.5 line-clamp-1">
                      {item.title}
                    </h3>
                    <p className="font-body text-xs sm:text-sm text-[var(--sub)] leading-relaxed line-clamp-3 mb-5">
                      {item.description}
                    </p>
                  </div>

                  <div>
                    {/* Meta Info: Fee & Deadline */}
                    <div className="pt-4 border-t border-[var(--line)]/50 flex items-center justify-between text-xs mb-5">
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider text-[var(--sub)]">
                          Creator Fee
                        </span>
                        <span className="font-royal font-bold text-sm text-[var(--gold)]">
                          {item.fee}
                        </span>
                      </div>
                      <div className="flex flex-col text-right">
                        <span className="text-[10px] uppercase tracking-wider text-[var(--sub)]">
                          Deadline
                        </span>
                        <span className="font-medium text-[var(--ink)]">{item.deadline}</span>
                      </div>
                    </div>

                    {/* View Campaign Button */}
                    <button
                      type="button"
                      className="btn-primary w-full justify-center text-xs !py-2.5 group-hover:shadow-md"
                    >
                      <span>View Campaign Brief</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="glass-panel rounded-2xl p-12 text-center max-w-md mx-auto">
            <p className="text-base font-royal text-[var(--ink)] mb-3">No campaigns found</p>
            <p className="text-xs text-[var(--sub)] mb-6">
              We couldn&apos;t find briefs matching &ldquo;{searchQuery}&rdquo; in {selectedCategory}.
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
      </div>
    </section>
  );
}
