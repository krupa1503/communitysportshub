/**
 * Phase 0 Security Rules Test Specification (Dirty Dozen Adversarial Suite)
 * Verifies all 12 adversarial payloads against Community Sports Hub Firestore rules.
 * Run with Firebase Emulator Suite (`@firebase/rules-unit-testing`) when an emulator is available.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  actor: {
    uid: string;
    email: string;
    email_verified: boolean;
    role: 'user' | 'staff' | 'admin' | 'unauthenticated';
  };
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Role Self-Escalation on Create',
    actor: { uid: 'player-1', email: 'player1@example.com', email_verified: true, role: 'user' },
    operation: 'create',
    path: '/users/player-1',
    payload: {
      userId: 'player-1',
      fullName: 'Mallory',
      email: 'player1@example.com',
      phone: '+91 99999 00000',
      role: 'admin',
      isDemoData: false,
      authMode: 'firebase',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Role Self-Escalation on Update',
    actor: { uid: 'player-1', email: 'player1@example.com', email_verified: true, role: 'user' },
    operation: 'update',
    path: '/users/player-1',
    payload: { role: 'staff' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow / Ghost Field Injection on Profile Update',
    actor: { uid: 'player-1', email: 'player1@example.com', email_verified: true, role: 'user' },
    operation: 'update',
    path: '/users/player-1',
    payload: { fullName: 'Mallory', isSuperAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-User PII Read',
    actor: { uid: 'player-1', email: 'player1@example.com', email_verified: true, role: 'user' },
    operation: 'get',
    path: '/users/player-2',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Unscoped Booking Collection Scraping',
    actor: { uid: 'player-1', email: 'player1@example.com', email_verified: true, role: 'user' },
    operation: 'list',
    path: '/bookings',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Identity Spoofing on Booking Create',
    actor: { uid: 'player-1', email: 'player1@example.com', email_verified: true, role: 'user' },
    operation: 'create',
    path: '/bookings/CSH-2026-9999',
    payload: { bookingId: 'CSH-2026-9999', userId: 'player-2', facilityId: 'fac-football-turf' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Unverified Admin Email Spoofing Attack',
    actor: { uid: 'spoof-1', email: 'sathishbabud30@gmail.com', email_verified: false, role: 'user' },
    operation: 'list',
    path: '/expenses',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Regular User Reading Admin Expenses',
    actor: { uid: 'player-1', email: 'player1@example.com', email_verified: true, role: 'user' },
    operation: 'get',
    path: '/expenses/EXP-101',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Terminal State Tampering (Re-confirming Cancelled Booking)',
    actor: { uid: 'player-1', email: 'player1@example.com', email_verified: true, role: 'user' },
    operation: 'update',
    path: '/bookings/CSH-2026-1005',
    payload: { bookingStatus: 'confirmed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Value Poisoning on User Booking Cancellation',
    actor: { uid: 'player-1', email: 'player1@example.com', email_verified: true, role: 'user' },
    operation: 'update',
    path: '/bookings/CSH-2026-1003',
    payload: { bookingStatus: 'cancelled', totalAmountINR: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Path Variable Poisoning (Invalid Doc ID)',
    actor: { uid: 'player-1', email: 'player1@example.com', email_verified: true, role: 'user' },
    operation: 'create',
    path: '/bookings/bad id with spaces$!',
    payload: { bookingId: 'bad id with spaces$!' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Client Timestamp Spoofing on Create',
    actor: { uid: 'player-1', email: 'player1@example.com', email_verified: true, role: 'user' },
    operation: 'create',
    path: '/bookings/CSH-2026-8888',
    payload: { bookingId: 'CSH-2026-8888', userId: 'player-1', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
];
