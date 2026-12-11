import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, CreditCard, ShieldCheck, Wallet } from 'lucide-react';
import { Facility, PaymentMethod } from '../types';
import { createBooking, fetchFacilities, SERVICE_FEE_INR } from '../services/dataService';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import {
  formatHourLabel,
  formatReadableDate,
  hourToTime24,
  time24ToHour,
} from '../utils/currency';
import { FacilityImage } from '../components/FacilityImage';
import { SportsLoader } from '../components/SportsLoader';

export function BookingCheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currency, formatPrice } = useCurrency();
  const { showToast } = useToast();

  const facilityId = searchParams.get('facilityId') || '';
  const bookingDate = searchParams.get('date') || '';
  const startTime = searchParams.get('startTime') || '07:00';
  const duration = Math.max(1, Math.min(4, Number(searchParams.get('duration') || 1)));

  const [facility, setFacility] = useState<Facility | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('demo_upi');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchFacilities(user?.authMode)
      .then((list) => {
        if (active) {
          setFacility(list.find((f) => f.facilityId === facilityId) || null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [facilityId, user?.authMode]);

  if (loading) {
    return <SportsLoader label="Preparing checkout details..." />;
  }

  if (!facility || !bookingDate || !user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-4xl font-bold text-neutral-900">
          Incomplete Booking Selection
        </h1>
        <p className="text-sm text-neutral-600">
          Please choose a sports facility, date, and available time slot before proceeding to
          checkout.
        </p>
        <Link
          to="/facilities"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-forest-900 text-white text-sm font-semibold rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Explore Facilities</span>
        </Link>
      </div>
    );
  }

  const endTime = hourToTime24(time24ToHour(startTime) + duration);
  const subtotalINR = facility.pricePerHourINR * duration;
  const totalINR = subtotalINR + SERVICE_FEE_INR;

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (customerName.trim().length < 2) {
      setErrorMsg('Please enter the player or team lead name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const booking = await createBooking({
        facility,
        user,
        bookingDate,
        startTime,
        duration,
        customerName,
        customerEmail,
        customerPhone,
        notes,
        displayCurrency: currency,
        paymentMethod,
      });
      showToast(`Reservation ${booking.bookingId} confirmed!`, 'success');
      navigate(`/booking/confirmation/${booking.bookingId}`, { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-neutral-50 min-h-screen py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <Link
          to={`/facilities/${facility.facilityId}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-forest-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Change Date or Time Slot</span>
        </Link>

        <h1 className="font-display text-4xl font-extrabold text-neutral-900 tracking-tight">
          Complete Your Ground Reservation
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleConfirmBooking}
            className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6 space-y-6"
          >
            {errorMsg && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-neutral-900">
                1. Player &amp; Contact Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98450 00000"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Email Address (for QR receipt) *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Equipment request, team name, etc."
                  className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg resize-none"
                />
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-neutral-200">
              <h2 className="font-display text-2xl font-bold text-neutral-900">
                2. Payment Method
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    { id: 'demo_upi', label: 'Instant UPI (Demo)', icon: Wallet },
                    { id: 'demo_card', label: 'Card Payment (Demo)', icon: CreditCard },
                    { id: 'pay_at_venue', label: 'Pay at Venue', icon: ShieldCheck },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPaymentMethod(id)}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      paymentMethod === id
                        ? 'bg-forest-900 text-white border-forest-900'
                        : 'bg-neutral-50 text-neutral-800 border-neutral-200 hover:border-forest-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 mb-2" />
                    <span className="block text-xs font-semibold">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 bg-lime-accent text-charcoal-950 text-sm font-extrabold rounded-xl hover:bg-lime-hover transition-colors disabled:opacity-60 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Confirming Reservation...'
                  : `Confirm & Lock Slot · ${formatPrice(totalINR)}`}
              </span>
            </button>
          </form>

          <aside className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl overflow-hidden">
            <div className="aspect-[16/9] bg-charcoal-900">
              <FacilityImage src={facility.imageUrls[0]} alt={facility.name} />
            </div>
            <div className="p-6 space-y-4">
              <div>
                <p className="text-xs text-forest-800 font-semibold">{facility.sportCategory}</p>
                <h2 className="font-display text-2xl font-bold text-neutral-900 mt-0.5">
                  {facility.name}
                </h2>
                <p className="text-xs text-neutral-500 mt-1">{facility.location}</p>
              </div>

              <dl className="text-xs space-y-2 pt-3 border-t border-neutral-100">
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Date</dt>
                  <dd className="font-semibold text-neutral-900">
                    {formatReadableDate(bookingDate)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Time Slot</dt>
                  <dd className="font-mono font-semibold text-neutral-900 tabular-nums">
                    {formatHourLabel(startTime)} – {formatHourLabel(endTime)} ({duration} hr
                    {duration > 1 ? 's' : ''})
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Ground Fee</dt>
                  <dd className="font-mono tabular-nums text-neutral-800">
                    {formatPrice(subtotalINR)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Facility Upkeep Fee</dt>
                  <dd className="font-mono tabular-nums text-neutral-800">
                    {formatPrice(SERVICE_FEE_INR)}
                  </dd>
                </div>
                <div className="flex justify-between text-base font-bold text-neutral-900 pt-2 border-t border-neutral-200">
                  <dt>Total Payable</dt>
                  <dd className="font-mono text-forest-900 tabular-nums">
                    {formatPrice(totalINR)}
                  </dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
