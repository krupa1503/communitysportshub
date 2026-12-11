import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Booking, ExpenseRecord, Facility } from '../../types';
import { computeFinancialSummary } from '../../services/dataService';
import { useCurrency } from '../../context/CurrencyContext';

interface AdminFinancialAnalyticsProps {
  bookings: Booking[];
  expenses: ExpenseRecord[];
  facilities: Facility[];
}

const CHART_COLORS = ['#0d3b26', '#196441', '#84cc16', '#334155', '#0284c7', '#d97706'];

export function AdminFinancialAnalytics({
  bookings,
  expenses,
  facilities,
}: AdminFinancialAnalyticsProps) {
  const { formatPrice } = useCurrency();

  const summary = useMemo(
    () => computeFinancialSummary(bookings, expenses),
    [bookings, expenses]
  );

  const revenueBySport = useMemo(() => {
    const map: Record<string, number> = {};
    for (const b of bookings) {
      if (b.bookingStatus === 'cancelled' || b.paymentStatus !== 'paid_demo') continue;
      map[b.sportCategory] = (map[b.sportCategory] || 0) + b.totalAmountINR;
    }
    return Object.entries(map)
      .map(([sport, revenue]) => ({ sport, revenue }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [bookings]);

  const expensesByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of expenses) {
      map[e.category] = (map[e.category] || 0) + e.amountINR;
    }
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [expenses]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-extrabold text-neutral-900 tracking-tight">
          Financial Analytics &amp; Reports
        </h1>
        <p className="text-sm text-neutral-600 mt-1">
          Live breakdown across {facilities.length} facilities, {bookings.length} bookings, and{' '}
          {expenses.length} recorded expenses.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <p className="text-xs text-neutral-500">Collected Revenue</p>
          <p className="font-mono text-2xl font-bold text-forest-900 tabular-nums mt-1">
            {formatPrice(summary.collectedRevenueINR)}
          </p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <p className="text-xs text-neutral-500">Pending Venue Payments</p>
          <p className="font-mono text-2xl font-bold text-amber-700 tabular-nums mt-1">
            {formatPrice(summary.pendingPaymentsINR)}
          </p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <p className="text-xs text-neutral-500">Recorded Expenses</p>
          <p className="font-mono text-2xl font-bold text-red-700 tabular-nums mt-1">
            {formatPrice(summary.recordedExpensesINR)}
          </p>
        </div>
        <div className="bg-charcoal-950 text-white rounded-xl p-5">
          <p className="text-xs text-neutral-400">Estimated Net Profit</p>
          <p className="font-mono text-2xl font-bold text-lime-accent tabular-nums mt-1">
            {formatPrice(summary.estimatedProfitINR)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-neutral-200 rounded-xl p-6">
          <h2 className="font-display text-2xl font-bold text-neutral-900 mb-4">
            Collected Revenue by Sport (INR)
          </h2>
          {revenueBySport.length === 0 ? (
            <p className="text-sm text-neutral-500 py-12 text-center">
              No collected booking revenue recorded yet.
            </p>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueBySport} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="sport" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val) => formatPrice(Number(val ?? 0))} />
                  <Bar dataKey="revenue" fill="#0d3b26" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-6">
          <h2 className="font-display text-2xl font-bold text-neutral-900 mb-4">
            Expenses by Category
          </h2>
          {expensesByCategory.length === 0 ? (
            <p className="text-sm text-neutral-500 py-12 text-center">
              No operational expenses logged yet.
            </p>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expensesByCategory}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    label={({ name }) => name}
                  >
                    {expensesByCategory.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatPrice(Number(val ?? 0))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
