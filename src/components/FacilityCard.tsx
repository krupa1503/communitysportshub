import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, Play } from 'lucide-react';
import { Facility } from '../types';
import { getFacilityCategoryTags } from '../data/seedData';
import { useCurrency } from '../context/CurrencyContext';
import { formatHourLabel } from '../utils/currency';
import { FacilityImage } from './FacilityImage';

export function FacilityCard({ facility }: { facility: Facility }) {
  const { formatPrice } = useCurrency();
  const isAvailable = facility.availabilityStatus === 'available';

  return (
    <article className="bg-white border border-neutral-200 rounded-xl overflow-hidden flex flex-col hover:border-forest-800/60 hover:shadow-md transition-all">
      <Link
        to={`/facilities/${facility.facilityId}?view=action`}
        className="group relative aspect-[16/10] bg-charcoal-900 overflow-hidden block"
      >
        <FacilityImage
          src={facility.imageUrls[0]}
          alt={facility.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/75 via-transparent to-transparent" />
        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-charcoal-950/85 border border-lime-accent/40 text-lime-accent text-[11px] font-semibold group-hover:bg-lime-accent group-hover:text-charcoal-950 transition-colors">
          <Play className="w-3 h-3 fill-current" />
          <span>Action Preview</span>
        </span>
      </Link>

      <div className="p-5 flex-1 flex flex-col space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
          <span className="truncate">
            {facility.sportCategory} · {getFacilityCategoryTags(facility)[0]}
          </span>
          <span
            className={`font-semibold shrink-0 ${
              isAvailable ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {isAvailable ? 'Available' : 'Maintenance'}
          </span>
        </div>

        <Link to={`/facilities/${facility.facilityId}`}>
          <h3 className="font-display text-2xl font-bold text-neutral-900 leading-tight hover:text-forest-900 transition-colors">
            {facility.name}
          </h3>
        </Link>

        <p className="text-xs text-neutral-600 line-clamp-2 leading-relaxed">
          {facility.shortDescription}
        </p>

        <div className="space-y-1.5 text-xs text-neutral-500 pt-1">
          <p className="flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 text-forest-800 shrink-0" />
            <span className="truncate">{facility.location}</span>
          </p>
          <p className="flex items-center gap-1.5 font-mono tabular-nums">
            <Clock className="w-3.5 h-3.5 text-forest-800 shrink-0" />
            <span>
              {formatHourLabel(facility.openingTime)} – {formatHourLabel(facility.closingTime)}
            </span>
          </p>
        </div>

        <div className="mt-auto pt-4 border-t border-neutral-100 flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-lg font-bold text-neutral-900 tabular-nums">
              {formatPrice(facility.pricePerHourINR)}
              <span className="text-xs font-sans font-normal text-neutral-500"> / hr</span>
            </p>
          </div>
          <Link
            to={`/facilities/${facility.facilityId}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-forest-900 text-white text-xs font-semibold rounded-lg hover:bg-forest-800 transition-colors whitespace-nowrap"
          >
            <span>Book Slot</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
