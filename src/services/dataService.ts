import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AppNotification,
  AppUser,
  Booking,
  BookingStatus,
  BookingVerification,
  CheckInStatus,
  ContactInquiry,
  CurrencyCode,
  ExpenseRecord,
  Facility,
  MaintenanceReport,
  MaintenanceStatus,
  PaymentMethod,
  PaymentStatus,
  SlotLock,
  UserRole,
} from '../types';
import {
  createSeedBookings,
  createSeedExpenses,
  createSeedMaintenanceReports,
  createSeedSlotLocks,
  SEED_FACILITIES,
  SEED_USERS,
} from '../data/seedData';
import {
  auth,
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
} from '../firebase';
import { hourToTime24, time24ToHour } from '../utils/currency';

export const SERVICE_FEE_INR = 50;

const KEYS = {
  facilities: 'csh_facilities_v2',
  bookings: 'csh_bookings_v2',
  slotLocks: 'csh_slot_locks_v2',
  users: 'csh_users_v2',
  expenses: 'csh_expenses_v2',
  maintenance: 'csh_maintenance_v2',
  inquiries: 'csh_inquiries_v2',
} as const;

function readJSON<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      return JSON.parse(raw) as T;
    }
  } catch {
    // ignore storage errors
  }
  const initial = fallback();
  writeJSON(key, initial);
  return initial;
}

function writeJSON<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function getFacilitiesStore(): Facility[] {
  const list = readJSON<Facility[]>(KEYS.facilities, () => [...SEED_FACILITIES]);
  return list.length > 0 ? list : [...SEED_FACILITIES];
}

function getBookingsStore(): Booking[] {
  return readJSON<Booking[]>(KEYS.bookings, () => createSeedBookings());
}

function getSlotLocksStore(): SlotLock[] {
  return readJSON<SlotLock[]>(KEYS.slotLocks, () => createSeedSlotLocks(getBookingsStore()));
}

function getUsersStore(): AppUser[] {
  return readJSON<AppUser[]>(KEYS.users, () => [...SEED_USERS]);
}

function getExpensesStore(): ExpenseRecord[] {
  return readJSON<ExpenseRecord[]>(KEYS.expenses, () => createSeedExpenses());
}

function getMaintenanceStore(): MaintenanceReport[] {
  return readJSON<MaintenanceReport[]>(KEYS.maintenance, () => createSeedMaintenanceReports());
}

function toISOStringSafe(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (
    val &&
    typeof val === 'object' &&
    'toDate' in val &&
    typeof (val as { toDate?: unknown }).toDate === 'function'
  ) {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string' && val.trim()) {
    return val;
  }
  return new Date().toISOString();
}

function clampStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function shouldUseFirestore(authMode?: 'firebase' | 'demo'): boolean {
  if (!isFirebaseConfigured()) return false;
  if (authMode === 'demo') return false;
  if (authMode === 'firebase') return true;
  return Boolean(auth.currentUser);
}

function hydrateUserDoc(data: Record<string, unknown>, id: string): AppUser {
  const base: AppUser = {
    userId: String(data.userId || id),
    fullName: String(data.fullName || 'Community Member'),
    email: String(data.email || ''),
    phone: String(data.phone || ''),
    role: (data.role === 'admin' || data.role === 'staff' ? data.role : 'user') as UserRole,
    isDemoData: Boolean(data.isDemoData),
    authMode: data.authMode === 'demo' ? 'demo' : 'firebase',
    createdAt: toISOStringSafe(data.createdAt),
    updatedAt: toISOStringSafe(data.updatedAt),
  };
  if (typeof data.photoURL === 'string' && data.photoURL) {
    base.photoURL = data.photoURL;
  }
  if (Array.isArray(data.assignedFacilityIds)) {
    base.assignedFacilityIds = data.assignedFacilityIds.map(String);
  }
  return base;
}

function hydrateFacilityDoc(data: Record<string, unknown>, id: string): Facility {
  const fac: Facility = {
    facilityId: String(data.facilityId || id),
    name: String(data.name || 'Sports Facility'),
    sportCategory: String(data.sportCategory || 'Football') as Facility['sportCategory'],
    description: String(data.description || ''),
    shortDescription: String(data.shortDescription || ''),
    location: String(data.location || ''),
    address: String(data.address || ''),
    imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls.map(String) : [],
    amenities: Array.isArray(data.amenities) ? data.amenities.map(String) : [],
    rules: Array.isArray(data.rules) ? data.rules.map(String) : [],
    pricePerHourINR: Number(data.pricePerHourINR || 0),
    openingTime: String(data.openingTime || '06:00'),
    closingTime: String(data.closingTime || '22:00'),
    availabilityStatus: (data.availabilityStatus === 'maintenance' ||
    data.availabilityStatus === 'unavailable'
      ? data.availabilityStatus
      : 'available') as Facility['availabilityStatus'],
    surfaceType: String(data.surfaceType || ''),
    capacity: String(data.capacity || ''),
    isDemoData: Boolean(data.isDemoData),
    createdAt: toISOStringSafe(data.createdAt),
    updatedAt: toISOStringSafe(data.updatedAt),
  };
  if (Array.isArray(data.categoryTags)) {
    fac.categoryTags = data.categoryTags as Facility['categoryTags'];
  }
  return fac;
}

function hydrateBookingDoc(data: Record<string, unknown>, id: string): Booking {
  const booking: Booking = {
    bookingId: String(data.bookingId || id),
    userId: String(data.userId || ''),
    customerName: String(data.customerName || ''),
    customerEmail: String(data.customerEmail || ''),
    customerPhone: String(data.customerPhone || ''),
    notes: String(data.notes || ''),
    facilityId: String(data.facilityId || ''),
    facilityName: String(data.facilityName || ''),
    facilityImage: String(data.facilityImage || ''),
    sportCategory: String(data.sportCategory || 'Football') as Booking['sportCategory'],
    bookingDate: String(data.bookingDate || ''),
    startTime: String(data.startTime || '06:00'),
    endTime: String(data.endTime || '07:00'),
    duration: Number(data.duration || 1),
    hourlyPriceINR: Number(data.hourlyPriceINR || 0),
    serviceFeeINR: Number(data.serviceFeeINR || SERVICE_FEE_INR),
    totalAmountINR: Number(data.totalAmountINR || 0),
    displayCurrency: (data.displayCurrency === 'USD' || data.displayCurrency === 'EUR'
      ? data.displayCurrency
      : 'INR') as CurrencyCode,
    paymentMethod: (data.paymentMethod || 'demo_upi') as PaymentMethod,
    paymentStatus: (data.paymentStatus || 'paid_demo') as PaymentStatus,
    bookingStatus: (data.bookingStatus || 'confirmed') as BookingStatus,
    checkInStatus: (data.checkInStatus || 'not_checked_in') as CheckInStatus,
    isDemoData: Boolean(data.isDemoData),
    createdAt: toISOStringSafe(data.createdAt),
    updatedAt: toISOStringSafe(data.updatedAt),
  };
  if (typeof data.checkedInAt === 'string' && data.checkedInAt) {
    booking.checkedInAt = data.checkedInAt;
  }
  if (typeof data.checkedOutAt === 'string' && data.checkedOutAt) {
    booking.checkedOutAt = data.checkedOutAt;
  }
  return booking;
}

function hydrateExpenseDoc(data: Record<string, unknown>, id: string): ExpenseRecord {
  return {
    expenseId: String(data.expenseId || id),
    category: (data.category || 'Other') as ExpenseRecord['category'],
    description: String(data.description || ''),
    amountINR: Number(data.amountINR || 0),
    expenseDate: String(data.expenseDate || ''),
    facilityId: String(data.facilityId || 'general'),
    facilityName: String(data.facilityName || 'General Complex'),
    isDemoData: Boolean(data.isDemoData),
    createdBy: String(data.createdBy || 'Admin'),
    createdAt: toISOStringSafe(data.createdAt),
  };
}

function hydrateMaintenanceDoc(data: Record<string, unknown>, id: string): MaintenanceReport {
  return {
    reportId: String(data.reportId || id),
    facilityId: String(data.facilityId || ''),
    facilityName: String(data.facilityName || ''),
    title: String(data.title || ''),
    description: String(data.description || ''),
    severity: (data.severity || 'medium') as MaintenanceReport['severity'],
    status: (data.status || 'open') as MaintenanceStatus,
    reportedByUserId: String(data.reportedByUserId || ''),
    reportedByName: String(data.reportedByName || ''),
    isDemoData: Boolean(data.isDemoData),
    createdAt: toISOStringSafe(data.createdAt),
    updatedAt: toISOStringSafe(data.updatedAt),
  };
}

function buildFacilityWritePayload(
  facilityInput: Omit<Facility, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    facilityId: clampStr(facilityInput.facilityId, 128),
    name: clampStr(facilityInput.name, 140),
    sportCategory: clampStr(facilityInput.sportCategory, 60),
    description: clampStr(facilityInput.description || facilityInput.shortDescription || 'Community sports facility.', 2000),
    shortDescription: clampStr(facilityInput.shortDescription || facilityInput.name, 400),
    location: clampStr(facilityInput.location || 'Central Sports Precinct', 160),
    address: clampStr(facilityInput.address || facilityInput.location || 'Community Sports Hub', 300),
    imageUrls: (facilityInput.imageUrls.length > 0 ? facilityInput.imageUrls : ['sport-art:football']).slice(0, 8),
    amenities: (facilityInput.amenities || []).slice(0, 20),
    rules: (facilityInput.rules || []).slice(0, 20),
    pricePerHourINR: Math.max(0, Math.min(100000, Number(facilityInput.pricePerHourINR) || 0)),
    openingTime: facilityInput.openingTime || '06:00',
    closingTime: facilityInput.closingTime || '22:00',
    availabilityStatus: facilityInput.availabilityStatus || 'available',
    surfaceType: clampStr(facilityInput.surfaceType || 'Standard Sports Surface', 160),
    capacity: clampStr(facilityInput.capacity || 'Up to 12 players', 120),
    isDemoData: Boolean(facilityInput.isDemoData),
    updatedAt: serverTimestamp(),
  };
  if (facilityInput.categoryTags && facilityInput.categoryTags.length > 0) {
    payload.categoryTags = facilityInput.categoryTags.slice(0, 10);
  }
  if (isNew) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

// ============================================================================
// FACILITIES
// ============================================================================

export async function fetchFacilities(authMode?: 'firebase' | 'demo'): Promise<Facility[]> {
  if (authMode === 'demo') {
    return getFacilitiesStore();
  }
  if (isFirebaseConfigured()) {
    const path = 'facilities';
    try {
      const q = query(
        collection(db, path),
        where('availabilityStatus', 'in', ['available', 'maintenance', 'unavailable']),
        limit(50)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs
          .map((d) => hydrateFacilityDoc(d.data() as Record<string, unknown>, d.id))
          .sort((a, b) => a.name.localeCompare(b.name));
      }
    } catch (error) {
      if (authMode === 'firebase') {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  }
  return getFacilitiesStore();
}

export async function saveFacility(
  facilityInput: Omit<Facility, 'createdAt' | 'updatedAt'> & { createdAt?: string },
  isEdit: boolean,
  authMode?: 'firebase' | 'demo'
): Promise<Facility> {
  const now = new Date().toISOString();
  if (shouldUseFirestore(authMode)) {
    const path = `facilities/${facilityInput.facilityId}`;
    const ref = doc(db, 'facilities', facilityInput.facilityId);
    try {
      const existingSnap = isEdit ? await getDoc(ref) : null;
      if (existingSnap && existingSnap.exists()) {
        await updateDoc(ref, buildFacilityWritePayload(facilityInput, false));
      } else {
        await setDoc(ref, buildFacilityWritePayload(facilityInput, true));
      }
      const savedSnap = await getDoc(ref);
      if (savedSnap.exists()) {
        return hydrateFacilityDoc(savedSnap.data() as Record<string, unknown>, savedSnap.id);
      }
    } catch (error) {
      handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  }

  const saved: Facility = {
    ...facilityInput,
    createdAt: facilityInput.createdAt || now,
    updatedAt: now,
  };
  const current = getFacilitiesStore();
  const exists = current.some((f) => f.facilityId === saved.facilityId);
  const next = exists
    ? current.map((f) => (f.facilityId === saved.facilityId ? saved : f))
    : [saved, ...current];
  writeJSON(KEYS.facilities, next);
  return saved;
}

export async function removeFacility(
  facilityId: string,
  authMode?: 'firebase' | 'demo'
): Promise<void> {
  if (shouldUseFirestore(authMode)) {
    const path = `facilities/${facilityId}`;
    try {
      await deleteDoc(doc(db, 'facilities', facilityId));
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  const next = getFacilitiesStore().filter((f) => f.facilityId !== facilityId);
  writeJSON(KEYS.facilities, next);
}

export async function seedSampleFacilitiesToCloud(): Promise<number> {
  if (isFirebaseConfigured() && auth.currentUser) {
    const path = 'facilities';
    try {
      const existingSnap = await getDocs(
        query(
          collection(db, path),
          where('availabilityStatus', 'in', ['available', 'maintenance', 'unavailable']),
          limit(50)
        )
      );
      const existingIds = new Set(existingSnap.docs.map((d) => d.id));
      const missing = SEED_FACILITIES.filter((f) => !existingIds.has(f.facilityId));
      if (missing.length > 0) {
        const batch = writeBatch(db);
        for (const fac of missing) {
          batch.set(doc(db, 'facilities', fac.facilityId), buildFacilityWritePayload(fac, true));
        }
        await batch.commit();
      }
      return SEED_FACILITIES.length;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  const current = getFacilitiesStore();
  const existingIds = new Set(current.map((f) => f.facilityId));
  const missing = SEED_FACILITIES.filter((f) => !existingIds.has(f.facilityId));
  if (missing.length > 0) {
    writeJSON(KEYS.facilities, [...current, ...missing]);
  }
  return SEED_FACILITIES.length;
}

// ============================================================================
// SLOT LOCKS & BOOKINGS (+ ATOMIC PAYMENTS & NOTIFICATIONS)
// ============================================================================

export async function fetchBookedHoursForDate(
  facilityId: string,
  bookingDate: string,
  authMode?: 'firebase' | 'demo'
): Promise<number[]> {
  if (authMode !== 'demo' && isFirebaseConfigured()) {
    const path = 'slotLocks';
    try {
      const q = query(
        collection(db, path),
        where('facilityId', '==', facilityId),
        where('bookingDate', '==', bookingDate),
        where('status', '==', 'active'),
        limit(24)
      );
      const snap = await getDocs(q);
      const activeHours = new Set<number>();
      snap.forEach((d) => {
        const hr = Number(d.data().hour);
        if (!Number.isNaN(hr)) activeHours.add(hr);
      });
      return Array.from(activeHours).sort((a, b) => a - b);
    } catch (error) {
      if (authMode === 'firebase') {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  }

  const locks = getSlotLocksStore();
  const activeHours = new Set<number>();
  for (const lock of locks) {
    if (
      lock.facilityId === facilityId &&
      lock.bookingDate === bookingDate &&
      lock.status === 'active'
    ) {
      activeHours.add(lock.hour);
    }
  }
  return Array.from(activeHours).sort((a, b) => a - b);
}

export interface CreateBookingInput {
  facility: Facility;
  user: AppUser;
  bookingDate: string;
  startTime: string;
  duration: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  notes: string;
  displayCurrency: CurrencyCode;
  paymentMethod: PaymentMethod;
}

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  const { facility, user, bookingDate, startTime, duration } = input;
  const startH = time24ToHour(startTime);
  const endTime = hourToTime24(startH + duration);
  const neededHours = Array.from({ length: duration }, (_, i) => startH + i);
  const now = new Date().toISOString();
  const bookingId = `CSH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const subtotal = facility.pricePerHourINR * duration;
  const total = subtotal + SERVICE_FEE_INR;
  const isVenuePay = input.paymentMethod === 'pay_at_venue';
  const paymentStatus: PaymentStatus = isVenuePay ? 'pending_venue' : 'paid_demo';
  const bookingStatus: BookingStatus = isVenuePay ? 'pending' : 'confirmed';

  if (shouldUseFirestore(user.authMode) && auth.currentUser) {
    const uid = auth.currentUser.uid;
    const lockDocs: Array<{ slotKey: string; hour: number; existsReleased: boolean }> = [];

    for (const hr of neededHours) {
      const slotKey = `${facility.facilityId}_${bookingDate}_${hr}`;
      const lockSnap = await getDoc(doc(db, 'slotLocks', slotKey));
      if (lockSnap.exists() && lockSnap.data().status === 'active') {
        throw new Error(
          `The ${hourToTime24(hr)} slot is already reserved. Please select another time window.`
        );
      }
      lockDocs.push({
        slotKey,
        hour: hr,
        existsReleased: lockSnap.exists() && lockSnap.data().status === 'released',
      });
    }

    const bookingPayload = {
      bookingId,
      userId: uid,
      customerName: clampStr(input.customerName || user.fullName, 120),
      customerEmail: clampStr(input.customerEmail || user.email, 200),
      customerPhone: clampStr(input.customerPhone || user.phone || '', 40),
      notes: clampStr(input.notes || '', 500),
      facilityId: clampStr(facility.facilityId, 128),
      facilityName: clampStr(facility.name, 160),
      facilityImage: clampStr(facility.imageUrls[0] || '', 500),
      sportCategory: clampStr(facility.sportCategory, 60),
      bookingDate,
      startTime,
      endTime,
      duration,
      hourlyPriceINR: facility.pricePerHourINR,
      serviceFeeINR: SERVICE_FEE_INR,
      totalAmountINR: total,
      displayCurrency: input.displayCurrency,
      paymentMethod: input.paymentMethod,
      paymentStatus,
      bookingStatus,
      checkInStatus: 'not_checked_in' as CheckInStatus,
      isDemoData: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const paymentId = `PAY-${bookingId}`;
    const paymentPayload = {
      paymentId,
      bookingId,
      userId: uid,
      facilityId: clampStr(facility.facilityId, 128),
      facilityName: clampStr(facility.name, 160),
      amountINR: total,
      displayCurrency: input.displayCurrency,
      paymentMethod: input.paymentMethod,
      paymentStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const notificationId = `NTF-${bookingId}-new`;
    const notificationPayload = {
      notificationId,
      userId: uid,
      title: isVenuePay ? 'Booking Reserved (Pay at Venue)' : 'Booking Confirmed',
      message: clampStr(
        `${facility.name} reserved for ${bookingDate} (${startTime}–${endTime}). Booking ID: ${bookingId}.`,
        600
      ),
      type: 'booking_confirmed' as const,
      bookingId,
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'bookings', bookingId), bookingPayload);
    for (const item of lockDocs) {
      const lockRef = doc(db, 'slotLocks', item.slotKey);
      if (item.existsReleased) {
        batch.update(lockRef, {
          bookingId,
          userId: uid,
          status: 'active',
          createdAt: serverTimestamp(),
        });
      } else {
        batch.set(lockRef, {
          slotKey: item.slotKey,
          facilityId: clampStr(facility.facilityId, 128),
          bookingDate,
          hour: item.hour,
          bookingId,
          userId: uid,
          status: 'active',
          createdAt: serverTimestamp(),
        });
      }
    }
    batch.set(doc(db, 'payments', paymentId), paymentPayload);
    batch.set(doc(db, 'notifications', notificationId), notificationPayload);

    try {
      await batch.commit();
      return {
        ...bookingPayload,
        sportCategory: facility.sportCategory,
        createdAt: now,
        updatedAt: now,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `bookings/${bookingId}`);
    }
  }

  // Local demonstration mode fallback (preserves existing localStorage data)
  const locks = getSlotLocksStore();
  const conflict = neededHours.find((hr) =>
    locks.some(
      (l) =>
        l.facilityId === facility.facilityId &&
        l.bookingDate === bookingDate &&
        l.hour === hr &&
        l.status === 'active'
    )
  );
  if (conflict !== undefined) {
    throw new Error(
      `The ${hourToTime24(conflict)} slot is already reserved. Please select another time window.`
    );
  }

  const booking: Booking = {
    bookingId,
    userId: user.userId,
    customerName: input.customerName.trim(),
    customerEmail: input.customerEmail.trim(),
    customerPhone: input.customerPhone.trim(),
    notes: input.notes.trim(),
    facilityId: facility.facilityId,
    facilityName: facility.name,
    facilityImage: facility.imageUrls[0] || '',
    sportCategory: facility.sportCategory,
    bookingDate,
    startTime,
    endTime,
    duration,
    hourlyPriceINR: facility.pricePerHourINR,
    serviceFeeINR: SERVICE_FEE_INR,
    totalAmountINR: total,
    displayCurrency: input.displayCurrency,
    paymentMethod: input.paymentMethod,
    paymentStatus,
    bookingStatus,
    checkInStatus: 'not_checked_in',
    isDemoData: user.authMode !== 'firebase',
    createdAt: now,
    updatedAt: now,
  };

  const newLocks: SlotLock[] = neededHours.map((hr) => ({
    slotKey: `${facility.facilityId}_${bookingDate}_${hr}`,
    facilityId: facility.facilityId,
    bookingDate,
    hour: hr,
    bookingId,
    userId: user.userId,
    status: 'active',
    createdAt: now,
  }));

  writeJSON(KEYS.slotLocks, [...locks, ...newLocks]);
  writeJSON(KEYS.bookings, [booking, ...getBookingsStore()]);

  return booking;
}

export async function fetchBookingById(bookingId: string): Promise<Booking | null> {
  const clean = bookingId.trim().toUpperCase();
  if (isFirebaseConfigured() && auth.currentUser) {
    const path = `bookings/${clean}`;
    try {
      const snap = await getDoc(doc(db, 'bookings', clean));
      if (snap.exists()) {
        return hydrateBookingDoc(snap.data() as Record<string, unknown>, snap.id);
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  const found = getBookingsStore().find((b) => b.bookingId.toUpperCase() === clean);
  return found || null;
}

export async function fetchBookingsForUser(user: AppUser): Promise<Booking[]> {
  if (shouldUseFirestore(user.authMode) && auth.currentUser) {
    const path = 'bookings';
    try {
      const q = query(
        collection(db, path),
        where('userId', '==', auth.currentUser.uid),
        limit(100)
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => hydrateBookingDoc(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  return getBookingsStore().filter(
    (b) => b.userId === user.userId || b.customerEmail.toLowerCase() === user.email.toLowerCase()
  );
}

export async function fetchAllBookingsForAdmin(user: AppUser): Promise<Booking[]> {
  if (shouldUseFirestore(user.authMode) && auth.currentUser) {
    const path = 'bookings';
    try {
      const q = query(collection(db, path), limit(200));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => hydrateBookingDoc(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  return getBookingsStore();
}

export async function updateBookingStatus(
  booking: Booking,
  nextStatus: BookingStatus,
  nextPayment: PaymentStatus,
  actor: AppUser
): Promise<Booking> {
  const now = new Date().toISOString();

  if (shouldUseFirestore(actor.authMode) && auth.currentUser) {
    const path = `bookings/${booking.bookingId}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'bookings', booking.bookingId), {
        bookingStatus: nextStatus,
        paymentStatus: nextPayment,
        updatedAt: serverTimestamp(),
      });

      const paymentRef = doc(db, 'payments', `PAY-${booking.bookingId}`);
      const paymentSnap = await getDoc(paymentRef);
      if (paymentSnap.exists() && paymentSnap.data().paymentStatus !== nextPayment) {
        batch.update(paymentRef, {
          paymentStatus: nextPayment,
          updatedAt: serverTimestamp(),
        });
      }

      if (nextStatus === 'cancelled') {
        const startH = time24ToHour(booking.startTime);
        for (let i = 0; i < booking.duration; i++) {
          const slotKey = `${booking.facilityId}_${booking.bookingDate}_${startH + i}`;
          const lockRef = doc(db, 'slotLocks', slotKey);
          const lockSnap = await getDoc(lockRef);
          if (lockSnap.exists() && lockSnap.data().bookingId === booking.bookingId) {
            batch.delete(lockRef);
          }
        }
      }

      const notifId = `NTF-${booking.bookingId}-${Date.now().toString(36)}`;
      batch.set(doc(db, 'notifications', notifId), {
        notificationId: notifId,
        userId: booking.userId,
        title:
          nextStatus === 'cancelled'
            ? 'Booking Cancelled'
            : `Booking ${nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)}`,
        message: clampStr(
          `Booking ${booking.bookingId} (${booking.facilityName}, ${booking.bookingDate}) is now ${nextStatus}. Payment status: ${nextPayment.replace('_', ' ')}.`,
          600
        ),
        type: nextStatus === 'cancelled' ? 'booking_cancelled' : 'payment_update',
        bookingId: booking.bookingId,
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      return {
        ...booking,
        bookingStatus: nextStatus,
        paymentStatus: nextPayment,
        updatedAt: now,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const updated: Booking = {
    ...booking,
    bookingStatus: nextStatus,
    paymentStatus: nextPayment,
    updatedAt: now,
  };

  const nextBookings = getBookingsStore().map((b) =>
    b.bookingId === booking.bookingId ? updated : b
  );
  writeJSON(KEYS.bookings, nextBookings);

  if (nextStatus === 'cancelled') {
    const nextLocks = getSlotLocksStore().map((l) =>
      l.bookingId === booking.bookingId ? { ...l, status: 'released' as const } : l
    );
    writeJSON(KEYS.slotLocks, nextLocks);
  }

  return updated;
}

export async function cancelUserBooking(booking: Booking, user: AppUser): Promise<Booking> {
  const nextPayment: PaymentStatus =
    booking.paymentStatus === 'paid_demo' ? 'refunded_demo' : booking.paymentStatus;
  return updateBookingStatus(booking, 'cancelled', nextPayment, user);
}

export async function updateBookingCheckIn(
  bookingId: string,
  checkInStatus: CheckInStatus
): Promise<Booking> {
  const now = new Date().toISOString();
  const cleanId = bookingId.trim().toUpperCase();

  if (isFirebaseConfigured() && auth.currentUser) {
    const path = `bookings/${cleanId}`;
    try {
      const ref = doc(db, 'bookings', cleanId);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        throw new Error(`Booking ${bookingId} was not found.`);
      }
      const target = hydrateBookingDoc(snap.data() as Record<string, unknown>, snap.id);
      const patch: Record<string, unknown> = {
        checkInStatus,
        updatedAt: serverTimestamp(),
      };
      if (checkInStatus === 'checked_in') {
        patch.checkedInAt = now;
      }
      if (checkInStatus === 'checked_out') {
        patch.checkedOutAt = now;
        patch.bookingStatus = 'completed';
      }
      await updateDoc(ref, patch);
      return {
        ...target,
        checkInStatus,
        checkedInAt: checkInStatus === 'checked_in' ? now : target.checkedInAt,
        checkedOutAt: checkInStatus === 'checked_out' ? now : target.checkedOutAt,
        bookingStatus: checkInStatus === 'checked_out' ? 'completed' : target.bookingStatus,
        updatedAt: now,
      };
    } catch (error) {
      if (error instanceof Error && error.message.includes('was not found')) {
        throw error;
      }
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const list = getBookingsStore();
  const target = list.find((b) => b.bookingId.toUpperCase() === cleanId);
  if (!target) {
    throw new Error(`Booking ${bookingId} was not found.`);
  }
  const updated: Booking = {
    ...target,
    checkInStatus,
    checkedInAt: checkInStatus === 'checked_in' ? now : target.checkedInAt,
    checkedOutAt: checkInStatus === 'checked_out' ? now : target.checkedOutAt,
    bookingStatus: checkInStatus === 'checked_out' ? 'completed' : target.bookingStatus,
    updatedAt: now,
  };
  writeJSON(
    KEYS.bookings,
    list.map((b) => (b.bookingId === target.bookingId ? updated : b))
  );
  return updated;
}

export async function verifyBookingById(rawInput: string): Promise<{
  booking: Booking | null;
  verification: BookingVerification | null;
}> {
  let bookingId = rawInput.trim();
  try {
    const parsed = JSON.parse(rawInput);
    if (parsed && typeof parsed.bookingId === 'string') {
      bookingId = parsed.bookingId;
    }
  } catch {
    // plain booking ID string
  }

  const booking = await fetchBookingById(bookingId);
  if (!booking) return { booking: null, verification: null };

  return {
    booking,
    verification: {
      bookingId: booking.bookingId,
      facilityId: booking.facilityId,
      facilityName: booking.facilityName,
      bookingDate: booking.bookingDate,
      startTime: booking.startTime,
      endTime: booking.endTime,
      duration: booking.duration,
      bookingStatus: booking.bookingStatus,
      paymentStatus: booking.paymentStatus,
      checkInStatus: booking.checkInStatus,
    },
  };
}

// ============================================================================
// USERS & ROLE MANAGEMENT
// ============================================================================

export async function fetchAllUsersForAdmin(admin: AppUser): Promise<AppUser[]> {
  if (shouldUseFirestore(admin.authMode) && auth.currentUser) {
    const path = 'users';
    try {
      const snap = await getDocs(query(collection(db, path), limit(150)));
      return snap.docs
        .map((d) => hydrateUserDoc(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
  return getUsersStore();
}

export function upsertLocalUser(user: AppUser): AppUser[] {
  const current = getUsersStore();
  const exists = current.some(
    (u) => u.userId === user.userId || u.email.toLowerCase() === user.email.toLowerCase()
  );
  const next = exists
    ? current.map((u) =>
        u.userId === user.userId || u.email.toLowerCase() === user.email.toLowerCase()
          ? { ...u, ...user, updatedAt: new Date().toISOString() }
          : u
      )
    : [user, ...current];
  writeJSON(KEYS.users, next);
  return next;
}

export async function updateUserRoleAndAssignments(
  userId: string,
  role: UserRole,
  assignedFacilityIds?: string[]
): Promise<AppUser[]> {
  if (isFirebaseConfigured() && auth.currentUser) {
    const path = `users/${userId}`;
    try {
      const patch: Record<string, unknown> = {
        role,
        updatedAt: serverTimestamp(),
      };
      if (role === 'staff') {
        patch.assignedFacilityIds = (assignedFacilityIds || []).slice(0, 30);
      } else {
        patch.assignedFacilityIds = deleteField();
      }
      await updateDoc(doc(db, 'users', userId), patch);
      const snap = await getDocs(query(collection(db, 'users'), limit(150)));
      return snap.docs
        .map((d) => hydrateUserDoc(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const now = new Date().toISOString();
  const next = getUsersStore().map((u) =>
    u.userId === userId
      ? {
          ...u,
          role,
          assignedFacilityIds: role === 'staff' ? assignedFacilityIds || [] : undefined,
          updatedAt: now,
        }
      : u
  );
  writeJSON(KEYS.users, next);
  return next;
}

export async function createStaffAccount(input: {
  fullName: string;
  email: string;
  phone: string;
  assignedFacilityIds: string[];
}): Promise<AppUser[]> {
  const now = new Date().toISOString();
  const staffId = `staff-${Date.now().toString(36)}`;

  if (isFirebaseConfigured() && auth.currentUser) {
    const path = `users/${staffId}`;
    try {
      await setDoc(doc(db, 'users', staffId), {
        userId: staffId,
        fullName: clampStr(input.fullName, 120),
        email: clampStr(input.email.toLowerCase(), 200),
        phone: clampStr(input.phone, 40),
        role: 'staff',
        assignedFacilityIds: (input.assignedFacilityIds || []).slice(0, 30),
        isDemoData: false,
        authMode: 'firebase',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const snap = await getDocs(query(collection(db, 'users'), limit(150)));
      return snap.docs
        .map((d) => hydrateUserDoc(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const newUser: AppUser = {
    userId: staffId,
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    role: 'staff',
    assignedFacilityIds: input.assignedFacilityIds,
    isDemoData: true,
    authMode: 'demo',
    createdAt: now,
    updatedAt: now,
  };
  return upsertLocalUser(newUser);
}

// ============================================================================
// EXPENSES (ADMIN-ONLY)
// ============================================================================

export async function fetchExpenses(user: AppUser): Promise<ExpenseRecord[]> {
  if (shouldUseFirestore(user.authMode) && auth.currentUser) {
    const path = 'expenses';
    try {
      const snap = await getDocs(query(collection(db, path), limit(200)));
      return snap.docs
        .map((d) => hydrateExpenseDoc(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
  return getExpensesStore();
}

export async function saveExpense(
  input: Omit<ExpenseRecord, 'expenseId' | 'createdAt'>
): Promise<ExpenseRecord[]> {
  const expenseId = `EXP-${Date.now().toString(36).toUpperCase().slice(-6)}`;

  if (isFirebaseConfigured() && auth.currentUser) {
    const path = `expenses/${expenseId}`;
    try {
      await setDoc(doc(db, 'expenses', expenseId), {
        expenseId,
        category: input.category,
        description: clampStr(input.description, 500),
        amountINR: Math.max(0, Math.min(10000000, Number(input.amountINR) || 0)),
        expenseDate: input.expenseDate,
        facilityId: clampStr(input.facilityId || 'general', 128),
        facilityName: clampStr(input.facilityName || 'General Complex', 160),
        isDemoData: false,
        createdBy: clampStr(input.createdBy || 'Admin', 120),
        createdAt: serverTimestamp(),
      });
      const snap = await getDocs(query(collection(db, 'expenses'), limit(200)));
      return snap.docs
        .map((d) => hydrateExpenseDoc(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate));
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const record: ExpenseRecord = {
    ...input,
    expenseId,
    createdAt: new Date().toISOString(),
  };
  const next = [record, ...getExpensesStore()];
  writeJSON(KEYS.expenses, next);
  return next;
}

export async function deleteExpense(expenseId: string): Promise<ExpenseRecord[]> {
  if (isFirebaseConfigured() && auth.currentUser) {
    const path = `expenses/${expenseId}`;
    try {
      await deleteDoc(doc(db, 'expenses', expenseId));
      const snap = await getDocs(query(collection(db, 'expenses'), limit(200)));
      return snap.docs
        .map((d) => hydrateExpenseDoc(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  const next = getExpensesStore().filter((e) => e.expenseId !== expenseId);
  writeJSON(KEYS.expenses, next);
  return next;
}

// ============================================================================
// MAINTENANCE REPORTS
// ============================================================================

export async function fetchMaintenanceReports(user: AppUser): Promise<MaintenanceReport[]> {
  if (shouldUseFirestore(user.authMode) && auth.currentUser) {
    const path = 'maintenanceReports';
    try {
      const snap = await getDocs(query(collection(db, path), limit(200)));
      return snap.docs
        .map((d) => hydrateMaintenanceDoc(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
  return getMaintenanceStore();
}

export async function saveMaintenanceReport(
  input: Omit<MaintenanceReport, 'reportId' | 'createdAt' | 'updatedAt'>
): Promise<MaintenanceReport[]> {
  const reportId = `MNT-${Date.now().toString(36).toUpperCase().slice(-6)}`;

  if (isFirebaseConfigured() && auth.currentUser) {
    const path = `maintenanceReports/${reportId}`;
    try {
      await setDoc(doc(db, 'maintenanceReports', reportId), {
        reportId,
        facilityId: clampStr(input.facilityId, 128),
        facilityName: clampStr(input.facilityName, 160),
        title: clampStr(input.title, 180),
        description: clampStr(input.description || '', 1000),
        severity: input.severity,
        status: input.status,
        reportedByUserId: auth.currentUser.uid,
        reportedByName: clampStr(input.reportedByName || 'Staff', 120),
        isDemoData: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const snap = await getDocs(query(collection(db, 'maintenanceReports'), limit(200)));
      return snap.docs
        .map((d) => hydrateMaintenanceDoc(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const now = new Date().toISOString();
  const report: MaintenanceReport = {
    ...input,
    reportId,
    createdAt: now,
    updatedAt: now,
  };
  const next = [report, ...getMaintenanceStore()];
  writeJSON(KEYS.maintenance, next);
  return next;
}

export async function updateMaintenanceStatus(
  reportId: string,
  status: MaintenanceStatus
): Promise<MaintenanceReport[]> {
  if (isFirebaseConfigured() && auth.currentUser) {
    const path = `maintenanceReports/${reportId}`;
    try {
      await updateDoc(doc(db, 'maintenanceReports', reportId), {
        status,
        updatedAt: serverTimestamp(),
      });
      const snap = await getDocs(query(collection(db, 'maintenanceReports'), limit(200)));
      return snap.docs
        .map((d) => hydrateMaintenanceDoc(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const now = new Date().toISOString();
  const next = getMaintenanceStore().map((r) =>
    r.reportId === reportId ? { ...r, status, updatedAt: now } : r
  );
  writeJSON(KEYS.maintenance, next);
  return next;
}

// ============================================================================
// NOTIFICATIONS & CONTACT INQUIRIES
// ============================================================================

export async function fetchNotificationsForUser(user: AppUser): Promise<AppNotification[]> {
  if (shouldUseFirestore(user.authMode) && auth.currentUser) {
    const path = 'notifications';
    try {
      const q = query(
        collection(db, path),
        where('userId', '==', auth.currentUser.uid),
        limit(50)
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            notificationId: String(data.notificationId || d.id),
            userId: String(data.userId || ''),
            title: String(data.title || ''),
            message: String(data.message || ''),
            type: (data.type || 'system') as AppNotification['type'],
            bookingId: typeof data.bookingId === 'string' ? data.bookingId : undefined,
            read: Boolean(data.read),
            createdAt: toISOStringSafe(data.createdAt),
            updatedAt: toISOStringSafe(data.updatedAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }
  return [];
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  if (isFirebaseConfigured() && auth.currentUser) {
    const path = `notifications/${notificationId}`;
    try {
      await updateDoc(doc(db, 'notifications', notificationId), {
        read: true,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function submitContactInquiry(
  input: Omit<ContactInquiry, 'messageId' | 'createdAt'>
): Promise<ContactInquiry> {
  const messageId = `INQ-${Date.now().toString(36).toUpperCase()}`;
  const now = new Date().toISOString();

  if (isFirebaseConfigured()) {
    const path = `contactInquiries/${messageId}`;
    try {
      await setDoc(doc(db, 'contactInquiries', messageId), {
        messageId,
        name: clampStr(input.name, 120),
        email: clampStr(input.email, 200),
        subject: clampStr(input.subject, 200),
        message: clampStr(input.message, 2000),
        createdAt: serverTimestamp(),
      });
      return { ...input, messageId, createdAt: now };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const inquiry: ContactInquiry = {
    ...input,
    messageId,
    createdAt: now,
  };
  const list = readJSON<ContactInquiry[]>(KEYS.inquiries, () => []);
  writeJSON(KEYS.inquiries, [inquiry, ...list]);
  return inquiry;
}

// ============================================================================
// FINANCIAL AGGREGATION
// ============================================================================

export interface FinancialSummary {
  totalBookings: number;
  confirmedBookings: number;
  pendingBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  collectedRevenueINR: number;
  pendingPaymentsINR: number;
  refundedINR: number;
  recordedExpensesINR: number;
  estimatedProfitINR: number;
  mostBookedFacilityName: string;
  mostBookedFacilityCount: number;
}

export function computeFinancialSummary(
  bookings: Booking[],
  expenses: ExpenseRecord[]
): FinancialSummary {
  let confirmedBookings = 0;
  let pendingBookings = 0;
  let completedBookings = 0;
  let cancelledBookings = 0;
  let collectedRevenueINR = 0;
  let pendingPaymentsINR = 0;
  let refundedINR = 0;

  const facilityCounts: Record<string, { name: string; count: number }> = {};

  for (const b of bookings) {
    if (b.bookingStatus === 'confirmed') confirmedBookings++;
    else if (b.bookingStatus === 'pending') pendingBookings++;
    else if (b.bookingStatus === 'completed') completedBookings++;
    else if (b.bookingStatus === 'cancelled') cancelledBookings++;

    if (b.bookingStatus !== 'cancelled') {
      if (b.paymentStatus === 'paid_demo') collectedRevenueINR += b.totalAmountINR;
      else if (b.paymentStatus === 'pending_venue') pendingPaymentsINR += b.totalAmountINR;

      if (!facilityCounts[b.facilityId]) {
        facilityCounts[b.facilityId] = { name: b.facilityName, count: 0 };
      }
      facilityCounts[b.facilityId].count += 1;
    } else if (b.paymentStatus === 'refunded_demo') {
      refundedINR += b.totalAmountINR;
    }
  }

  const recordedExpensesINR = expenses.reduce((sum, e) => sum + e.amountINR, 0);
  const estimatedProfitINR = collectedRevenueINR - recordedExpensesINR;

  let mostBookedFacilityName = 'No active bookings yet';
  let mostBookedFacilityCount = 0;
  for (const item of Object.values(facilityCounts)) {
    if (item.count > mostBookedFacilityCount) {
      mostBookedFacilityCount = item.count;
      mostBookedFacilityName = item.name;
    }
  }

  return {
    totalBookings: bookings.length,
    confirmedBookings,
    pendingBookings,
    completedBookings,
    cancelledBookings,
    collectedRevenueINR,
    pendingPaymentsINR,
    refundedINR,
    recordedExpensesINR,
    estimatedProfitINR,
    mostBookedFacilityName,
    mostBookedFacilityCount,
  };
}
