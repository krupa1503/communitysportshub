import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  Shield,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { DEMO_LOGIN_ACCOUNTS, HERO_STADIUM_IMAGE } from '../data/seedData';
import { FacilityImage } from '../components/FacilityImage';
import { UserRole } from '../types';

export function AuthPage({ defaultMode = 'login' }: { defaultMode?: 'login' | 'register' }) {
  const {
    user,
    authReady,
    clearJustLoggedOut,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    loginAsDemoUser,
    loginAsDemoStaff,
    loginAsDemoAdmin,
    authLoading,
  } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = (location.state as { from?: string } | null)?.from || '';

  useEffect(() => {
    clearJustLoggedOut();
  }, [clearJustLoggedOut]);

  const [mode, setMode] = useState<'login' | 'register'>(defaultMode);

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const getRoleDestination = (role: UserRole): string => {
    if (redirectTarget.startsWith('/booking/checkout')) return redirectTarget;
    if (role === 'admin') return '/admin';
    if (role === 'staff') return '/staff';
    return '/dashboard';
  };

  if (authReady && user) {
    return <Navigate to={getRoleDestination(user.role)} replace />;
  }

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const signedIn = await loginWithGoogle();
      showToast(`Welcome back, ${signedIn.fullName}.`, 'success');
      navigate(getRoleDestination(signedIn.role), { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.';
      setErrorMsg(msg);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (mode === 'login') {
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters.');
        return;
      }
      try {
        const loggedUser = await loginWithEmail(cleanEmail, password);
        setSuccessMsg('Signed in successfully. Redirecting...');
        showToast(`Signed in as ${loggedUser.fullName}.`, 'success');
        navigate(getRoleDestination(loggedUser.role), { replace: true });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in.');
      }
    } else {
      if (fullName.trim().length < 2) {
        setErrorMsg('Full name must be at least 2 characters.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
      try {
        const created = await registerWithEmail({
          fullName,
          email: cleanEmail,
          phone,
          password,
        });
        setSuccessMsg('Account created successfully. Redirecting...');
        showToast(`Account created for ${created.fullName}.`, 'success');
        navigate(getRoleDestination(created.role), { replace: true });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to create account.');
      }
    }
  };

  const handleDemoUser = () => {
    const demoUser = loginAsDemoUser();
    showToast(`Signed in as ${demoUser.fullName} (Demo User).`, 'success');
    navigate(getRoleDestination('user'), { replace: true });
  };

  const handleDemoStaff = () => {
    const demoStaff = loginAsDemoStaff();
    showToast(`Signed in as ${demoStaff.fullName} (Demo Staff).`, 'success');
    navigate(getRoleDestination('staff'), { replace: true });
  };

  const handleDemoAdmin = () => {
    const demoAdmin = loginAsDemoAdmin();
    showToast(`Signed in as ${demoAdmin.fullName} (Demo Admin).`, 'success');
    navigate(getRoleDestination('admin'), { replace: true });
  };

  const fillDemoCredentials = (demoEmail: string, demoPass: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrorMsg('');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-neutral-50 grid grid-cols-1 lg:grid-cols-12">
      {/* Left Stadium Editorial Panel */}
      <div className="hidden lg:flex lg:col-span-5 relative bg-charcoal-950 text-white flex-col justify-between p-12 overflow-hidden">
        <div className="absolute inset-0">
          <FacilityImage
            src={HERO_STADIUM_IMAGE}
            alt="Community stadium pitch at night"
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950 via-charcoal-950/65 to-charcoal-950/40" />
        </div>

        <div className="relative">
          <p className="font-display text-2xl font-extrabold tracking-tight text-lime-accent">
            COMMUNITY SPORTS HUB
          </p>
        </div>

        <div className="relative space-y-4">
          <h1 className="font-display text-5xl font-extrabold leading-none tracking-tight text-balance">
            {t('tagline')}
          </h1>
          <p className="text-sm text-neutral-300 leading-relaxed max-w-md">
            Role-based sports facility management for Players, Ground Managers (Staff), and
            Administrators — with real-time slot locking, QR check-in, and SportHub AI.
          </p>
        </div>
      </div>

      {/* Right Auth Form Column */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="max-w-lg w-full bg-white border border-neutral-200 rounded-xl p-6 sm:p-8 shadow-xs">
          <div className="mb-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-forest-900 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Welcome Page</span>
            </Link>
          </div>
          {/* Segmented Mode Toggle */}
          <div className="grid grid-cols-2 p-1 bg-neutral-100 rounded-lg mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              {t('authSignInTab')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              {t('authRegisterTab')}
            </button>
          </div>

          <h2 className="font-display text-3xl font-bold text-neutral-900 mb-1">
            {mode === 'login' ? t('authSignInTitle') : t('authRegisterTitle')}
          </h2>
          <p className="text-xs text-neutral-500 mb-5">
            {mode === 'login'
              ? 'Sign in with Google for Firebase Cloud sync or use the demonstration roles below.'
              : 'Create a player account to reserve facilities and manage your schedule.'}
          </p>

          {/* Firebase Google Sign-In */}
          <button
            type="button"
            disabled={authLoading}
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 bg-white border border-neutral-300 rounded-lg text-sm font-semibold text-neutral-800 hover:bg-neutral-50 transition-colors disabled:opacity-60 cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
            <span>{t('authGoogleBtn')}</span>
          </button>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-neutral-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-neutral-400">or with email &amp; password</span>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="block text-xs font-semibold text-neutral-700 mb-1"
                  >
                    {t('authFullNameLabel')}
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Karthik Rao"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="auth-phone"
                    className="block text-xs font-semibold text-neutral-700 mb-1"
                  >
                    {t('authPhoneLabel')}
                  </label>
                  <input
                    id="auth-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98450 00000"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-900"
                  />
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-neutral-700 mb-1"
              >
                {t('authEmailLabel')}
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@sportshub.demo"
                className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-900"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-neutral-700 mb-1"
              >
                {t('authPasswordLabel')}
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-xs font-semibold text-neutral-700 mb-1"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="auth-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((s) => !s)}
                    aria-label={
                      showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 bg-forest-900 text-white text-sm font-semibold rounded-lg hover:bg-forest-800 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {authLoading
                ? 'Please wait...'
                : mode === 'login'
                ? t('authSignInBtn')
                : t('authCreateBtn')}
            </button>
          </form>

          {/* 3 Clearly Labelled Demonstration Role Login Options */}
          <div className="mt-6 pt-5 border-t border-neutral-200 space-y-3">
            <div>
              <p className="text-xs font-bold text-neutral-900">{t('authDemoSectionTitle')}</p>
              <p className="text-[11px] text-neutral-500 mt-0.5 leading-relaxed">
                {t('authDemoSectionDesc')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleDemoAdmin}
                className="flex flex-col items-start p-3 bg-charcoal-900 text-white rounded-xl hover:bg-black transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-lime-accent text-xs font-bold">
                  <Shield className="w-3.5 h-3.5" />
                  <span>{t('loginAsAdmin')}</span>
                </div>
                <span className="text-[10px] font-mono text-neutral-300 mt-1 break-all">
                  {DEMO_LOGIN_ACCOUNTS.admin.email}
                </span>
                <span className="text-[10px] font-mono text-neutral-400">
                  Pass: {DEMO_LOGIN_ACCOUNTS.admin.demoPassword}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDemoStaff}
                className="flex flex-col items-start p-3 bg-forest-900 text-white rounded-xl hover:bg-forest-800 transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-lime-accent text-xs font-bold">
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>{t('loginAsStaff')}</span>
                </div>
                <span className="text-[10px] font-mono text-forest-100 mt-1 break-all">
                  {DEMO_LOGIN_ACCOUNTS.staff.email}
                </span>
                <span className="text-[10px] font-mono text-forest-200">
                  Pass: {DEMO_LOGIN_ACCOUNTS.staff.demoPassword}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDemoUser}
                className="flex flex-col items-start p-3 bg-neutral-50 border border-neutral-300 text-neutral-900 rounded-xl hover:bg-neutral-100 transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-forest-900 text-xs font-bold">
                  <User className="w-3.5 h-3.5" />
                  <span>{t('loginAsUser')}</span>
                </div>
                <span className="text-[10px] font-mono text-neutral-600 mt-1 break-all">
                  {DEMO_LOGIN_ACCOUNTS.user.email}
                </span>
                <span className="text-[10px] font-mono text-neutral-500">
                  Pass: {DEMO_LOGIN_ACCOUNTS.user.demoPassword}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-500 pt-1">
              <span>Auto-fill form:</span>
              {(
                [
                  { label: 'Admin', acc: DEMO_LOGIN_ACCOUNTS.admin },
                  { label: 'Staff', acc: DEMO_LOGIN_ACCOUNTS.staff },
                  { label: 'User', acc: DEMO_LOGIN_ACCOUNTS.user },
                ] as const
              ).map(({ label, acc }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => fillDemoCredentials(acc.email, acc.demoPassword)}
                  className="text-forest-900 font-semibold hover:underline cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
