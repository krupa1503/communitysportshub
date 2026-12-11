import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as fbSignOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { AppUser, UserRole } from '../types';
import { DEMO_LOGIN_ACCOUNTS } from '../data/seedData';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { upsertLocalUser } from '../services/dataService';

const SESSION_STORAGE_KEY = 'csh_active_session_v2';
const REGISTERED_ACCOUNTS_KEY = 'csh_local_accounts_v2';
const LOGOUT_FLAG_KEY = 'csh_just_logged_out_v2';

interface StoredLocalAccount {
  user: AppUser;
  password: string;
}

interface AuthContextValue {
  user: AppUser | null;
  authReady: boolean;
  authLoading: boolean;
  justLoggedOut: boolean;
  clearJustLoggedOut: () => void;
  loginWithGoogle: () => Promise<AppUser>;
  loginWithEmail: (email: string, password: string) => Promise<AppUser>;
  registerWithEmail: (input: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<AppUser>;
  loginAsDemoUser: () => AppUser;
  loginAsDemoStaff: () => AppUser;
  loginAsDemoAdmin: () => AppUser;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadStoredAccounts(): StoredLocalAccount[] {
  try {
    const raw = localStorage.getItem(REGISTERED_ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as StoredLocalAccount[]) : [];
  } catch {
    return [];
  }
}

function saveStoredAccounts(list: StoredLocalAccount[]) {
  try {
    localStorage.setItem(REGISTERED_ACCOUNTS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

function buildDemoUser(role: 'admin' | 'staff' | 'user'): AppUser {
  const now = new Date().toISOString();
  const src = DEMO_LOGIN_ACCOUNTS[role];
  return {
    userId: src.userId,
    fullName: src.fullName,
    email: src.email,
    phone: src.phone,
    role: src.role,
    assignedFacilityIds: role === 'staff' ? DEMO_LOGIN_ACCOUNTS.staff.assignedFacilityIds : undefined,
    isDemoData: true,
    authMode: 'demo',
    createdAt: now,
    updatedAt: now,
  };
}

function toISO(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val) return val;
  return new Date().toISOString();
}

function mapFirebaseAuthError(err: unknown): Error {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return new Error('Google Sign-In window was closed before completing authentication.');
  }
  if (code === 'auth/popup-blocked') {
    return new Error(
      'Your browser blocked the Google Sign-In popup. Please allow popups for this site and try again.'
    );
  }
  if (code === 'auth/unauthorized-domain') {
    return new Error(
      'This domain is not authorized for Google Sign-In in Firebase Console (Authentication > Settings > Authorized domains).'
    );
  }
  if (code === 'auth/operation-not-allowed') {
    return new Error(
      'Google Sign-In is not enabled in Firebase Console (Authentication > Sign-in method > Google).'
    );
  }
  if (code === 'auth/network-request-failed') {
    return new Error('Network error while connecting to Firebase. Please check your internet connection.');
  }
  return err instanceof Error
    ? err
    : new Error('Unable to complete Google Sign-In right now. Please try again.');
}

/**
 * Retrieves an existing Firestore user profile at /users/{uid} or creates a new one on first Google Sign-In.
 * - New Google accounts automatically receive role: 'user' (enforced by Firestore security rules).
 * - Only the verified bootstrap project owner email can initialize as 'admin'.
 * - Existing profiles are retrieved without overwriting their assigned role or creating duplicates.
 */
async function ensureFirestoreUserProfile(fbUser: FirebaseUser): Promise<AppUser> {
  const uid = fbUser.uid;
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const displayName = (fbUser.displayName || 'Community Player').trim().slice(0, 120);
  const email = (fbUser.email || '').trim().toLowerCase().slice(0, 200);
  const photoURL = (fbUser.photoURL || '').trim().slice(0, 500);
  const phone = (fbUser.phoneNumber || '').trim().slice(0, 40);
  const nowISO = new Date().toISOString();

  if (snap.exists()) {
    const data = snap.data() as Record<string, unknown>;
    const existingName = String(data.fullName || displayName);
    const existingPhoto = typeof data.photoURL === 'string' ? data.photoURL : '';

    // Refresh name or profile photo only if changed in Google account (keeps role & createdAt untouched)
    const updatePatch: Record<string, unknown> = {};
    if (displayName && displayName !== existingName) {
      updatePatch.fullName = displayName;
    }
    if (photoURL && photoURL !== existingPhoto) {
      updatePatch.photoURL = photoURL;
    }
    if (Object.keys(updatePatch).length > 0) {
      updatePatch.updatedAt = serverTimestamp();
      try {
        await updateDoc(ref, updatePatch);
      } catch {
        // Non-fatal profile cosmetic sync failure; keep existing profile intact
      }
    }

    const existingRole: UserRole =
      data.role === 'admin' || data.role === 'staff' ? data.role : 'user';

    const hydrated: AppUser = {
      userId: uid,
      fullName: (updatePatch.fullName as string | undefined) || existingName,
      email: String(data.email || email),
      phone: String(data.phone || phone),
      role: existingRole,
      isDemoData: Boolean(data.isDemoData),
      authMode: 'firebase',
      createdAt: toISO(data.createdAt),
      updatedAt: Object.keys(updatePatch).length > 0 ? nowISO : toISO(data.updatedAt),
    };
    const resolvedPhoto = (updatePatch.photoURL as string | undefined) || existingPhoto;
    if (resolvedPhoto) {
      hydrated.photoURL = resolvedPhoto;
    }
    if (Array.isArray(data.assignedFacilityIds)) {
      hydrated.assignedFacilityIds = data.assignedFacilityIds.map(String);
    }
    return hydrated;
  }

  // First-time Google Sign-In: create Firestore profile
  const isOwnerAdmin =
    Boolean(fbUser.emailVerified) && email === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
  const assignedRole: UserRole = isOwnerAdmin ? 'admin' : 'user';

  const newDocPayload: Record<string, unknown> = {
    userId: uid,
    fullName: displayName,
    email,
    phone,
    role: assignedRole,
    isDemoData: false,
    authMode: 'firebase',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (photoURL) {
    newDocPayload.photoURL = photoURL;
  }

  try {
    await setDoc(ref, newDocPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    userId: uid,
    fullName: displayName,
    email,
    ...(photoURL ? { photoURL } : {}),
    phone,
    role: assignedRole,
    isDemoData: false,
    authMode: 'firebase',
    createdAt: nowISO,
    updatedAt: nowISO,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [justLoggedOut, setJustLoggedOut] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(LOGOUT_FLAG_KEY) === '1';
    } catch {
      return false;
    }
  });

  // Auth Readiness Gate: restore real Firebase session first, or demo session if no Firebase user is active
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;

      if (fbUser) {
        try {
          const profile = await ensureFirestoreUserProfile(fbUser);
          if (!active) return;
          setUser(profile);
          try {
            localStorage.removeItem(SESSION_STORAGE_KEY);
            sessionStorage.removeItem(LOGOUT_FLAG_KEY);
          } catch {
            // ignore
          }
          setJustLoggedOut(false);
        } catch (err) {
          console.error('Failed to restore Firestore user profile:', err);
          if (active) setUser(null);
        } finally {
          if (active) setAuthReady(true);
        }
        return;
      }

      // No Firebase user signed in — restore ONLY an active demo session (never stale firebase cache)
      try {
        const raw = localStorage.getItem(SESSION_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as AppUser;
          if (parsed && parsed.authMode === 'demo') {
            setUser(parsed);
            setAuthReady(true);
            return;
          }
          localStorage.removeItem(SESSION_STORAGE_KEY);
        }
      } catch {
        // ignore
      }

      if (active) {
        setUser(null);
        setAuthReady(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const persistDemoSession = useCallback((nextUser: AppUser | null) => {
    setUser(nextUser);
    try {
      if (nextUser) {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextUser));
        sessionStorage.removeItem(LOGOUT_FLAG_KEY);
        setJustLoggedOut(false);
        upsertLocalUser(nextUser);
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, []);

  const clearJustLoggedOut = useCallback(() => {
    setJustLoggedOut(false);
    try {
      sessionStorage.removeItem(LOGOUT_FLAG_KEY);
    } catch {
      // ignore
    }
  }, []);

  const loginAsDemoAdmin = useCallback(() => {
    const u = buildDemoUser('admin');
    persistDemoSession(u);
    return u;
  }, [persistDemoSession]);

  const loginAsDemoStaff = useCallback(() => {
    const u = buildDemoUser('staff');
    persistDemoSession(u);
    return u;
  }, [persistDemoSession]);

  const loginAsDemoUser = useCallback(() => {
    const u = buildDemoUser('user');
    persistDemoSession(u);
    return u;
  }, [persistDemoSession]);

  const loginWithGoogle = useCallback(async (): Promise<AppUser> => {
    setAuthLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const profile = await ensureFirestoreUserProfile(result.user);
      setUser(profile);
      try {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        sessionStorage.removeItem(LOGOUT_FLAG_KEY);
      } catch {
        // ignore
      }
      setJustLoggedOut(false);
      return profile;
    } catch (err) {
      throw mapFirebaseAuthError(err);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<AppUser> => {
      setAuthLoading(true);
      try {
        const cleanEmail = email.trim().toLowerCase();

        // Check built-in 3 demo role accounts
        for (const roleKey of ['admin', 'staff', 'user'] as const) {
          const acc = DEMO_LOGIN_ACCOUNTS[roleKey];
          if (cleanEmail === acc.email.toLowerCase()) {
            if (password !== acc.demoPassword) {
              throw new Error(`Incorrect password. Demo password is "${acc.demoPassword}".`);
            }
            const demoUser = buildDemoUser(roleKey);
            persistDemoSession(demoUser);
            return demoUser;
          }
        }

        // Check locally registered accounts (preserved for offline demo compatibility)
        const accounts = loadStoredAccounts();
        const match = accounts.find((a) => a.user.email.toLowerCase() === cleanEmail);
        if (!match) {
          throw new Error(
            'No account found with that email. Use Sign in with Google for Firebase Cloud sync or a demo role button below.'
          );
        }
        if (match.password !== password) {
          throw new Error('Incorrect password. Please try again.');
        }

        persistDemoSession(match.user);
        return match.user;
      } finally {
        setAuthLoading(false);
      }
    },
    [persistDemoSession]
  );

  const registerWithEmail = useCallback(
    async (input: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
    }): Promise<AppUser> => {
      setAuthLoading(true);
      try {
        const cleanEmail = input.email.trim().toLowerCase();
        const accounts = loadStoredAccounts();
        if (accounts.some((a) => a.user.email.toLowerCase() === cleanEmail)) {
          throw new Error('An account with this email already exists. Please sign in instead.');
        }
        const now = new Date().toISOString();
        const newUser: AppUser = {
          userId: `usr-${Date.now().toString(36)}`,
          fullName: input.fullName.trim(),
          email: cleanEmail,
          phone: input.phone.trim(),
          role: 'user',
          isDemoData: false,
          authMode: 'demo',
          createdAt: now,
          updatedAt: now,
        };
        saveStoredAccounts([{ user: newUser, password: input.password }, ...accounts]);
        persistDemoSession(newUser);
        return newUser;
      } finally {
        setAuthLoading(false);
      }
    },
    [persistDemoSession]
  );

  const logout = useCallback(async () => {
    try {
      await fbSignOut(auth);
    } catch {
      // ignore if not signed in to Firebase
    }
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      sessionStorage.setItem(LOGOUT_FLAG_KEY, '1');
    } catch {
      // ignore
    }
    setUser(null);
    setJustLoggedOut(true);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        authLoading,
        justLoggedOut,
        clearJustLoggedOut,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        loginAsDemoUser,
        loginAsDemoStaff,
        loginAsDemoAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
