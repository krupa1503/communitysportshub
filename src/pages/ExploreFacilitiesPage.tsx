import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { Facility, FacilityCategoryTag, SportCategory } from '../types';
import {
  ALL_FACILITY_CATEGORY_TAGS,
  ALL_SPORT_CATEGORIES,
  getFacilityCategoryTags,
} from '../data/seedData';
import { fetchFacilities } from '../services/dataService';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { FacilityCard } from '../components/FacilityCard';
import { SportsLoader } from '../components/SportsLoader';

const SPORTS: ('All' | SportCategory)[] = ['All', ...ALL_SPORT_CATEGORIES];
const CATEGORIES: ('All' | FacilityCategoryTag)[] = ['All', ...ALL_FACILITY_CATEGORY_TAGS];

type PriceBand = 'all' | 'budget' | 'mid' | 'premium';
type AvailFilter = 'all' | 'available' | 'unavailable';

export function ExploreFacilitiesPage() {
  const { user } = useAuth();
  const { formatPrice, config } = useCurrency();
  const [searchParams, setSearchParams] = useSearchParams();

  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);

  const initialSport = (searchParams.get('sport') as 'All' | SportCategory) || 'All';
  const initialCategory = (searchParams.get('category') as 'All' | FacilityCategoryTag) || 'All';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | FacilityCategoryTag>(
    CATEGORIES.includes(initialCategory) ? initialCategory : 'All'
  );
  const [selectedSport, setSelectedSport] = useState<'All' | SportCategory>(
    SPORTS.includes(initialSport) ? initialSport : 'All'
  );
  const [selectedLocation, setSelectedLocation] = useState('All');
  const [priceBand, setPriceBand] = useState<PriceBand>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailFilter>('all');

  useEffect(() => {
    const paramSport = searchParams.get('sport') as 'All' | SportCategory | null;
    const paramCategory = searchParams.get('category') as 'All' | FacilityCategoryTag | null;
    if (paramSport && SPORTS.includes(paramSport)) {
      setSelectedSport(paramSport);
    } else if (!paramSport) {
      setSelectedSport('All');
    }
    if (paramCategory && CATEGORIES.includes(paramCategory)) {
      setSelectedCategory(paramCategory);
    } else if (!paramCategory) {
      setSelectedCategory('All');
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchFacilities(user?.authMode)
      .then((list) => {
        if (active) setFacilities(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.authMode]);

  const locations = useMemo(() => {
    const set = new Set(facilities.map((f) => f.location));
    return ['All', ...Array.from(set).sort()];
  }, [facilities]);

  const filteredFacilities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return facilities.filter((f) => {
      if (q) {
        const tagsText = getFacilityCategoryTags(f).join(' ');
        const hay =
          `${f.name} ${f.sportCategory} ${tagsText} ${f.location} ${f.address}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (selectedCategory !== 'All') {
        const tags = getFacilityCategoryTags(f);
        if (!tags.includes(selectedCategory)) return false;
      }
      if (selectedSport !== 'All' && f.sportCategory !== selectedSport) return false;
      if (selectedLocation !== 'All' && f.location !== selectedLocation) return false;

      if (priceBand === 'budget' && f.pricePerHourINR > 450) return false;
      if (priceBand === 'mid' && (f.pricePerHourINR < 451 || f.pricePerHourINR > 800)) return false;
      if (priceBand === 'premium' && f.pricePerHourINR <= 800) return false;

      if (availabilityFilter === 'available' && f.availabilityStatus !== 'available') return false;
      if (availabilityFilter === 'unavailable' && f.availabilityStatus === 'available')
        return false;

      return true;
    });
  }, [
    facilities,
    searchQuery,
    selectedCategory,
    selectedSport,
    selectedLocation,
    priceBand,
    availabilityFilter,
  ]);

  const syncUrlParams = (
    nextCategory: 'All' | FacilityCategoryTag,
    nextSport: 'All' | SportCategory
  ) => {
    const next = new URLSearchParams();
    if (nextCategory !== 'All') next.set('category', nextCategory);
    if (nextSport !== 'All') next.set('sport', nextSport);
    setSearchParams(next, { replace: true });
  };

  const handleCategoryChange = (cat: 'All' | FacilityCategoryTag) => {
    setSelectedCategory(cat);
    syncUrlParams(cat, selectedSport);
  };

  const handleSportChange = (sport: 'All' | SportCategory) => {
    setSelectedSport(sport);
    syncUrlParams(selectedCategory, sport);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedSport('All');
    setSelectedLocation('All');
    setPriceBand('all');
    setAvailabilityFilter('all');
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedSport !== 'All' ||
    selectedLocation !== 'All' ||
    priceBand !== 'all' ||
    availabilityFilter !== 'all';

  return (
    <div className="bg-neutral-50 min-h-screen pb-20">
      {/* Dark Charcoal Page Header */}
      <section className="bg-charcoal-950 text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
            Explore Sports Facilities
          </h1>
          <p className="text-sm sm:text-base text-neutral-300 mt-2 max-w-2xl">
            Browse all {facilities.length || 18} verified community grounds, courts, pools, and
            arenas. Click any facility image to experience its sport-specific action preview. Rates
            convert live to <span className="font-mono text-lime-accent">{config.label}</span>
            {config.code !== 'INR' ? ` (${config.rateNote})` : ''}.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Filter Controls Bar */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5 mb-8 space-y-5">
          {/* 6 Category Filter Tabs */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-2">
              Category
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryChange(cat)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-forest-900 text-white'
                        : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
                  >
                    {cat === 'All' ? 'All Categories' : cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search & Dropdown Filters (including all 18 Sports selector) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 pt-4 border-t border-neutral-100">
            <div className="lg:col-span-3 relative">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sport, venue, or area..."
                aria-label="Search facilities"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-900"
              />
            </div>

            <div className="lg:col-span-3">
              <select
                value={selectedSport}
                onChange={(e) => handleSportChange(e.target.value as 'All' | SportCategory)}
                aria-label="Filter by specific sport"
                className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-forest-900"
              >
                {SPORTS.map((sport) => (
                  <option key={sport} value={sport}>
                    {sport === 'All' ? `All 18 Sports` : sport}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                aria-label="Filter by location"
                className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-forest-900"
              >
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc === 'All' ? 'All Locations' : loc}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={priceBand}
                onChange={(e) => setPriceBand(e.target.value as PriceBand)}
                aria-label="Filter by hourly price range"
                className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-forest-900"
              >
                <option value="all">Any Price</option>
                <option value="budget">Up to {formatPrice(450)} / hr</option>
                <option value="mid">
                  {formatPrice(451)} – {formatPrice(800)} / hr
                </option>
                <option value="premium">Above {formatPrice(800)} / hr</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value as AvailFilter)}
                aria-label="Filter by availability"
                className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-forest-900"
              >
                <option value="all">All Statuses</option>
                <option value="available">Available Only</option>
                <option value="unavailable">Maintenance / Closed</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                Showing {filteredFacilities.length} of {facilities.length} facilities
              </span>
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-semibold text-forest-900 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Results Grid */}
        {loading ? (
          <SportsLoader label="Loading all sports facilities..." />
        ) : filteredFacilities.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-12 text-center">
            <h2 className="font-display text-2xl font-bold text-neutral-900 mb-2">
              No Matching Facilities Found
            </h2>
            <p className="text-sm text-neutral-600 mb-6 max-w-md mx-auto">
              Try broadening your category, sport filter, location, or price range to discover
              available community grounds.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 bg-forest-900 text-white text-sm font-semibold rounded-lg hover:bg-forest-800 transition-colors cursor-pointer"
            >
              Show All Facilities
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredFacilities.map((facility) => (
              <FacilityCard key={facility.facilityId} facility={facility} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
