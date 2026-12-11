import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowRight, CheckCircle2, Printer } from 'lucide-react';
import { Booking } from '../types';
import { fetchBookingById } from '../services/dataService';
import { useCurrency } from '../context/CurrencyContext';
import { formatHourLabel, formatReadableDate } from '../utils/currency';
import { SportsLoader } from '../components/SportsLoader';

export function BookingConfirmationPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const { formatPrice } = useCurrency();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!bookingId) {
      setLoading(false);
      return;
    }
    let active = true;
    fetchBookingById(bookingId)
      .then((found) => {
        if (active) setBooking(found);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [bookingId]);

  if (loading) {
    return <SportsLoader label="Generating digital QR pass..." />;
  }

  if (!booking) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-4xl font-bold text-neutral-900">Booking Not Found</h1>
        <p className="text-sm text-neutral-600">
          We could not find a reservation matching that reference number.
        </p>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-forest-900 text-white text-sm font-semibold rounded-lg"
        >
          <span>Go to My Dashboard</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const qrPayload = JSON.stringify({
    bookingId: booking.bookingId,
    facilityId: booking.facilityId,
    date: booking.bookingDate,
    slot: `${booking.startTime}-${booking.endTime}`,
  });

  return (
    <div className="bg-neutral-50 min-h-screen py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="bg-charcoal-950 text-white px-6 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-forest-900 border border-lime-accent/50 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6 text-lime-accent" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-lime-accent">
                  Booking Confirmed
                </p>
                <h1 className="font-display text-3xl font-extrabold text-white">
                  {booking.facilityName}
                </h1>
              </div>
            </div>
            <div className="sm:text-right">
              <p className="text-[11px] text-neutral-400">Reference ID</p>
              <p className="font-mono text-lg font-bold text-lime-accent">{booking.bookingId}</p>
            </div>
          </div>

          <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7 space-y-4 text-sm">
              <dl className="grid grid-cols-2 gap-4">
                <div>
                  <dt className="text-xs text-neutral-500">Player Name</dt>
                  <dd className="font-semibold text-neutral-900 mt-0.5">{booking.customerName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Sport</dt>
                  <dd className="font-semibold text-neutral-900 mt-0.5">{booking.sportCategory}</dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Booking Date</dt>
                  <dd className="font-semibold text-neutral-900 mt-0.5">
                    {formatReadableDate(booking.bookingDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Time Slot</dt>
                  <dd className="font-mono font-semibold text-neutral-900 mt-0.5 tabular-nums">
                    {formatHourLabel(booking.startTime)} – {formatHourLabel(booking.endTime)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Total Amount</dt>
                  <dd className="font-mono font-bold text-forest-900 mt-0.5 tabular-nums">
                    {formatPrice(booking.totalAmountINR)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Status</dt>
                  <dd className="font-semibold capitalize text-emerald-700 mt-0.5">
                    {booking.bookingStatus}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="md:col-span-5 flex flex-col items-center justify-center p-5 bg-neutral-50 border border-neutral-200 rounded-xl text-center">
              <QRCodeSVG value={qrPayload} size={152} level="M" />
              <p className="text-xs font-mono font-semibold text-neutral-800 mt-3">
                {booking.bookingId}
              </p>
              <p className="text-[11px] text-neutral-500 mt-1">
                Show this QR gate pass at venue reception
              </p>
            </div>
          </div>

          <div className="no-print px-6 py-4 bg-neutral-50 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 border border-neutral-300 bg-white text-neutral-800 text-xs font-semibold rounded-lg hover:bg-neutral-100 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Receipt</span>
            </button>

            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-forest-900 text-white text-xs font-semibold rounded-lg hover:bg-forest-800"
            >
              <span>View My Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
