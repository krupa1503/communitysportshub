# Community Sports Hub — Firestore Security Specification

## 1. Data Invariants
1. **User Role Immutability & Self-Registration Lock**: A new Google Sign-In user creating `/users/{uid}` MUST have `userId == request.auth.uid`, `role == 'user'`, `createdAt == request.time`, and `updatedAt == request.time`. Users can NEVER set or elevate `role` to `'admin'` or `'staff'` or modify `assignedFacilityIds`.
2. **PII Isolation**: User profiles (`/users/{uid}`), bookings (`/bookings/{bookingId}`), payments (`/payments/{paymentId}`), and notifications (`/notifications/{notificationId}`) contain PII and MUST NEVER be readable by unrelated authenticated users.
3. **Facility Referential Integrity**: Bookings (`/bookings/{bookingId}`) cannot be created for a non-existent facility when referencing `/facilities/{facilityId}` (except when verified via `exists()`), and `userId` MUST equal `request.auth.uid`.
4. **Atomic Slot Locking & Payment Sync**: Every `/slotLocks/{slotKey}` and `/payments/{paymentId}` creation MUST atomically coexist with its `/bookings/{bookingId}` document (`existsAfter()`).
5. **Terminal State Locking**: Once a booking reaches `'cancelled'` or `'completed'`, non-admin users CANNOT mutate it.
6. **Admin Financial Isolation**: `/expenses/{expenseId}` and `/contactInquiries/{messageId}` reads/writes are strictly restricted to verified Admins.
7. **Temporal & Schema Integrity**: Every create validates `createdAt == request.time`; every update validates `createdAt == existing().createdAt` and `updatedAt == request.time`; every write validates strict key allowlists (`hasAll`/`hasOnly` or `affectedKeys().hasOnly()`) and string/array size limits.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)

1. **Role Self-Escalation on Create**: Regular user creates `/users/{uid}` with `{ role: "admin" }`.
2. **Role Self-Escalation on Update**: Regular user updates `/users/{uid}` changing `role` from `"user"` to `"staff"`.
3. **Ghost / Shadow Field Injection**: Regular user updates `/users/{uid}` with `{ fullName: "Bob", isVerified: true }`.
4. **Cross-User PII Read**: User A attempts `get` on `/users/{userB}`.
5. **Cross-User Booking Scraping (Unscoped List)**: User A attempts unscoped `list` on `/bookings`.
6. **Identity Spoofing on Booking Create**: User A attempts to create `/bookings/CSH-9999` with `userId: "userB"`.
7. **Email Spoofing Attack**: Unverified user with `email: "sathishbabud30@gmail.com"` and `email_verified: false` attempts Admin expense read.
8. **Admin Financial Leak to Regular User**: Regular user attempts `get` or `list` on `/expenses`.
9. **Terminal Booking Tampering**: User A attempts to change a `'cancelled'` booking back to `'confirmed'`.
10. **Value Poisoning on Booking Update**: User A attempts to cancel booking while setting `totalAmountINR: 0` or a 10KB string.
11. **Path Variable Poisoning (ID Injection)**: Attacker writes `/bookings/invalid id with spaces and $pecial chars`.
12. **Client Timestamp Spoofing**: User A creates a booking with a backdated client timestamp instead of `request.time`.
