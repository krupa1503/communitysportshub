export type UserRole = 'user' | 'staff' | 'admin';

export type LanguageCode = 'en' | 'kn' | 'hi';

export type SportCategory =
  | 'Cricket'
  | 'Football'
  | 'Badminton'
  | 'Basketball'
  | 'Volleyball'
  | 'Tennis'
  | 'Hockey'
  | 'Swimming'
  | 'Table Tennis'
  | 'Kabaddi'
  | 'Kho-Kho'
  | 'Athletics'
  | 'Squash'
  | 'Gym & Fitness'
  | 'Baseball'
  | 'Rugby'
  | 'Handball'
  | 'Skating';

export type FacilityCategoryTag =
  | 'Outdoor Sports'
  | 'Indoor Sports'
  | 'Water Sports'
  | 'Fitness'
  | 'Team Sports'
  | 'Individual Sports';

export type CurrencyCode = 'INR' | 'USD' | 'EUR';

export type AvailabilityStatus = 'available' | 'maintenance' | 'unavailable';

export type PaymentMethod = 'demo_upi' | 'demo_card' | 'pay_at_venue';

export type PaymentStatus =
  | 'paid_demo'
  | 'pending_venue'
  | 'failed_demo'
  | 'refunded_demo';

export type BookingStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled';

export type CheckInStatus = 'not_checked_in' | 'checked_in' | 'checked_out';

export type ExpenseCategory =
  | 'Maintenance'
  | 'Electricity & Floodlights'
  | 'Turf & Surface Care'
  | 'Equipment'
  | 'Staff & Security'
  | 'Cleaning & Utilities'
  | 'Other';

export type MaintenanceSeverity = 'low' | 'medium' | 'high';
export type MaintenanceStatus = 'open' | 'in_progress' | 'resolved';

export interface AppUser {
  userId: string;
  fullName: string;
  email: string;
  photoURL?: string;
  phone: string;
  role: UserRole;
  assignedFacilityIds?: string[];
  isDemoData: boolean;
  authMode?: 'firebase' | 'demo';
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  paymentId: string;
  bookingId: string;
  userId: string;
  facilityId: string;
  facilityName: string;
  amountINR: number;
  displayCurrency: CurrencyCode;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  type: 'booking_confirmed' | 'booking_cancelled' | 'payment_update' | 'check_in' | 'system';
  bookingId?: string;
  read: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Facility {
  facilityId: string;
  name: string;
  sportCategory: SportCategory;
  description: string;
  shortDescription: string;
  location: string;
  address: string;
  imageUrls: string[];
  amenities: string[];
  rules: string[];
  pricePerHourINR: number;
  openingTime: string; // "HH:00"
  closingTime: string; // "HH:00"
  availabilityStatus: AvailabilityStatus;
  surfaceType: string;
  capacity: string;
  categoryTags?: FacilityCategoryTag[];
  isDemoData: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SlotLock {
  slotKey: string;
  facilityId: string;
  bookingDate: string; // YYYY-MM-DD
  hour: number; // 0..23
  bookingId: string;
  userId: string;
  status: 'active' | 'released';
  createdAt: string;
}

export interface Booking {
  bookingId: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  notes: string;
  facilityId: string;
  facilityName: string;
  facilityImage: string;
  sportCategory: SportCategory;
  bookingDate: string; // YYYY-MM-DD
  startTime: string; // "HH:00"
  endTime: string; // "HH:00"
  duration: number;
  hourlyPriceINR: number;
  serviceFeeINR: number;
  totalAmountINR: number;
  displayCurrency: CurrencyCode;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  bookingStatus: BookingStatus;
  checkInStatus?: CheckInStatus;
  checkedInAt?: string;
  checkedOutAt?: string;
  isDemoData: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BookingVerification {
  bookingId: string;
  facilityId: string;
  facilityName: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  duration: number;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  checkInStatus?: CheckInStatus;
}

export interface ExpenseRecord {
  expenseId: string;
  category: ExpenseCategory;
  description: string;
  amountINR: number;
  expenseDate: string; // YYYY-MM-DD
  facilityId: string; // facilityId or 'general'
  facilityName: string;
  isDemoData: boolean;
  createdBy: string;
  createdAt: string;
}

export interface MaintenanceReport {
  reportId: string;
  facilityId: string;
  facilityName: string;
  title: string;
  description: string;
  severity: MaintenanceSeverity;
  status: MaintenanceStatus;
  reportedByUserId: string;
  reportedByName: string;
  isDemoData: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ContactInquiry {
  messageId: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface BookingDraft {
  facilityId: string;
  bookingDate: string;
  startTime: string;
  duration: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  notes: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
