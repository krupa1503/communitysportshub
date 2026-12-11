import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Compass, QrCode, XCircle } from 'lucide-react';
import { Booking } from '../types';
import { cancelUserBooking, fetchBookingsForUser } from '../services/dataService';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { formatHourLabel, formatReadableDate } from '../utils/currency';
import { SportsLoader } from '../components/SportsLoader';

export function UserDashboardPage() {
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const { showToast } = useToast();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  const loadBookings = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await fetchBookingsForUser(user);
      setBookings(list);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleCancel = async (b: Booking) => {
    if (!user) return;
    const updated = await cancelUserBooking(b, user);
    setBookings((prev) => prev.map((item) => (item.bookingId === updated.bookingId ? updated : item)));
    showToast(`Booking ${updated.bookingId} cancelled and slot released.`, 'info');
  };

  if (!user) return null;

  const activeCount = bookings.filter(
    (b) => b.bookingStatus === 'confirmed' || b.bookingStatus === 'pending'
  ).length;
  const totalSpentINR = bookings
    .filter((b) => b.bookingStatus !== 'cancelled' && b.paymentStatus === 'paid_demo')
    .reduce((sum, b) => sum + b.totalAmountINR, 0);

  return (
    <div className="bg-neutral-50 min-h-screen pb-16">
      <section className="bg-charcoal-950 text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-lime-accent uppercase tracking-widest">
              Player Dashboard
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-white mt-1">
              Welcome, {user.fullName}
            </h1>
            <p className="text-sm text-neutral-300 mt-1">{user.email}</p>
          </div>
          <Link
            to="/facilities"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-lime-accent text-charcoal-950 text-xs font-extrabold rounded-lg hover:bg-lime-hover transition-colors whitespace-nowrap"
          >
            <Compass className="w-4 h-4" />
            <span>Explore &amp; Book Grounds</span>
          </Link>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-neutral-200 rounded-xl p-5">
            <p className="text-xs text-neutral-500">Total Bookings</p>
            <p className="font-display text-3xl font-extrabold text-neutral-900 mt-1 tabular-nums">
              {bookings.length}
            </p>
          </div>
          <div className="bg-white border border-neutral-200 rounded-xl p-5">
            <p className="text-xs text-neutral-500">Active Upcoming Slots</p>
            <p className="font-display text-3xl font-extrabold text-forest-900 mt-1 tabular-nums">
              {activeCount}
            </p>
          </div>
          <div className="bg-white border border-neutral-200 rounded-xl p-5">
            <p className="text-xs text-neutral-500">Total Booking Spend</p>
            <p className="font-mono text-2xl font-bold text-neutral-900 mt-1 tabular-nums">
              {formatPrice(totalSpentINR)}
            </p>
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-neutral-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-forest-900" />
              <span>My Reservations</span>
            </h2>
          </div>

          {loading ? (
            <SportsLoader label="Loading your bookings..." />
          ) : bookings.length === 0 ? (
            <div className="p-12 text-center space-y-4">
              <p className="text-sm text-neutral-600">You have not booked any sports grounds yet.</p>
              <Link
                to="/facilities"
                className="inline-flex items-center px-5 py-2.5 bg-forest-900 text-white text-xs font-semibold rounded-lg"
              >
                Browse 18 Sports Facilities
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-neutral-100">
              {bookings.map((b) => (
                <div
                  key={b.bookingId}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-neutral-50"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-neutral-900">{b.bookingId}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-neutral-500">{b.sportCategory}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold capitalize ${
                          b.bookingStatus === 'confirmed'
                            ? 'text-emerald-700'
                            : b.bookingStatus === 'pending'
                              ? 'text-amber-700'
                              : b.bookingStatus === 'cancelled'
                                ? 'text-red-700'
                                : 'text-neutral-600'
                        }`}
                      >
                        {b.bookingStatus}
                      </span>
                    </div>
                    <h3 className="font-display text-2xl font-bold text-neutral-900">
                      {b.facilityName}
                    </h3>
                    <p className="text-xs text-neutral-600 font-mono tabular-nums">
                      {formatReadableDate(b.bookingDate)} · {formatHourLabel(b.startTime)} –{' '}
                      {formatHourLabel(b.endTime)} ({b.duration}h)
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono font-bold text-base text-forest-900 tabular-nums">
                      {formatPrice(b.totalAmountINR)}
                    </span>
                    <Link
                      to={`/booking/confirmation/${b.bookingId}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-neutral-300 rounded-lg text-xs font-semibold text-neutral-800 hover:bg-neutral-100"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>QR Pass</span>
                    </Link>
                    {(b.bookingStatus === 'confirmed' || b.bookingStatus === 'pending') && (
                      <button
                        type="button"
                        onClick={() => void handleCancel(b)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 border border-red-200 text-red-700 rounded-lg text-xs font-semibold hover:bg-red-50 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
