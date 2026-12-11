import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Image as ImageIcon,
  Info,
  MapPin,
  Play,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Facility } from '../types';
import { getFacilityCategoryTags } from '../data/seedData';
import {
  fetchBookedHoursForDate,
  fetchFacilities,
  SERVICE_FEE_INR,
} from '../services/dataService';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import {
  addDaysISO,
  formatHourLabel,
  formatReadableDate,
  getTodayISO,
  hourToTime24,
  time24ToHour,
} from '../utils/currency';
import { FacilityImage } from '../components/FacilityImage';
import { SportActionStage } from '../components/SportActionStage';

export function FacilityDetailsPage() {
  const { facilityId } = useParams<{ facilityId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { formatPrice, config } = useCurrency();

  const [facility, setFacility] = useState<Facility | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [mediaMode, setMediaMode] = useState<'photo' | 'action'>(
    searchParams.get('view') === 'action' ? 'action' : 'photo'
  );

  const todayISO = getTodayISO();
  const [selectedDate, setSelectedDate] = useState<string>(addDaysISO(todayISO, 1));
  const [bookedHours, setBookedHours] = useState<number[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedStartHour, setSelectedStartHour] = useState<number | null>(null);
  const [duration, setDuration] = useState<number>(1);
  const [slotError, setSlotError] = useState<string>('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchFacilities(user?.authMode)
      .then((list) => {
        if (!active) return;
        const match = list.find((f) => f.facilityId === facilityId) || null;
        setFacility(match);
        setActiveImageIdx(0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [facilityId, user?.authMode]);

  useEffect(() => {
    setMediaMode(searchParams.get('view') === 'action' ? 'action' : 'photo');
  }, [facilityId, searchParams]);

  useEffect(() => {
    if (!facility) return;
    let active = true;
    setSlotsLoading(true);
    setSelectedStartHour(null);
    setSlotError('');
    fetchBookedHoursForDate(facility.facilityId, selectedDate, user?.authMode)
      .then((hours) => {
        if (active) setBookedHours(hours);
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [facility, selectedDate, user?.authMode]);

  const operatingHours = useMemo(() => {
    if (!facility) return [];
    const openH = time24ToHour(facility.openingTime);
    const closeH = time24ToHour(facility.closingTime);
    const hours: number[] = [];
    for (let h = openH; h < closeH; h++) {
      hours.push(h);
    }
    return hours;
  }, [facility]);

  const quickDates = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDaysISO(todayISO, i));
  }, [todayISO]);

  const currentHourNow = new Date().getHours();

  const isHourPast = (hr: number): boolean => {
    return selectedDate === todayISO && hr <= currentHourNow;
  };

  const isRangeAvailable = (startH: number, dur: number): boolean => {
    if (!facility) return false;
    const closeH = time24ToHour(facility.closingTime);
    if (startH + dur > closeH) return false;
    for (let i = 0; i < dur; i++) {
      const h = startH + i;
      if (bookedHours.includes(h) || isHourPast(h)) return false;
    }
    return true;
  };

  const handleSelectHour = (hr: number) => {
    setSlotError('');
    if (bookedHours.includes(hr) || isHourPast(hr)) return;
    setSelectedStartHour(hr);
    // Adjust duration down to 1 if current duration overlaps a booked hour
    if (!isRangeAvailable(hr, duration)) {
      setDuration(1);
      setSlotError(
        `Duration adjusted to 1 hour because a consecutive slot after ${formatHourLabel(
          hourToTime24(hr)
        )} is already reserved or past closing time.`
      );
    }
  };

  const handleDurationChange = (nextDur: number) => {
    setSlotError('');
    if (selectedStartHour !== null && !isRangeAvailable(selectedStartHour, nextDur)) {
      setSlotError(
        `A ${nextDur}-hour booking starting at ${formatHourLabel(
          hourToTime24(selectedStartHour)
        )} overlaps an unavailable slot or exceeds closing time.`
      );
      return;
    }
    setDuration(nextDur);
  };

  const handleProceedToCheckout = () => {
    if (!facility) return;
    if (facility.availabilityStatus !== 'available') {
      setSlotError('This facility is currently unavailable for reservations.');
      return;
    }
    if (selectedDate < todayISO) {
      setSlotError('Booking dates cannot be in the past.');
      return;
    }
    if (selectedStartHour === null) {
      setSlotError('Please select an available start time slot first.');
      return;
    }
    if (!isRangeAvailable(selectedStartHour, duration)) {
      setSlotError('The selected time window contains an unavailable slot.');
      return;
    }

    const params = new URLSearchParams({
      facilityId: facility.facilityId,
      date: selectedDate,
      startTime: hourToTime24(selectedStartHour),
      duration: String(duration),
    });

    navigate(`/booking/checkout?${params.toString()}`, {
      state: { initiatedFromFacility: true },
    });
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="animate-pulse space-y-6">
          <div className="h-6 bg-neutral-200 rounded w-40" />
          <div className="aspect-[16/7] bg-neutral-200 rounded-xl" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 h-64 bg-neutral-100 rounded-xl" />
            <div className="h-64 bg-neutral-100 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!facility) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-4xl font-bold text-neutral-900 mb-3">
          Facility Not Found
        </h1>
        <p className="text-sm text-neutral-600 mb-6">
          The sports ground you are looking for may have been removed or renamed.
        </p>
        <Link
          to="/facilities"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-forest-900 text-white text-sm font-semibold rounded-lg hover:bg-forest-800"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Explore Facilities</span>
        </Link>
      </div>
    );
  }

  const isAvailable = facility.availabilityStatus === 'available';
  const subtotalINR = facility.pricePerHourINR * duration;
  const totalINR = subtotalINR + SERVICE_FEE_INR;

  return (
    <div className="bg-neutral-50 min-h-screen pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-neutral-500 mb-5">
          <Link to="/facilities" className="inline-flex items-center gap-1 hover:text-forest-900">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Explore Facilities</span>
          </Link>
          <span aria-hidden="true">/</span>
          <span>{facility.sportCategory}</span>
          <span aria-hidden="true">/</span>
          <span className="text-neutral-900 font-medium truncate">{facility.name}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Gallery + Sport Action Animation + Facility Info */}
          <div className="lg:col-span-7 space-y-8">
            {/* Interactive Media Showcase: Venue Photo + Click-to-Play Sport Animation */}
            <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 bg-charcoal-950 text-white flex items-center justify-between gap-3 border-b border-white/10">
                <span className="text-xs font-semibold text-neutral-300 truncate">
                  {facility.sportCategory} Venue Showcase
                </span>
                <div className="inline-flex items-center gap-1 bg-white/10 p-0.5 rounded-lg shrink-0">
                  <button
                    type="button"
                    onClick={() => setMediaMode('photo')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      mediaMode === 'photo'
                        ? 'bg-white text-charcoal-950'
                        : 'text-neutral-300 hover:text-white'
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Venue Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaMode('action')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      mediaMode === 'action'
                        ? 'bg-lime-accent text-charcoal-950'
                        : 'text-neutral-300 hover:text-white'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Sport Action</span>
                  </button>
                </div>
              </div>

              {mediaMode === 'action' ? (
                <SportActionStage
                  sportCategory={facility.sportCategory}
                  facilityName={facility.name}
                />
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setMediaMode('action')}
                    aria-label={`Play ${facility.sportCategory} action animation`}
                    className="group aspect-[16/10] w-full bg-charcoal-900 relative overflow-hidden block text-left cursor-pointer"
                  >
                    <FacilityImage
                      src={facility.imageUrls[activeImageIdx] || facility.imageUrls[0]}
                      alt={facility.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-charcoal-950/75 via-charcoal-950/20 to-transparent" />
                    <div className="absolute bottom-3.5 right-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-charcoal-950/85 border border-lime-accent/50 text-lime-accent text-xs font-bold shadow-md group-hover:bg-lime-accent group-hover:text-charcoal-950 transition-colors">
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Click Image to Watch {facility.sportCategory} Action</span>
                    </div>
                  </button>
                  {facility.imageUrls.length > 1 && (
                    <div className="p-3 bg-white border-t border-neutral-100 flex items-center gap-3 overflow-x-auto">
                      {facility.imageUrls.map((url, idx) => (
                        <button
                          key={`${url}-${idx}`}
                          type="button"
                          onClick={() => setActiveImageIdx(idx)}
                          className={`relative w-24 aspect-[4/3] rounded-lg overflow-hidden shrink-0 border-2 transition-colors cursor-pointer ${
                            idx === activeImageIdx
                              ? 'border-forest-900'
                              : 'border-transparent opacity-70 hover:opacity-100'
                          }`}
                        >
                          <FacilityImage src={url} alt={`${facility.name} view ${idx + 1}`} />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Always-Visible Sport-Specific Action Stage when Photo is on top */}
            {mediaMode === 'photo' && (
              <div className="rounded-xl overflow-hidden border border-neutral-200 shadow-xs">
                <SportActionStage
                  sportCategory={facility.sportCategory}
                  facilityName={facility.name}
                />
              </div>
            )}

            {/* Overview */}
            <div className="bg-white border border-neutral-200 rounded-xl p-6 sm:p-8 space-y-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 mb-2">
                  <span
                    className={
                      isAvailable
                        ? 'text-emerald-700 font-semibold'
                        : 'text-amber-700 font-semibold'
                    }
                  >
                    {isAvailable
                      ? 'Available for Booking'
                      : facility.availabilityStatus === 'maintenance'
                        ? 'Under Maintenance'
                        : 'Currently Unavailable'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{facility.sportCategory}</span>
                  <span aria-hidden="true">·</span>
                  <span>{getFacilityCategoryTags(facility).join(' · ')}</span>
                  <span aria-hidden="true">·</span>
                  <span>{facility.location}</span>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-neutral-900 tracking-tight leading-none">
                  {facility.name}
                </h1>

                <p className="mt-3 text-sm text-neutral-600 flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-forest-800 shrink-0 mt-0.5" />
                  <span>{facility.address}</span>
                </p>
              </div>

              <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
                {facility.description}
              </p>

              {/* Key Specs Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-neutral-100">
                <div>
                  <p className="text-xs text-neutral-500 mb-1 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-forest-800" />
                    <span>Operating Hours</span>
                  </p>
                  <p className="text-sm font-semibold text-neutral-900 tabular-nums">
                    {formatHourLabel(facility.openingTime)} – {formatHourLabel(facility.closingTime)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-neutral-500 mb-1 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-forest-800" />
                    <span>Capacity</span>
                  </p>
                  <p className="text-sm font-semibold text-neutral-900">{facility.capacity}</p>
                </div>
                <div>
                  <p className="text-xs text-neutral-500 mb-1 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-forest-800" />
                    <span>Surface</span>
                  </p>
                  <p className="text-sm font-semibold text-neutral-900">{facility.surfaceType}</p>
                </div>
              </div>

              {/* Amenities */}
              <div className="pt-5 border-t border-neutral-100">
                <h2 className="font-display text-2xl font-bold text-neutral-900 mb-3">
                  Available Amenities
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-2.5 gap-x-4 text-sm text-neutral-700">
                  {facility.amenities.map((item) => (
                    <div key={item} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-forest-700 shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Facility Rules */}
              <div className="pt-5 border-t border-neutral-100">
                <h2 className="font-display text-2xl font-bold text-neutral-900 mb-3">
                  Facility Rules &amp; Guidelines
                </h2>
                <ul className="space-y-2 text-sm text-neutral-600 list-disc pl-5">
                  {facility.rules.map((rule, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {rule}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Right Column: Live Availability Calendar & Booking Widget */}
          <aside id="book" className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-6">
              {/* Rate Header */}
              <div className="flex items-baseline justify-between pb-4 border-b border-neutral-100">
                <div>
                  <p className="text-xs text-neutral-500">Hourly Ground Fee</p>
                  <p className="font-mono text-3xl font-bold text-neutral-900 tabular-nums mt-0.5">
                    {formatPrice(facility.pricePerHourINR)}
                    <span className="text-sm font-sans font-normal text-neutral-500"> / hour</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-mono text-neutral-600">{config.label}</p>
                  {config.code !== 'INR' && (
                    <p className="text-[11px] text-neutral-500 mt-0.5">{config.rateNote}</p>
                  )}
                </div>
              </div>

              {!isAvailable && (
                <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    This venue is currently marked as <strong>{facility.availabilityStatus}</strong>{' '}
                    by facility management and cannot accept new bookings.
                  </span>
                </div>
              )}

              {/* Step 1: Date Picker */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="booking-date-input"
                    className="text-xs font-semibold text-neutral-800 flex items-center gap-1.5"
                  >
                    <Calendar className="w-3.5 h-3.5 text-forest-800" />
                    <span>1. Select Booking Date</span>
                  </label>
                  <span className="text-xs text-neutral-500">{formatReadableDate(selectedDate)}</span>
                </div>

                <input
                  id="booking-date-input"
                  type="date"
                  min={todayISO}
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value >= todayISO) {
                      setSelectedDate(e.target.value);
                    }
                  }}
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-900 tabular-nums mb-2.5"
                />

                <div className="grid grid-cols-7 gap-1">
                  {quickDates.map((d) => {
                    const [, , dayNum] = d.split('-');
                    const dt = new Date(`${d}T12:00:00`);
                    const weekday = dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
                    const active = d === selectedDate;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSelectedDate(d)}
                        className={`py-2 rounded-lg text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-forest-900 text-white'
                            : 'bg-neutral-50 text-neutral-700 hover:bg-neutral-100 border border-neutral-200'
                        }`}
                      >
                        <span className="block text-[10px] opacity-75">{weekday}</span>
                        <span className="block text-xs font-mono font-semibold tabular-nums">
                          {dayNum}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Time Slots */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-neutral-800">
                    2. Select Start Time
                  </span>
                  <span className="text-[11px] text-neutral-500">
                    {operatingHours.length - bookedHours.length} slots open
                  </span>
                </div>

                {slotsLoading ? (
                  <div className="grid grid-cols-3 gap-2">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <div key={n} className="h-12 bg-neutral-100 rounded-lg animate-pulse" />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
                    {operatingHours.map((hr) => {
                      const isBooked = bookedHours.includes(hr);
                      const isPast = isHourPast(hr);
                      const isDisabled = isBooked || isPast || !isAvailable;
                      const isSelected =
                        selectedStartHour !== null &&
                        hr >= selectedStartHour &&
                        hr < selectedStartHour + duration;

                      return (
                        <button
                          key={hr}
                          type="button"
                          disabled={isDisabled}
                          onClick={() => handleSelectHour(hr)}
                          className={`px-2 py-2 rounded-lg border text-left transition-colors ${
                            isSelected
                              ? 'bg-forest-900 border-forest-900 text-white cursor-pointer'
                              : isBooked
                                ? 'bg-red-50/70 border-red-200 text-red-700 cursor-not-allowed'
                                : isPast
                                  ? 'bg-neutral-100 border-neutral-200 text-neutral-400 cursor-not-allowed'
                                  : 'bg-white border-neutral-200 text-neutral-900 hover:border-forest-800 hover:bg-neutral-50 cursor-pointer'
                          }`}
                        >
                          <span className="block font-mono text-xs font-semibold tabular-nums">
                            {formatHourLabel(hourToTime24(hr))}
                          </span>
                          <span
                            className={`block text-[10px] mt-0.5 ${
                              isSelected
                                ? 'text-lime-accent font-medium'
                                : isBooked
                                  ? 'text-red-600'
                                  : isPast
                                    ? 'text-neutral-400'
                                    : 'text-emerald-700'
                            }`}
                          >
                            {isSelected
                              ? 'Selected'
                              : isBooked
                                ? 'Booked'
                                : isPast
                                  ? 'Past'
                                  : 'Available'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Step 3: Duration */}
              <div>
                <span className="block text-xs font-semibold text-neutral-800 mb-2">
                  3. Select Duration
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {[1, 2, 3, 4].map((hrs) => {
                    const active = duration === hrs;
                    const wouldConflict =
                      selectedStartHour !== null && !isRangeAvailable(selectedStartHour, hrs);
                    return (
                      <button
                        key={hrs}
                        type="button"
                        disabled={!isAvailable || wouldConflict}
                        onClick={() => handleDurationChange(hrs)}
                        className={`py-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-forest-900 border-forest-900 text-white cursor-pointer'
                            : wouldConflict
                              ? 'bg-neutral-100 border-neutral-200 text-neutral-400 cursor-not-allowed'
                              : 'bg-white border-neutral-200 text-neutral-800 hover:border-forest-800 cursor-pointer'
                        }`}
                      >
                        {hrs} {hrs === 1 ? 'Hour' : 'Hours'}
                      </button>
                    );
                  })}
                </div>
              </div>

              {slotError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{slotError}</span>
                </div>
              )}

              {/* Price Summary */}
              <div className="pt-4 border-t border-neutral-200 space-y-2 text-sm">
                <div className="flex items-center justify-between text-neutral-600">
                  <span>
                    Ground fee ({duration} {duration === 1 ? 'hr' : 'hrs'} ×{' '}
                    {formatPrice(facility.pricePerHourINR)})
                  </span>
                  <span className="font-mono tabular-nums">{formatPrice(subtotalINR)}</span>
                </div>
                <div className="flex items-center justify-between text-neutral-600">
                  <span>Facility upkeep fee</span>
                  <span className="font-mono tabular-nums">{formatPrice(SERVICE_FEE_INR)}</span>
                </div>
                <div className="flex items-center justify-between text-base font-bold text-neutral-900 pt-2 border-t border-neutral-100">
                  <span>Estimated Total</span>
                  <span className="font-mono tabular-nums text-forest-900">
                    {formatPrice(totalINR)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={!isAvailable}
                onClick={handleProceedToCheckout}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 bg-lime-accent text-charcoal-950 text-sm font-bold rounded-lg hover:bg-lime-hover transition-colors disabled:bg-neutral-200 disabled:text-neutral-500 cursor-pointer"
              >
                <span>
                  {selectedStartHour !== null
                    ? `Book ${formatHourLabel(hourToTime24(selectedStartHour))} – ${formatHourLabel(
                        hourToTime24(selectedStartHour + duration)
                      )}`
                    : 'Book Now'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {!user && (
                <p className="text-xs text-neutral-500 flex items-center gap-1.5 justify-center">
                  <Info className="w-3.5 h-3.5 shrink-0" />
                  <span>You will sign in or choose a demo account on the next step.</span>
                </p>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
