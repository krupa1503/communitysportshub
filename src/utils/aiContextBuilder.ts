import {
  AppUser,
  Booking,
  CurrencyCode,
  ExpenseRecord,
  Facility,
  MaintenanceReport,
} from '../types';
import {
  computeFinancialSummary,
  fetchAllBookingsForAdmin,
  fetchAllUsersForAdmin,
  fetchBookedHoursForDate,
  fetchBookingsForUser,
  fetchExpenses,
  fetchFacilities,
  fetchMaintenanceReports,
  SERVICE_FEE_INR,
} from '../services/dataService';
import { formatCurrency, getTodayISO, hourToTime24, time24ToHour } from './currency';

export interface MonthlyStats {
  monthLabel: string;
  monthKey: string;
  totalBookings: number;
  activeBookings: number;
  cancelledBookings: number;
  collectedRevenueINR: number;
  collectedRevenueFormatted: string;
}

export interface ChatbotContextSnapshot {
  generatedAtISO: string;
  todayDate: string;
  currency: CurrencyCode;
  role: 'admin' | 'staff' | 'user' | 'visitor';
  currentUser: {
    fullName: string;
    role: string;
    assignedFacilityIds?: string[];
    assignedFacilityNames?: string[];
  } | null;
  policies: {
    serviceFeeINR: number;
    serviceFeeFormatted: string;
    cancellationPolicy: string;
    bookingHoursSummary: string;
  };
  facilitiesSummary: {
    totalFacilities: number;
    availableCount: number;
    maintenanceCount: number;
    unavailableCount: number;
    facilities: Array<{
      facilityId: string;
      name: string;
      sportCategory: string;
      location: string;
      pricePerHourINR: number;
      pricePerHourFormatted: string;
      hours: string;
      availabilityStatus: string;
      capacity: string;
      amenities: string[];
      bookedHoursToday: string[];
      openSlotsTodayCount: number;
    }>;
  };
  // Admin-only sections
  adminFinancials?: {
    totalBookings: number;
    confirmedBookings: number;
    pendingBookings: number;
    completedBookings: number;
    cancelledBookings: number;
    collectedRevenueINR: number;
    collectedRevenueFormatted: string;
    pendingPaymentsINR: number;
    pendingPaymentsFormatted: string;
    refundedINR: number;
    refundedFormatted: string;
    recordedExpensesINR: number;
    recordedExpensesFormatted: string;
    estimatedNetProfitINR: number;
    estimatedNetProfitFormatted: string;
    mostBookedFacilityName: string;
    mostBookedFacilityCount: number;
    facilityBookingRanking: Array<{
      facilityName: string;
      sportCategory: string;
      activeBookings: number;
      collectedRevenueFormatted: string;
    }>;
    expensesByCategory: Array<{
      category: string;
      totalINR: number;
      totalFormatted: string;
      count: number;
    }>;
    recentExpenses: Array<{
      expenseId: string;
      date: string;
      category: string;
      facilityName?: string;
      description: string;
      amountFormatted: string;
    }>;
  };
  adminMonthlyComparison?: {
    thisMonth: MonthlyStats;
    lastMonth: MonthlyStats;
    bookingDifference: number;
    bookingPercentChange: string;
    revenueDifferenceFormatted: string;
  };
  adminTodaySummary?: {
    date: string;
    totalBookingsToday: number;
    confirmedToday: number;
    pendingToday: number;
    completedToday: number;
    cancelledToday: number;
    checkedInToday: number;
    collectedTodayFormatted: string;
    pendingTodayFormatted: string;
    bookingsToday: Array<{
      bookingId: string;
      customerName: string;
      facilityName: string;
      sportCategory: string;
      slot: string;
      bookingStatus: string;
      paymentStatus: string;
      checkInStatus: string;
      totalFormatted: string;
    }>;
  };
  adminAllBookings?: Array<{
    bookingId: string;
    customerName: string;
    facilityName: string;
    sportCategory: string;
    bookingDate: string;
    slot: string;
    bookingStatus: string;
    paymentStatus: string;
    checkInStatus: string;
    totalFormatted: string;
  }>;
  adminStaffAndUsersSummary?: {
    totalRegisteredUsers: number;
    staffCount: number;
    adminCount: number;
    playerCount: number;
  };
  // Staff-only sections (and maintenance shared with admin)
  staffOperations?: {
    assignedGrounds: Array<{
      facilityId: string;
      name: string;
      sportCategory: string;
      availabilityStatus: string;
      bookedHoursToday: string[];
      openSlotsTodayCount: number;
    }>;
    todayAssignedBookingsCount: number;
    todayAssignedBookings: Array<{
      bookingId: string;
      customerName: string;
      facilityName: string;
      bookingDate: string;
      slot: string;
      bookingStatus: string;
      paymentStatus: string;
      checkInStatus: string;
    }>;
    allBookingsForVerification: Array<{
      bookingId: string;
      customerName: string;
      facilityName: string;
      bookingDate: string;
      slot: string;
      bookingStatus: string;
      paymentStatus: string;
      checkInStatus: string;
      isAssignedGround: boolean;
    }>;
  };
  maintenanceUpdates?: Array<{
    reportId: string;
    facilityName: string;
    title: string;
    description: string;
    severity: string;
    status: string;
    reportedByName: string;
    updatedAt: string;
  }>;
  // User-only section (strictly scoped to the signed-in user)
  myBookingsSummary?: {
    totalMyBookings: number;
    upcomingBookingsCount: number;
    pastOrCompletedCount: number;
    cancelledCount: number;
    bookings: Array<{
      bookingId: string;
      facilityName: string;
      sportCategory: string;
      bookingDate: string;
      slot: string;
      durationHours: number;
      bookingStatus: string;
      paymentStatus: string;
      checkInStatus: string;
      totalFormatted: string;
      isUpcoming: boolean;
      notes: string;
    }>;
  };
}

function getMonthKey(dateISO: string): string {
  return dateISO.slice(0, 7); // YYYY-MM
}

function getMonthLabel(year: number, monthIndex0: number): string {
  return new Date(year, monthIndex0, 1).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

function computeMonthlyComparison(
  bookings: Booking[],
  todayISO: string,
  currency: CurrencyCode
): ChatbotContextSnapshot['adminMonthlyComparison'] {
  const [yStr, mStr] = todayISO.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;

  const thisMonthKey = `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
  const prevDate = new Date(year, monthIdx - 1, 1);
  const lastMonthKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

  const summarize = (monthKey: string, label: string): MonthlyStats => {
    const inMonth = bookings.filter((b) => getMonthKey(b.bookingDate) === monthKey);
    const active = inMonth.filter((b) => b.bookingStatus !== 'cancelled');
    const cancelled = inMonth.filter((b) => b.bookingStatus === 'cancelled');
    const collectedINR = active
      .filter((b) => b.paymentStatus === 'paid_demo')
      .reduce((sum, b) => sum + b.totalAmountINR, 0);

    return {
      monthLabel: label,
      monthKey,
      totalBookings: inMonth.length,
      activeBookings: active.length,
      cancelledBookings: cancelled.length,
      collectedRevenueINR: collectedINR,
      collectedRevenueFormatted: formatCurrency(collectedINR, currency),
    };
  };

  const thisMonth = summarize(thisMonthKey, getMonthLabel(year, monthIdx));
  const lastMonth = summarize(
    lastMonthKey,
    getMonthLabel(prevDate.getFullYear(), prevDate.getMonth())
  );

  const diff = thisMonth.totalBookings - lastMonth.totalBookings;
  const pct =
    lastMonth.totalBookings === 0
      ? thisMonth.totalBookings > 0
        ? 'No bookings recorded in last month for percentage baseline'
        : '0%'
      : `${diff >= 0 ? '+' : ''}${Math.round((diff / lastMonth.totalBookings) * 100)}%`;

  const revDiff = thisMonth.collectedRevenueINR - lastMonth.collectedRevenueINR;
  const revDiffFormatted = `${revDiff >= 0 ? '+' : '-'}${formatCurrency(Math.abs(revDiff), currency)}`;

  return {
    thisMonth,
    lastMonth,
    bookingDifference: diff,
    bookingPercentChange: pct,
    revenueDifferenceFormatted: revDiffFormatted,
  };
}

function buildFacilityRanking(bookings: Booking[], currency: CurrencyCode) {
  const map: Record<
    string,
    { facilityName: string; sportCategory: string; activeBookings: number; revenueINR: number }
  > = {};

  for (const b of bookings) {
    if (b.bookingStatus === 'cancelled') continue;
    if (!map[b.facilityId]) {
      map[b.facilityId] = {
        facilityName: b.facilityName,
        sportCategory: b.sportCategory,
        activeBookings: 0,
        revenueINR: 0,
      };
    }
    map[b.facilityId].activeBookings += 1;
    if (b.paymentStatus === 'paid_demo') {
      map[b.facilityId].revenueINR += b.totalAmountINR;
    }
  }

  return Object.values(map)
    .sort((a, b) => b.activeBookings - a.activeBookings)
    .map((item) => ({
      facilityName: item.facilityName,
      sportCategory: item.sportCategory,
      activeBookings: item.activeBookings,
      collectedRevenueFormatted: formatCurrency(item.revenueINR, currency),
    }));
}

function buildExpensesByCategory(expenses: ExpenseRecord[], currency: CurrencyCode) {
  const map: Record<string, { category: string; totalINR: number; count: number }> = {};
  for (const e of expenses) {
    if (!map[e.category]) {
      map[e.category] = { category: e.category, totalINR: 0, count: 0 };
    }
    map[e.category].totalINR += e.amountINR;
    map[e.category].count += 1;
  }
  return Object.values(map)
    .sort((a, b) => b.totalINR - a.totalINR)
    .map((c) => ({
      category: c.category,
      totalINR: c.totalINR,
      totalFormatted: formatCurrency(c.totalINR, currency),
      count: c.count,
    }));
}

function countOpenSlotsToday(facility: Facility, bookedHours: number[]): number {
  if (facility.availabilityStatus !== 'available') return 0;
  const openH = time24ToHour(facility.openingTime);
  const closeH = time24ToHour(facility.closingTime);
  const totalSlots = Math.max(0, closeH - openH);
  return Math.max(0, totalSlots - bookedHours.length);
}

/**
 * Builds a strictly role-scoped live snapshot from the application's actual data store.
 * - Admin: full bookings, financial summary, expenses, month-over-month comparison, maintenance, staff counts.
 * - Staff: assigned ground schedules, booking verification list, facility availability, maintenance reports (no admin financials).
 * - User: public facilities + strictly their own bookings only (no admin financials, no other users' bookings).
 * - Visitor: public facilities and booking/cancellation policies only.
 */
export async function buildRoleScopedAIContext(
  user: AppUser | null,
  currency: CurrencyCode
): Promise<ChatbotContextSnapshot> {
  const todayISO = getTodayISO();
  const role: ChatbotContextSnapshot['role'] = user?.role ?? 'visitor';
  const facilities = await fetchFacilities(user?.authMode);

  const bookedHoursByFacility = new Map<string, number[]>();
  await Promise.all(
    facilities.map(async (f) => {
      const hours = await fetchBookedHoursForDate(f.facilityId, todayISO, user?.authMode);
      bookedHoursByFacility.set(f.facilityId, hours);
    })
  );

  const facilityEntries = facilities.map((f) => {
    const hours = bookedHoursByFacility.get(f.facilityId) ?? [];
    return {
      facilityId: f.facilityId,
      name: f.name,
      sportCategory: f.sportCategory,
      location: f.location,
      pricePerHourINR: f.pricePerHourINR,
      pricePerHourFormatted: formatCurrency(f.pricePerHourINR, currency),
      hours: `${f.openingTime}-${f.closingTime}`,
      availabilityStatus: f.availabilityStatus,
      capacity: f.capacity,
      amenities: f.amenities,
      bookedHoursToday: hours.map((h) => `${hourToTime24(h)}-${hourToTime24(h + 1)}`),
      openSlotsTodayCount: countOpenSlotsToday(f, hours),
    };
  });

  const assignedIds = user?.assignedFacilityIds ?? [];
  const assignedNames = facilities
    .filter((f) => assignedIds.includes(f.facilityId))
    .map((f) => f.name);

  const snapshot: ChatbotContextSnapshot = {
    generatedAtISO: new Date().toISOString(),
    todayDate: todayISO,
    currency,
    role,
    currentUser: user
      ? {
          fullName: user.fullName,
          role: user.role,
          ...(user.role === 'staff'
            ? { assignedFacilityIds: assignedIds, assignedFacilityNames: assignedNames }
            : {}),
        }
      : null,
    policies: {
      serviceFeeINR: SERVICE_FEE_INR,
      serviceFeeFormatted: formatCurrency(SERVICE_FEE_INR, currency),
      cancellationPolicy:
        'Users can cancel confirmed or pending upcoming bookings from their "My Bookings" dashboard. Released time slots immediately become available again, and paid demo bookings are marked as refunded.',
      bookingHoursSummary:
        'Most facilities operate daily between 06:00 and 22:00/23:00 with real-time 1-to-3 hour slot booking and instant QR gate passes.',
    },
    facilitiesSummary: {
      totalFacilities: facilities.length,
      availableCount: facilities.filter((f) => f.availabilityStatus === 'available').length,
      maintenanceCount: facilities.filter((f) => f.availabilityStatus === 'maintenance').length,
      unavailableCount: facilities.filter((f) => f.availabilityStatus === 'unavailable').length,
      facilities: facilityEntries,
    },
  };

  if (user && user.role === 'admin') {
    const [allBookings, expenses, maintenance, allUsers] = await Promise.all([
      fetchAllBookingsForAdmin(user),
      fetchExpenses(user),
      fetchMaintenanceReports(user),
      fetchAllUsersForAdmin(user),
    ]);

    const summary = computeFinancialSummary(allBookings, expenses);
    const todayBookings = allBookings.filter((b) => b.bookingDate === todayISO);

    const collectedTodayINR = todayBookings
      .filter((b) => b.bookingStatus !== 'cancelled' && b.paymentStatus === 'paid_demo')
      .reduce((sum, b) => sum + b.totalAmountINR, 0);
    const pendingTodayINR = todayBookings
      .filter((b) => b.bookingStatus !== 'cancelled' && b.paymentStatus === 'pending_venue')
      .reduce((sum, b) => sum + b.totalAmountINR, 0);

    snapshot.adminFinancials = {
      totalBookings: summary.totalBookings,
      confirmedBookings: summary.confirmedBookings,
      pendingBookings: summary.pendingBookings,
      completedBookings: summary.completedBookings,
      cancelledBookings: summary.cancelledBookings,
      collectedRevenueINR: summary.collectedRevenueINR,
      collectedRevenueFormatted: formatCurrency(summary.collectedRevenueINR, currency),
      pendingPaymentsINR: summary.pendingPaymentsINR,
      pendingPaymentsFormatted: formatCurrency(summary.pendingPaymentsINR, currency),
      refundedINR: summary.refundedINR,
      refundedFormatted: formatCurrency(summary.refundedINR, currency),
      recordedExpensesINR: summary.recordedExpensesINR,
      recordedExpensesFormatted: formatCurrency(summary.recordedExpensesINR, currency),
      estimatedNetProfitINR: summary.estimatedProfitINR,
      estimatedNetProfitFormatted: formatCurrency(summary.estimatedProfitINR, currency),
      mostBookedFacilityName: summary.mostBookedFacilityName,
      mostBookedFacilityCount: summary.mostBookedFacilityCount,
      facilityBookingRanking: buildFacilityRanking(allBookings, currency),
      expensesByCategory: buildExpensesByCategory(expenses, currency),
      recentExpenses: expenses.slice(0, 20).map((e) => ({
        expenseId: e.expenseId,
        date: e.expenseDate,
        category: e.category,
        facilityName: e.facilityName,
        description: e.description,
        amountFormatted: formatCurrency(e.amountINR, currency),
      })),
    };

    snapshot.adminMonthlyComparison = computeMonthlyComparison(allBookings, todayISO, currency);

    snapshot.adminTodaySummary = {
      date: todayISO,
      totalBookingsToday: todayBookings.length,
      confirmedToday: todayBookings.filter((b) => b.bookingStatus === 'confirmed').length,
      pendingToday: todayBookings.filter((b) => b.bookingStatus === 'pending').length,
      completedToday: todayBookings.filter((b) => b.bookingStatus === 'completed').length,
      cancelledToday: todayBookings.filter((b) => b.bookingStatus === 'cancelled').length,
      checkedInToday: todayBookings.filter((b) => b.checkInStatus === 'checked_in').length,
      collectedTodayFormatted: formatCurrency(collectedTodayINR, currency),
      pendingTodayFormatted: formatCurrency(pendingTodayINR, currency),
      bookingsToday: todayBookings.map((b) => ({
        bookingId: b.bookingId,
        customerName: b.customerName,
        facilityName: b.facilityName,
        sportCategory: b.sportCategory,
        slot: `${b.startTime}-${b.endTime}`,
        bookingStatus: b.bookingStatus,
        paymentStatus: b.paymentStatus,
        checkInStatus: b.checkInStatus ?? 'not_checked_in',
        totalFormatted: formatCurrency(b.totalAmountINR, currency),
      })),
    };

    snapshot.adminAllBookings = allBookings.slice(0, 60).map((b) => ({
      bookingId: b.bookingId,
      customerName: b.customerName,
      facilityName: b.facilityName,
      sportCategory: b.sportCategory,
      bookingDate: b.bookingDate,
      slot: `${b.startTime}-${b.endTime}`,
      bookingStatus: b.bookingStatus,
      paymentStatus: b.paymentStatus,
      checkInStatus: b.checkInStatus ?? 'not_checked_in',
      totalFormatted: formatCurrency(b.totalAmountINR, currency),
    }));

    snapshot.adminStaffAndUsersSummary = {
      totalRegisteredUsers: allUsers.length,
      staffCount: allUsers.filter((u) => u.role === 'staff').length,
      adminCount: allUsers.filter((u) => u.role === 'admin').length,
      playerCount: allUsers.filter((u) => u.role === 'user').length,
    };

    snapshot.maintenanceUpdates = maintenance.map((m) => ({
      reportId: m.reportId,
      facilityName: m.facilityName,
      title: m.title,
      description: m.description,
      severity: m.severity,
      status: m.status,
      reportedByName: m.reportedByName,
      updatedAt: m.updatedAt,
    }));
  } else if (user && user.role === 'staff') {
    const [allBookings, maintenance] = await Promise.all([
      fetchAllBookingsForAdmin(user),
      fetchMaintenanceReports(user),
    ]);

    const assignedSet = new Set(assignedIds);
    const hasSpecificAssignments = assignedSet.size > 0;
    const assignedFacilities = hasSpecificAssignments
      ? facilityEntries.filter((f) => assignedSet.has(f.facilityId))
      : facilityEntries;

    const todayAssignedBookings = allBookings.filter(
      (b) =>
        b.bookingDate === todayISO &&
        (!hasSpecificAssignments || assignedSet.has(b.facilityId))
    );

    snapshot.staffOperations = {
      assignedGrounds: assignedFacilities.map((f) => ({
        facilityId: f.facilityId,
        name: f.name,
        sportCategory: f.sportCategory,
        availabilityStatus: f.availabilityStatus,
        bookedHoursToday: f.bookedHoursToday,
        openSlotsTodayCount: f.openSlotsTodayCount,
      })),
      todayAssignedBookingsCount: todayAssignedBookings.length,
      todayAssignedBookings: todayAssignedBookings.map((b) => ({
        bookingId: b.bookingId,
        customerName: b.customerName,
        facilityName: b.facilityName,
        bookingDate: b.bookingDate,
        slot: `${b.startTime}-${b.endTime}`,
        bookingStatus: b.bookingStatus,
        paymentStatus: b.paymentStatus,
        checkInStatus: b.checkInStatus ?? 'not_checked_in',
      })),
      allBookingsForVerification: allBookings.slice(0, 60).map((b) => ({
        bookingId: b.bookingId,
        customerName: b.customerName,
        facilityName: b.facilityName,
        bookingDate: b.bookingDate,
        slot: `${b.startTime}-${b.endTime}`,
        bookingStatus: b.bookingStatus,
        paymentStatus: b.paymentStatus,
        checkInStatus: b.checkInStatus ?? 'not_checked_in',
        isAssignedGround: !hasSpecificAssignments || assignedSet.has(b.facilityId),
      })),
    };

    snapshot.maintenanceUpdates = maintenance.map((m) => ({
      reportId: m.reportId,
      facilityName: m.facilityName,
      title: m.title,
      description: m.description,
      severity: m.severity,
      status: m.status,
      reportedByName: m.reportedByName,
      updatedAt: m.updatedAt,
    }));
  } else if (user && user.role === 'user') {
    const myBookings = await fetchBookingsForUser(user);
    const enriched = myBookings.map((b) => {
      const isUpcoming = b.bookingDate >= todayISO && b.bookingStatus !== 'cancelled' && b.bookingStatus !== 'completed';
      return {
        bookingId: b.bookingId,
        facilityName: b.facilityName,
        sportCategory: b.sportCategory,
        bookingDate: b.bookingDate,
        slot: `${b.startTime}-${b.endTime}`,
        durationHours: b.duration,
        bookingStatus: b.bookingStatus,
        paymentStatus: b.paymentStatus,
        checkInStatus: b.checkInStatus ?? 'not_checked_in',
        totalFormatted: formatCurrency(b.totalAmountINR, currency),
        isUpcoming,
        notes: b.notes,
      };
    });

    snapshot.myBookingsSummary = {
      totalMyBookings: enriched.length,
      upcomingBookingsCount: enriched.filter((b) => b.isUpcoming).length,
      pastOrCompletedCount: enriched.filter(
        (b) => !b.isUpcoming && b.bookingStatus !== 'cancelled'
      ).length,
      cancelledCount: enriched.filter((b) => b.bookingStatus === 'cancelled').length,
      bookings: enriched,
    };
  }

  return snapshot;
}
