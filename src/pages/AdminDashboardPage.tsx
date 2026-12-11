import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  CalendarCheck,
  CloudUpload,
  Edit3,
  Globe,
  History,
  LayoutGrid,
  Plus,
  QrCode,
  Receipt,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  AppUser,
  AvailabilityStatus,
  Booking,
  CurrencyCode,
  ExpenseRecord,
  Facility,
  LanguageCode,
  MaintenanceReport,
  SportCategory,
} from '../types';
import {
  computeFinancialSummary,
  fetchAllBookingsForAdmin,
  fetchAllUsersForAdmin,
  fetchExpenses,
  fetchFacilities,
  fetchMaintenanceReports,
  removeFacility,
  saveFacility,
  seedSampleFacilitiesToCloud,
  updateBookingStatus,
} from '../services/dataService';
import { ALL_SPORT_CATEGORIES, FACILITY_IMAGES, SPORT_IMAGE_BY_CATEGORY } from '../data/seedData';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { LANGUAGE_LABELS } from '../i18n/translations';
import { formatHourLabel } from '../utils/currency';
import { FacilityImage } from '../components/FacilityImage';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { SportsLoader } from '../components/SportsLoader';
import { QRScannerPanel } from '../components/QRScannerPanel';
import { SportHubAIChat } from '../components/SportHubAIChat';
import { AdminFinancialAnalytics } from '../components/admin/AdminFinancialAnalytics';
import { AdminExpensesPanel } from '../components/admin/AdminExpensesPanel';
import { AdminStaffPanel } from '../components/admin/AdminStaffPanel';

type AdminSection =
  | 'overview'
  | 'analytics'
  | 'expenses'
  | 'facilities'
  | 'bookings'
  | 'users'
  | 'ai'
  | 'verify'
  | 'settings';

const SPORTS_OPTIONS: SportCategory[] = ALL_SPORT_CATEGORIES;

const HOURS_OPTIONS = Array.from({ length: 19 }, (_, i) => `${String(i + 5).padStart(2, '0')}:00`);

const PRESET_IMAGES: { label: string; url: string }[] = ALL_SPORT_CATEGORIES.map((sport) => ({
  label: sport,
  url: SPORT_IMAGE_BY_CATEGORY[sport],
}));

export function AdminDashboardPage() {
  const { user } = useAuth();
  const { formatPrice, currency, setCurrency } = useCurrency();
  const { language, setLanguage, t } = useLanguage();
  const { showToast } = useToast();

  const [section, setSection] = useState<AdminSection>('overview');
  const [loading, setLoading] = useState(true);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [maintenanceReports, setMaintenanceReports] = useState<MaintenanceReport[]>([]);
  const [seedingCloud, setSeedingCloud] = useState(false);

  // Booking Filters
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingDateFilter, setBookingDateFilter] = useState('');
  const [bookingFacilityFilter, setBookingFacilityFilter] = useState('all');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('all');
  const [inspectBooking, setInspectBooking] = useState<Booking | null>(null);
  const [inspectUser, setInspectUser] = useState<AppUser | null>(null);
  const [inspectFacility, setInspectFacility] = useState<Facility | null>(null);

  // Facility Form Modal
  const [facilityModalOpen, setFacilityModalOpen] = useState(false);
  const [editingFacility, setEditingFacility] = useState<Facility | null>(null);
  const [deleteFacilityTarget, setDeleteFacilityTarget] = useState<Facility | null>(null);
  const [savingFacility, setSavingFacility] = useState(false);
  const [facForm, setFacForm] = useState({
    facilityId: '',
    name: '',
    sportCategory: 'Cricket' as SportCategory,
    location: '',
    address: '',
    shortDescription: '',
    description: '',
    pricePerHourINR: 500,
    openingTime: '06:00',
    closingTime: '22:00',
    availabilityStatus: 'available' as AvailabilityStatus,
    surfaceType: '',
    capacity: '',
    imageUrl: FACILITY_IMAGES.cricket as string,
    amenitiesText: 'LED Floodlights, Drinking Water, Free Parking',
    rulesText: 'Non-marking footwear required.\nArrive 15 minutes before slot start.',
  });

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [facs, bks, usrs, exps, maint] = await Promise.all([
        fetchFacilities(user.authMode),
        fetchAllBookingsForAdmin(user),
        fetchAllUsersForAdmin(user),
        fetchExpenses(user),
        fetchMaintenanceReports(user),
      ]);
      setFacilities(facs);
      setBookings(bks);
      setUsers(usrs);
      setExpenses(exps);
      setMaintenanceReports(maint);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load admin data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const financialSummary = useMemo(
    () => computeFinancialSummary(bookings, expenses),
    [bookings, expenses]
  );

  const availableFacilitiesCount = useMemo(
    () => facilities.filter((f) => f.availabilityStatus === 'available').length,
    [facilities]
  );

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (q) {
        const hay =
          `${b.bookingId} ${b.customerName} ${b.customerEmail} ${b.facilityName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (bookingDateFilter && b.bookingDate !== bookingDateFilter) return false;
      if (bookingFacilityFilter !== 'all' && b.facilityId !== bookingFacilityFilter) return false;
      if (bookingStatusFilter !== 'all' && b.bookingStatus !== bookingStatusFilter) return false;
      return true;
    });
  }, [bookings, bookingSearch, bookingDateFilter, bookingFacilityFilter, bookingStatusFilter]);

  // Facility CRUD handlers
  const openAddFacility = () => {
    setEditingFacility(null);
    setFacForm({
      facilityId: '',
      name: '',
      sportCategory: 'Cricket',
      location: '',
      address: '',
      shortDescription: '',
      description: '',
      pricePerHourINR: 600,
      openingTime: '06:00',
      closingTime: '22:00',
      availabilityStatus: 'available',
      surfaceType: 'Professional Turf',
      capacity: 'Up to 16 players',
      imageUrl: FACILITY_IMAGES.cricket,
      amenitiesText: 'LED Floodlights, Drinking Water, Changing Rooms, Free Parking',
      rulesText: 'Proper sports footwear required.\nArrive 15 minutes before slot start.',
    });
    setFacilityModalOpen(true);
  };

  const openEditFacility = (f: Facility) => {
    setEditingFacility(f);
    setFacForm({
      facilityId: f.facilityId,
      name: f.name,
      sportCategory: f.sportCategory,
      location: f.location,
      address: f.address,
      shortDescription: f.shortDescription,
      description: f.description,
      pricePerHourINR: f.pricePerHourINR,
      openingTime: f.openingTime,
      closingTime: f.closingTime,
      availabilityStatus: f.availabilityStatus,
      surfaceType: f.surfaceType,
      capacity: f.capacity,
      imageUrl: f.imageUrls[0] || FACILITY_IMAGES.football,
      amenitiesText: f.amenities.join(', '),
      rulesText: f.rules.join('\n'),
    });
    setFacilityModalOpen(true);
  };

  const handleSaveFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (facForm.name.trim().length < 2 || facForm.location.trim().length < 2) {
      showToast('Facility name and location are required.', 'error');
      return;
    }
    if (facForm.openingTime >= facForm.closingTime) {
      showToast('Closing time must be later than opening time.', 'error');
      return;
    }

    setSavingFacility(true);
    try {
      const slug =
        editingFacility?.facilityId ||
        facForm.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 48) +
          '-' +
          Math.random().toString(36).slice(2, 5);

      const amenities = facForm.amenitiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const rules = facForm.rulesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const saved = await saveFacility(
        {
          facilityId: slug,
          name: facForm.name,
          sportCategory: facForm.sportCategory,
          location: facForm.location,
          address: facForm.address || facForm.location,
          shortDescription: facForm.shortDescription || facForm.description.slice(0, 140),
          description:
            facForm.description.length >= 10
              ? facForm.description
              : `${facForm.name} located at ${facForm.location}.`,
          imageUrls: [facForm.imageUrl],
          amenities: amenities.length > 0 ? amenities : ['Drinking Water'],
          rules: rules.length > 0 ? rules : ['Arrive 15 minutes early.'],
          pricePerHourINR: Number(facForm.pricePerHourINR),
          openingTime: facForm.openingTime,
          closingTime: facForm.closingTime,
          availabilityStatus: facForm.availabilityStatus,
          surfaceType: facForm.surfaceType || 'Standard Court Surface',
          capacity: facForm.capacity || 'Up to 12 players',
          isDemoData: editingFacility ? editingFacility.isDemoData : user.authMode === 'demo',
          createdAt: editingFacility?.createdAt,
        },
        Boolean(editingFacility),
        user.authMode
      );

      setFacilities((prev) => {
        const exists = prev.some((f) => f.facilityId === saved.facilityId);
        return exists
          ? prev.map((f) => (f.facilityId === saved.facilityId ? saved : f))
          : [saved, ...prev];
      });
      setFacilityModalOpen(false);
      showToast(
        editingFacility
          ? `Updated ${saved.name} successfully.`
          : `Added ${saved.name} to catalog.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save facility.', 'error');
    } finally {
      setSavingFacility(false);
    }
  };

  const handleToggleFacilityStatus = async (f: Facility) => {
    if (!user) return;
    const nextStatus: AvailabilityStatus =
      f.availabilityStatus === 'available' ? 'unavailable' : 'available';
    try {
      const updated = await saveFacility(
        { ...f, availabilityStatus: nextStatus },
        true,
        user.authMode
      );
      setFacilities((prev) =>
        prev.map((item) => (item.facilityId === updated.facilityId ? updated : item))
      );
      showToast(`${updated.name} marked as ${nextStatus}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status.', 'error');
    }
  };

  const handleConfirmDeleteFacility = async () => {
    if (!deleteFacilityTarget || !user) return;
    try {
      await removeFacility(deleteFacilityTarget.facilityId, user.authMode);
      setFacilities((prev) =>
        prev.filter((f) => f.facilityId !== deleteFacilityTarget.facilityId)
      );
      showToast(`Deleted ${deleteFacilityTarget.name}.`, 'success');
      setDeleteFacilityTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete facility.', 'error');
    }
  };

  const handleAdminBookingAction = async (
    booking: Booking,
    nextStatus: Booking['bookingStatus'],
    nextPayment: Booking['paymentStatus']
  ) => {
    if (!user) return;
    try {
      const updated = await updateBookingStatus(booking, nextStatus, nextPayment, user);
      setBookings((prev) => prev.map((b) => (b.bookingId === updated.bookingId ? updated : b)));
      if (inspectBooking?.bookingId === updated.bookingId) {
        setInspectBooking(updated);
      }
      showToast(`Booking ${updated.bookingId} updated to ${nextStatus}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update booking.', 'error');
    }
  };

  const handleSeedCloud = async () => {
    setSeedingCloud(true);
    try {
      const count = await seedSampleFacilitiesToCloud();
      showToast(`Synced ${count} sample facilities to Cloud Firestore.`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cloud sync failed.', 'error');
    } finally {
      setSeedingCloud(false);
    }
  };

  const navItems: {
    id: AdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'overview', label: t('adminTabOverview'), icon: LayoutGrid },
    { id: 'analytics', label: t('adminTabAnalytics'), icon: BarChart3 },
    { id: 'expenses', label: t('adminTabExpenses'), icon: Receipt },
    { id: 'facilities', label: t('adminTabFacilities'), icon: Building2 },
    { id: 'bookings', label: t('adminTabBookings'), icon: CalendarCheck },
    { id: 'users', label: t('adminTabUsersStaff'), icon: Users },
    { id: 'ai', label: t('adminTabAi'), icon: Sparkles },
    { id: 'verify', label: t('adminTabQr'), icon: QrCode },
    { id: 'settings', label: t('adminTabSettings'), icon: Settings },
  ];

  if (!user) return null;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-neutral-50 flex flex-col lg:flex-row">
      {/* Dark Charcoal Admin Sidebar */}
      <aside className="lg:w-64 bg-charcoal-950 text-white shrink-0 border-b lg:border-b-0 lg:border-r border-white/10">
        <div className="p-5 border-b border-white/10">
          <p className="text-xs font-medium text-lime-accent">{t('roleAdmin')}</p>
          <p className="font-display text-2xl font-bold text-white mt-0.5 truncate">
            {user.fullName}
          </p>
          <p className="text-xs text-neutral-400 truncate mt-0.5">
            {user.authMode === 'demo' ? 'Local Demo Mode' : 'Firebase Cloud Mode'}
          </p>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-forest-900 text-lime-accent'
                    : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {user.authMode === 'firebase' && (
          <div className="hidden lg:block p-4 mt-4 border-t border-white/10">
            <button
              type="button"
              disabled={seedingCloud}
              onClick={handleSeedCloud}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 bg-white/10 hover:bg-white/15 text-xs font-semibold text-white rounded-lg transition-colors cursor-pointer"
            >
              <CloudUpload className="w-3.5 h-3.5 text-lime-accent" />
              <span>{seedingCloud ? 'Syncing...' : 'Sync Sample Venues to Cloud'}</span>
            </button>
          </div>
        )}
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 space-y-8">
        {loading ? (
          <SportsLoader label="Loading administrator command center..." />
        ) : (
          <>
            {/* OVERVIEW + AI DAILY SUMMARY */}
            {section === 'overview' && (
              <div className="space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <h1 className="font-display text-4xl font-extrabold text-neutral-900 tracking-tight">
                      {t('adminDashTitle')}
                    </h1>
                    <p className="text-sm text-neutral-600 mt-1">
                      Live operational overview of sports facilities, bookings, expenses, and estimated profit.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSection('ai')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-charcoal-900 text-lime-accent text-xs font-semibold rounded-lg hover:bg-black transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Ask SportHub AI</span>
                    </button>
                    <button
                      type="button"
                      onClick={openAddFacility}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-forest-900 text-white text-xs font-semibold rounded-lg hover:bg-forest-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t('addFacility')}</span>
                    </button>
                  </div>
                </div>

                {/* AI Daily Summary Banner Card */}
                <div className="bg-charcoal-950 text-white rounded-2xl p-6 border border-forest-800/60 relative overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-forest-900 border border-lime-accent/40 flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-lime-accent" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-widest text-lime-accent">
                          {t('aiDailySummaryTitle')}
                        </p>
                        <p className="text-xs text-neutral-300">
                          Automatically calculated from live facility, booking &amp; expense records
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSection('analytics')}
                      className="text-xs font-semibold text-lime-accent hover:underline cursor-pointer"
                    >
                      View Full Financial Analytics →
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                      <p className="text-[11px] text-neutral-400">Total Bookings</p>
                      <p className="font-display text-3xl font-extrabold text-white mt-1">
                        <AnimatedCounter value={financialSummary.totalBookings} />
                      </p>
                      <p className="text-[11px] text-neutral-400 mt-1 tabular-nums">
                        {financialSummary.confirmedBookings + financialSummary.completedBookings}{' '}
                        confirmed · {financialSummary.pendingBookings} pending ·{' '}
                        {financialSummary.cancelledBookings} cancelled
                      </p>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                      <p className="text-[11px] text-neutral-400">{t('collectedRevenue')}</p>
                      <p className="font-mono text-2xl font-bold text-lime-accent mt-1">
                        <AnimatedCounter
                          value={financialSummary.collectedRevenueINR}
                          formatter={(v) => formatPrice(v)}
                        />
                      </p>
                      <p className="text-[11px] text-neutral-400 mt-1">
                        Pending venue: {formatPrice(financialSummary.pendingPaymentsINR)}
                      </p>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                      <p className="text-[11px] text-neutral-400">{t('recordedExpenses')}</p>
                      <p className="font-mono text-2xl font-bold text-red-300 mt-1">
                        <AnimatedCounter
                          value={financialSummary.recordedExpensesINR}
                          formatter={(v) => formatPrice(v)}
                        />
                      </p>
                      <p className="text-[11px] text-neutral-400 mt-1">
                        {expenses.length} logged expense entries
                      </p>
                    </div>
                    <div className="bg-forest-900/90 border border-lime-accent/30 rounded-xl p-4">
                      <p className="text-[11px] text-forest-100">{t('estimatedProfit')}</p>
                      <p className="font-mono text-2xl font-bold text-white mt-1">
                        <AnimatedCounter
                          value={financialSummary.estimatedProfitINR}
                          formatter={(v) => formatPrice(v)}
                        />
                      </p>
                      <p className="text-[11px] text-lime-accent mt-1">
                        Collected − Recorded Expenses
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-300">
                    <div>
                      Most Popular Ground:{' '}
                      <strong className="text-white">
                        {financialSummary.mostBookedFacilityName}
                      </strong>{' '}
                      ({financialSummary.mostBookedFacilityCount} active bookings)
                    </div>
                    <div>
                      Available Facilities:{' '}
                      <strong className="text-lime-accent">
                        {availableFacilitiesCount} / {facilities.length}
                      </strong>{' '}
                      · Registered Accounts: <strong className="text-white">{users.length}</strong>
                    </div>
                  </div>
                </div>

                {/* Recent Bookings Table */}
                <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between">
                    <h2 className="font-display text-2xl font-bold text-neutral-900">
                      Recent Bookings
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSection('bookings')}
                      className="text-xs font-semibold text-forest-900 hover:underline cursor-pointer"
                    >
                      Manage all bookings
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200">
                        <tr>
                          <th className="py-3 px-4 font-semibold">Booking ID</th>
                          <th className="py-3 px-4 font-semibold">Customer</th>
                          <th className="py-3 px-4 font-semibold">Facility</th>
                          <th className="py-3 px-4 font-semibold">Date &amp; Slot</th>
                          <th className="py-3 px-4 font-semibold text-right">Amount</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {bookings.slice(0, 7).map((b) => (
                          <tr key={b.bookingId} className="hover:bg-neutral-50">
                            <td className="py-3 px-4 font-mono font-semibold text-neutral-900">
                              {b.bookingId}
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-medium text-neutral-900">{b.customerName}</p>
                              <p className="text-[11px] text-neutral-500">
                                {b.isDemoData ? 'Sample Demo' : 'Live Booking'}
                              </p>
                            </td>
                            <td className="py-3 px-4 text-neutral-800">{b.facilityName}</td>
                            <td className="py-3 px-4 font-mono tabular-nums text-neutral-700">
                              {b.bookingDate} · {b.startTime}–{b.endTime}
                            </td>
                            <td className="py-3 px-4 font-mono font-semibold text-right tabular-nums text-neutral-900">
                              {formatPrice(b.totalAmountINR)}
                            </td>
                            <td className="py-3 px-4 capitalize font-semibold">
                              <span
                                className={
                                  b.bookingStatus === 'confirmed'
                                    ? 'text-emerald-700'
                                    : b.bookingStatus === 'pending'
                                    ? 'text-amber-700'
                                    : b.bookingStatus === 'cancelled'
                                    ? 'text-red-700'
                                    : 'text-neutral-700'
                                }
                              >
                                {b.bookingStatus}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* FINANCIAL ANALYTICS */}
            {section === 'analytics' && (
              <AdminFinancialAnalytics
                bookings={bookings}
                expenses={expenses}
                facilities={facilities}
              />
            )}

            {/* EXPENSES */}
            {section === 'expenses' && (
              <AdminExpensesPanel
                user={user}
                expenses={expenses}
                facilities={facilities}
                onExpensesChanged={setExpenses}
              />
            )}

            {/* FACILITY MANAGEMENT (WITH PER-FACILITY REVENUE, HISTORY & MAINTENANCE INSIGHTS) */}
            {section === 'facilities' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <h1 className="font-display text-4xl font-extrabold text-neutral-900 tracking-tight">
                      Facility Management
                    </h1>
                    <p className="text-sm text-neutral-600 mt-1">
                      Add/edit grounds, configure INR pricing &amp; hours, and inspect per-facility booking history, revenue, and maintenance status.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openAddFacility}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-forest-900 text-white text-xs font-semibold rounded-lg hover:bg-forest-800 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('addFacility')}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {facilities.map((f) => {
                    const facBookings = bookings.filter((b) => b.facilityId === f.facilityId);
                    const facRevenue = facBookings
                      .filter(
                        (b) => b.bookingStatus !== 'cancelled' && b.paymentStatus === 'paid_demo'
                      )
                      .reduce((acc, b) => acc + b.totalAmountINR, 0);
                    const openIssues = maintenanceReports.filter(
                      (r) => r.facilityId === f.facilityId && r.status !== 'resolved'
                    ).length;

                    return (
                      <div
                        key={f.facilityId}
                        className="bg-white border border-neutral-200 rounded-xl overflow-hidden flex flex-col hover:shadow-md transition-shadow"
                      >
                        <div className="aspect-[16/9] bg-charcoal-900 relative">
                          <FacilityImage src={f.imageUrls[0]} alt={f.name} />
                          {openIssues > 0 && (
                            <span className="absolute top-3 right-3 bg-amber-600 text-white text-[11px] font-semibold px-2.5 py-1 rounded inline-flex items-center gap-1">
                              <Wrench className="w-3 h-3" />
                              {openIssues} issue{openIssues > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                        <div className="p-5 flex-1 flex flex-col space-y-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-neutral-500">
                              {f.sportCategory} · {f.location}
                            </span>
                            <span
                              className={`font-semibold capitalize ${
                                f.availabilityStatus === 'available'
                                  ? 'text-emerald-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {f.availabilityStatus}
                            </span>
                          </div>
                          <h3 className="font-display text-2xl font-bold text-neutral-900 leading-tight">
                            {f.name}
                          </h3>
                          <div className="text-xs text-neutral-600 space-y-1 font-mono tabular-nums">
                            <p>
                              Base Price: <strong>₹{f.pricePerHourINR}/hr</strong> (
                              {formatPrice(f.pricePerHourINR)}/hr)
                            </p>
                            <p>
                              Hours: {formatHourLabel(f.openingTime)} –{' '}
                              {formatHourLabel(f.closingTime)}
                            </p>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                            <div className="bg-neutral-50 border border-neutral-100 rounded-lg p-2.5">
                              <p className="text-[10px] uppercase text-neutral-500 font-semibold">
                                Bookings
                              </p>
                              <p className="font-mono font-bold text-neutral-900">
                                {facBookings.length}
                              </p>
                            </div>
                            <div className="bg-neutral-50 border border-neutral-100 rounded-lg p-2.5">
                              <p className="text-[10px] uppercase text-neutral-500 font-semibold">
                                Collected Rev
                              </p>
                              <p className="font-mono font-bold text-forest-900">
                                {formatPrice(facRevenue)}
                              </p>
                            </div>
                          </div>

                          <div className="mt-auto pt-3 border-t border-neutral-100 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditFacility(f)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-neutral-300 text-neutral-800 text-xs font-semibold rounded-lg hover:bg-neutral-50 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setInspectFacility(f)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-forest-50 border border-forest-200 text-forest-900 text-xs font-semibold rounded-lg hover:bg-forest-100 cursor-pointer"
                            >
                              <History className="w-3.5 h-3.5" />
                              <span>History</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleFacilityStatus(f)}
                              className="px-2.5 py-1.5 border border-neutral-300 text-neutral-800 text-xs font-semibold rounded-lg hover:bg-neutral-50 cursor-pointer"
                            >
                              {f.availabilityStatus === 'available' ? 'Disable' : 'Enable'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteFacilityTarget(f)}
                              aria-label={`Delete ${f.name}`}
                              className="ml-auto p-1.5 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* BOOKING MANAGEMENT */}
            {section === 'bookings' && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-4xl font-extrabold text-neutral-900 tracking-tight">
                    {t('adminTabBookings')}
                  </h1>
                  <p className="text-sm text-neutral-600 mt-1">
                    Search, filter, approve Pay at Venue requests, inspect cancellations, and review payment records.
                  </p>
                </div>

                <div className="bg-white border border-neutral-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={bookingSearch}
                      onChange={(e) => setBookingSearch(e.target.value)}
                      placeholder="Search ID, player, email..."
                      className="w-full pl-9 pr-3 py-2 text-xs border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-900"
                    />
                  </div>
                  <input
                    type="date"
                    value={bookingDateFilter}
                    onChange={(e) => setBookingDateFilter(e.target.value)}
                    aria-label="Filter by date"
                    className="px-3 py-2 text-xs border border-neutral-300 rounded-lg bg-white"
                  />
                  <select
                    value={bookingFacilityFilter}
                    onChange={(e) => setBookingFacilityFilter(e.target.value)}
                    aria-label="Filter by facility"
                    className="px-3 py-2 text-xs border border-neutral-300 rounded-lg bg-white"
                  >
                    <option value="all">All Facilities</option>
                    {facilities.map((f) => (
                      <option key={f.facilityId} value={f.facilityId}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={bookingStatusFilter}
                    onChange={(e) => setBookingStatusFilter(e.target.value)}
                    aria-label="Filter by booking status"
                    className="px-3 py-2 text-xs border border-neutral-300 rounded-lg bg-white"
                  >
                    <option value="all">All Statuses</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200">
                        <tr>
                          <th className="py-3 px-4 font-semibold">Booking ID</th>
                          <th className="py-3 px-4 font-semibold">Customer</th>
                          <th className="py-3 px-4 font-semibold">Facility &amp; Slot</th>
                          <th className="py-3 px-4 font-semibold text-right">Amount</th>
                          <th className="py-3 px-4 font-semibold">Payment</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                          <th className="py-3 px-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {filteredBookings.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-10 text-center text-neutral-500">
                              No bookings match your current filter selection.
                            </td>
                          </tr>
                        ) : (
                          filteredBookings.map((b) => (
                            <tr key={b.bookingId} className="hover:bg-neutral-50">
                              <td className="py-3 px-4 font-mono font-semibold text-neutral-900 whitespace-nowrap">
                                {b.bookingId}
                              </td>
                              <td className="py-3 px-4">
                                <p className="font-semibold text-neutral-900">{b.customerName}</p>
                                <p className="text-[11px] text-neutral-500">{b.customerEmail}</p>
                              </td>
                              <td className="py-3 px-4">
                                <p className="font-medium text-neutral-900">{b.facilityName}</p>
                                <p className="text-[11px] font-mono tabular-nums text-neutral-500">
                                  {b.bookingDate} · {b.startTime}–{b.endTime} ({b.duration}h)
                                </p>
                              </td>
                              <td className="py-3 px-4 font-mono font-semibold text-right tabular-nums text-neutral-900 whitespace-nowrap">
                                {formatPrice(b.totalAmountINR)}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap text-neutral-700">
                                {b.paymentStatus === 'paid_demo'
                                  ? 'Paid (Demo)'
                                  : b.paymentStatus === 'pending_venue'
                                  ? 'Pending (Venue)'
                                  : b.paymentStatus === 'refunded_demo'
                                  ? 'Refunded (Demo)'
                                  : 'Failed'}
                              </td>
                              <td className="py-3 px-4 capitalize font-semibold whitespace-nowrap">
                                <span
                                  className={
                                    b.bookingStatus === 'confirmed'
                                      ? 'text-emerald-700'
                                      : b.bookingStatus === 'pending'
                                      ? 'text-amber-700'
                                      : b.bookingStatus === 'cancelled'
                                      ? 'text-red-700'
                                      : 'text-neutral-700'
                                  }
                                >
                                  {b.bookingStatus}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setInspectBooking(b)}
                                    className="px-2.5 py-1 border border-neutral-300 rounded text-[11px] font-semibold text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                                  >
                                    View
                                  </button>
                                  {b.bookingStatus === 'pending' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleAdminBookingAction(b, 'confirmed', 'paid_demo')
                                      }
                                      className="px-2.5 py-1 bg-forest-900 text-white rounded text-[11px] font-semibold hover:bg-forest-800 cursor-pointer"
                                    >
                                      Approve
                                    </button>
                                  )}
                                  {b.bookingStatus === 'confirmed' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleAdminBookingAction(b, 'completed', b.paymentStatus)
                                      }
                                      className="px-2.5 py-1 border border-forest-900 text-forest-900 rounded text-[11px] font-semibold hover:bg-forest-900 hover:text-white cursor-pointer"
                                    >
                                      Complete
                                    </button>
                                  )}
                                  {b.bookingStatus !== 'cancelled' &&
                                    b.bookingStatus !== 'completed' && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleAdminBookingAction(
                                            b,
                                            'cancelled',
                                            b.paymentStatus === 'paid_demo'
                                              ? 'refunded_demo'
                                              : b.paymentStatus
                                          )
                                        }
                                        className="px-2.5 py-1 border border-red-200 text-red-700 rounded text-[11px] font-semibold hover:bg-red-50 cursor-pointer"
                                      >
                                        Reject / Cancel
                                      </button>
                                    )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* USERS & STAFF MANAGEMENT */}
            {section === 'users' && (
              <AdminStaffPanel
                adminUser={user}
                users={users}
                bookings={bookings}
                facilities={facilities}
                onUsersChanged={setUsers}
                onInspectUser={setInspectUser}
              />
            )}

            {/* DEDICATED SPORTHUB AI ASSISTANT */}
            {section === 'ai' && (
              <div className="space-y-4">
                <div>
                  <h1 className="font-display text-4xl font-extrabold text-neutral-900 tracking-tight">
                    {t('aiTitle')}
                  </h1>
                  <p className="text-sm text-neutral-600 mt-1">
                    Ask operational, booking, revenue, expense, and profit questions grounded directly in your live database records.
                  </p>
                </div>
                <SportHubAIChat mode="embedded" />
              </div>
            )}

            {/* CAMERA & MANUAL QR VERIFICATION */}
            {section === 'verify' && <QRScannerPanel onCheckInUpdated={() => void loadAll()} />}

            {/* SETTINGS & LANGUAGES */}
            {section === 'settings' && (
              <div className="max-w-3xl space-y-6">
                <div>
                  <h1 className="font-display text-4xl font-extrabold text-neutral-900 tracking-tight">
                    {t('adminTabSettings')}
                  </h1>
                  <p className="text-sm text-neutral-600 mt-1">
                    Configure application display language, currency formatting, and cloud catalog synchronization.
                  </p>
                </div>

                <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-6">
                  <div>
                    <h2 className="font-display text-xl font-bold text-neutral-900 flex items-center gap-2 mb-2">
                      <Globe className="w-5 h-5 text-forest-900" />
                      <span>Multilingual Interface Language</span>
                    </h2>
                    <p className="text-xs text-neutral-500 mb-4">
                      Switch the interface and SportHub AI response language between English, Kannada, and Hindi.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => {
                            setLanguage(code);
                            showToast(
                              `Language switched to ${LANGUAGE_LABELS[code].english}.`,
                              'success'
                            );
                          }}
                          className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                            language === code
                              ? 'bg-forest-900 text-white border-forest-900'
                              : 'bg-neutral-50 text-neutral-800 border-neutral-200 hover:border-forest-800'
                          }`}
                        >
                          <p className="text-lg font-bold">{LANGUAGE_LABELS[code].native}</p>
                          <p
                            className={`text-xs mt-0.5 ${
                              language === code ? 'text-lime-accent' : 'text-neutral-500'
                            }`}
                          >
                            {LANGUAGE_LABELS[code].english}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-5 border-t border-neutral-200">
                    <h2 className="font-display text-xl font-bold text-neutral-900 mb-2">
                      Default Display Currency
                    </h2>
                    <p className="text-xs text-neutral-500 mb-4">
                      Base pricing is always stored in INR (₹) and converted cleanly for display.
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {(['INR', 'USD', 'EUR'] as CurrencyCode[]).map((curr) => (
                        <button
                          key={curr}
                          type="button"
                          onClick={() => {
                            setCurrency(curr);
                            showToast(`Display currency updated to ${curr}.`, 'success');
                          }}
                          className={`px-4 py-2.5 rounded-lg text-xs font-mono font-bold border cursor-pointer ${
                            currency === curr
                              ? 'bg-charcoal-900 text-lime-accent border-charcoal-900'
                              : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                          }`}
                        >
                          {curr}
                        </button>
                      ))}
                    </div>
                  </div>

                  {user.authMode === 'firebase' && (
                    <div className="pt-5 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="font-display text-xl font-bold text-neutral-900">
                          Cloud Firestore Sample Sync
                        </h2>
                        <p className="text-xs text-neutral-500">
                          Push the 6 sample sports facilities into Cloud Firestore without overwriting existing timestamps.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={seedingCloud}
                        onClick={handleSeedCloud}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-forest-900 text-white text-xs font-semibold rounded-lg hover:bg-forest-800 cursor-pointer"
                      >
                        <CloudUpload className="w-4 h-4 text-lime-accent" />
                        <span>{seedingCloud ? 'Syncing...' : 'Sync Sample Venues'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* FACILITY INSIGHTS MODAL (BOOKING HISTORY, REVENUE, EXPENSES, MAINTENANCE) */}
      {inspectFacility && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-neutral-200 overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-charcoal-950 text-white flex items-center justify-between">
              <div>
                <p className="text-xs text-lime-accent font-semibold">
                  {inspectFacility.sportCategory} · Facility History &amp; Performance
                </p>
                <h2 className="font-display text-2xl font-bold">{inspectFacility.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectFacility(null)}
                className="text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {(() => {
                const fBookings = bookings.filter(
                  (b) => b.facilityId === inspectFacility.facilityId
                );
                const fRev = fBookings
                  .filter(
                    (b) => b.bookingStatus !== 'cancelled' && b.paymentStatus === 'paid_demo'
                  )
                  .reduce((acc, b) => acc + b.totalAmountINR, 0);
                const fExp = expenses
                  .filter((e) => e.facilityId === inspectFacility.facilityId)
                  .reduce((acc, e) => acc + e.amountINR, 0);
                const fMaint = maintenanceReports.filter(
                  (r) => r.facilityId === inspectFacility.facilityId
                );

                return (
                  <>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-3.5">
                        <p className="text-[11px] text-neutral-500">Collected Revenue</p>
                        <p className="font-mono text-lg font-bold text-forest-900">
                          {formatPrice(fRev)}
                        </p>
                      </div>
                      <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-3.5">
                        <p className="text-[11px] text-neutral-500">Recorded Expenses</p>
                        <p className="font-mono text-lg font-bold text-red-700">
                          {formatPrice(fExp)}
                        </p>
                      </div>
                      <div className="bg-forest-900 text-white rounded-xl p-3.5">
                        <p className="text-[11px] text-forest-100">Net Contribution</p>
                        <p className="font-mono text-lg font-bold text-lime-accent">
                          {formatPrice(fRev - fExp)}
                        </p>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">
                        Maintenance Status ({fMaint.length} reports)
                      </h3>
                      {fMaint.length === 0 ? (
                        <p className="text-xs text-neutral-500 bg-neutral-50 p-3 rounded-lg">
                          No maintenance issues reported for this facility.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {fMaint.map((m) => (
                            <div
                              key={m.reportId}
                              className="p-3 rounded-lg border border-neutral-200 flex items-center justify-between text-xs"
                            >
                              <div>
                                <p className="font-semibold text-neutral-900">{m.title}</p>
                                <p className="text-neutral-500">{m.description}</p>
                              </div>
                              <span className="font-semibold capitalize px-2 py-0.5 rounded bg-neutral-100 text-neutral-700 shrink-0 ml-2">
                                {m.status.replace('_', ' ')}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">
                        Facility Booking History ({fBookings.length})
                      </h3>
                      {fBookings.length === 0 ? (
                        <p className="text-xs text-neutral-500 bg-neutral-50 p-3 rounded-lg">
                          No bookings recorded yet.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {fBookings.map((b) => (
                            <div
                              key={b.bookingId}
                              className="p-3 rounded-lg border border-neutral-200 flex items-center justify-between text-xs"
                            >
                              <div>
                                <p className="font-semibold text-neutral-900">
                                  {b.customerName} · <span className="font-mono">{b.bookingId}</span>
                                </p>
                                <p className="text-neutral-500 font-mono">
                                  {b.bookingDate} · {b.startTime}–{b.endTime}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="font-mono font-bold text-forest-900">
                                  {formatPrice(b.totalAmountINR)}
                                </p>
                                <p className="capitalize text-neutral-600">{b.bookingStatus}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT FACILITY MODAL */}
      {facilityModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-2xl w-full border border-neutral-200 my-8 overflow-hidden">
            <div className="px-6 py-4 bg-charcoal-950 text-white flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">
                {editingFacility ? `Edit ${editingFacility.name}` : 'Add New Sports Facility'}
              </h2>
              <button
                type="button"
                onClick={() => setFacilityModalOpen(false)}
                aria-label="Close facility form"
                className="text-neutral-400 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFacility} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Facility Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={facForm.name}
                    onChange={(e) => setFacForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Sport Category *
                  </label>
                  <select
                    value={facForm.sportCategory}
                    onChange={(e) =>
                      setFacForm((f) => ({ ...f, sportCategory: e.target.value as SportCategory }))
                    }
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
                  >
                    {SPORTS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Area / Location *
                  </label>
                  <input
                    type="text"
                    required
                    value={facForm.location}
                    onChange={(e) => setFacForm((f) => ({ ...f, location: e.target.value }))}
                    placeholder="e.g. North Sector Sports Complex"
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Base Hourly Price (INR ₹) *
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={100000}
                    required
                    value={facForm.pricePerHourINR}
                    onChange={(e) =>
                      setFacForm((f) => ({ ...f, pricePerHourINR: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Full Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={facForm.address}
                  onChange={(e) => setFacForm((f) => ({ ...f, address: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Opening Hour
                  </label>
                  <select
                    value={facForm.openingTime}
                    onChange={(e) => setFacForm((f) => ({ ...f, openingTime: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg bg-white"
                  >
                    {HOURS_OPTIONS.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Closing Hour
                  </label>
                  <select
                    value={facForm.closingTime}
                    onChange={(e) => setFacForm((f) => ({ ...f, closingTime: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg bg-white"
                  >
                    {HOURS_OPTIONS.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Status
                  </label>
                  <select
                    value={facForm.availabilityStatus}
                    onChange={(e) =>
                      setFacForm((f) => ({
                        ...f,
                        availabilityStatus: e.target.value as AvailabilityStatus,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
                  >
                    <option value="available">Available</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="unavailable">Unavailable</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Select Facility Photograph
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {PRESET_IMAGES.map((img) => (
                    <button
                      key={img.label}
                      type="button"
                      onClick={() => setFacForm((f) => ({ ...f, imageUrl: img.url }))}
                      className={`rounded-lg overflow-hidden border-2 aspect-[4/3] cursor-pointer ${
                        facForm.imageUrl === img.url
                          ? 'border-forest-900'
                          : 'border-transparent opacity-70'
                      }`}
                      title={img.label}
                    >
                      <FacilityImage src={img.url} alt={img.label} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Surface Type
                  </label>
                  <input
                    type="text"
                    value={facForm.surfaceType}
                    onChange={(e) => setFacForm((f) => ({ ...f, surfaceType: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Capacity
                  </label>
                  <input
                    type="text"
                    value={facForm.capacity}
                    onChange={(e) => setFacForm((f) => ({ ...f, capacity: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Short Summary *
                </label>
                <input
                  type="text"
                  required
                  value={facForm.shortDescription}
                  onChange={(e) =>
                    setFacForm((f) => ({ ...f, shortDescription: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Full Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={facForm.description}
                  onChange={(e) => setFacForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Amenities (comma-separated)
                </label>
                <input
                  type="text"
                  value={facForm.amenitiesText}
                  onChange={(e) => setFacForm((f) => ({ ...f, amenitiesText: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Facility Rules (one per line)
                </label>
                <textarea
                  rows={3}
                  value={facForm.rulesText}
                  onChange={(e) => setFacForm((f) => ({ ...f, rulesText: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setFacilityModalOpen(false)}
                  className="px-4 py-2 border border-neutral-300 text-neutral-700 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingFacility}
                  className="px-5 py-2 bg-forest-900 text-white text-xs font-semibold rounded-lg hover:bg-forest-800 disabled:opacity-60 cursor-pointer"
                >
                  {savingFacility
                    ? 'Saving...'
                    : editingFacility
                    ? 'Save Changes'
                    : 'Create Facility'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE FACILITY CONFIRMATION */}
      {deleteFacilityTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full border border-neutral-200 p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-neutral-900">
              Delete {deleteFacilityTarget.name}?
            </h2>
            <p className="text-xs text-neutral-600 leading-relaxed">
              This will remove the sports facility from public exploration. Existing historical
              booking records will remain archived.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteFacilityTarget(null)}
                className="px-4 py-2 border border-neutral-300 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteFacility}
                className="px-4 py-2 bg-red-700 text-white text-xs font-semibold rounded-lg hover:bg-red-800 cursor-pointer"
              >
                Delete Facility
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INSPECT BOOKING CUSTOMER INFO MODAL */}
      {inspectBooking && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full border border-neutral-200 overflow-hidden">
            <div className="px-6 py-4 bg-charcoal-950 text-white flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-lime-accent">{inspectBooking.bookingId}</p>
                <h2 className="font-display text-2xl font-bold">{inspectBooking.facilityName}</h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectBooking(null)}
                className="text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <dl className="grid grid-cols-2 gap-4">
                <div>
                  <dt className="text-neutral-500">Customer Name</dt>
                  <dd className="font-semibold text-neutral-900 mt-0.5">
                    {inspectBooking.customerName}
                  </dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Customer Email</dt>
                  <dd className="font-semibold text-neutral-900 mt-0.5 break-all">
                    {inspectBooking.customerEmail}
                  </dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Phone</dt>
                  <dd className="font-semibold text-neutral-900 mt-0.5">
                    {inspectBooking.customerPhone || 'Not provided'}
                  </dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Slot</dt>
                  <dd className="font-mono font-semibold text-neutral-900 mt-0.5">
                    {inspectBooking.bookingDate} · {inspectBooking.startTime}–
                    {inspectBooking.endTime}
                  </dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Total Amount</dt>
                  <dd className="font-mono font-bold text-forest-900 mt-0.5">
                    {formatPrice(inspectBooking.totalAmountINR)} (₹{inspectBooking.totalAmountINR}{' '}
                    INR)
                  </dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Status / Payment</dt>
                  <dd className="font-semibold capitalize text-neutral-900 mt-0.5">
                    {inspectBooking.bookingStatus} · {inspectBooking.paymentStatus}
                  </dd>
                </div>
              </dl>
              {inspectBooking.notes && (
                <div className="p-3 rounded-lg bg-neutral-50 text-neutral-700">
                  <strong>Notes:</strong> {inspectBooking.notes}
                </div>
              )}
              <div className="flex justify-end pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setInspectBooking(null)}
                  className="px-4 py-2 bg-forest-900 text-white font-semibold rounded-lg cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INSPECT USER BOOKING HISTORY MODAL */}
      {inspectUser && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-xl w-full border border-neutral-200 overflow-hidden">
            <div className="px-6 py-4 bg-charcoal-950 text-white flex items-center justify-between">
              <div>
                <p className="text-xs text-lime-accent">User Booking History</p>
                <h2 className="font-display text-2xl font-bold">{inspectUser.fullName}</h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectUser(null)}
                className="text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <p className="text-xs text-neutral-500">
                {inspectUser.email} {inspectUser.phone ? `· ${inspectUser.phone}` : ''}
              </p>
              {bookings.filter((b) => b.userId === inspectUser.userId).length === 0 ? (
                <p className="text-sm text-neutral-500 py-6 text-center">
                  No bookings recorded for this user yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {bookings
                    .filter((b) => b.userId === inspectUser.userId)
                    .map((b) => (
                      <div
                        key={b.bookingId}
                        className="p-3.5 rounded-lg border border-neutral-200 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-semibold text-neutral-900">{b.facilityName}</p>
                          <p className="text-neutral-500 font-mono">
                            {b.bookingId} · {b.bookingDate} · {b.startTime}–{b.endTime}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-semibold text-forest-900">
                            {formatPrice(b.totalAmountINR)}
                          </p>
                          <p className="capitalize text-neutral-600">{b.bookingStatus}</p>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
