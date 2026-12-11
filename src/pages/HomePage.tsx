import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, CheckCircle2, LogIn, Mail, MapPin, Phone, X } from 'lucide-react';
import { Facility } from '../types';
import { fetchFacilities, submitContactInquiry } from '../services/dataService';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { FacilityCard } from '../components/FacilityCard';
import { SportsLoader } from '../components/SportsLoader';

const HOMEPAGE_STADIUM_BACKGROUND =
  '/assets/aistudio/file_000000001ce48211b4faebaa4b2a649d_a5859367.png';

export function HomePage() {
  const { user, justLoggedOut, clearJustLoggedOut } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const location = useLocation();

  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSignedOutBanner, setShowSignedOutBanner] = useState<boolean>(
    Boolean((location.state as { signedOut?: boolean } | null)?.signedOut || justLoggedOut)
  );

  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submittingContact, setSubmittingContact] = useState(false);
  const [contactSubmitted, setContactSubmitted] = useState(false);

  useEffect(() => {
    const stateSignedOut = Boolean((location.state as { signedOut?: boolean } | null)?.signedOut);
    if (!user && (stateSignedOut || justLoggedOut)) {
      setShowSignedOutBanner(true);
    } else if (user) {
      setShowSignedOutBanner(false);
    }
  }, [location.state, justLoggedOut, user]);

  useEffect(() => {
    if (!user) {
      setFacilities([]);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    fetchFacilities(user.authMode)
      .then((list) => {
        if (active) setFacilities(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const roleDashboardPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'staff' ? '/staff' : '/dashboard';

  const roleDashboardLabel =
    user?.role === 'admin'
      ? 'OPEN ADMIN DASHBOARD'
      : user?.role === 'staff'
        ? 'OPEN STAFF DASHBOARD'
        : 'OPEN MY DASHBOARD';

  const dismissSignedOutBanner = () => {
    setShowSignedOutBanner(false);
    clearJustLoggedOut();
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (contactForm.name.trim().length < 2) {
      showToast('Please enter your full name.', 'error');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactForm.email.trim())) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    if (contactForm.message.trim().length < 10) {
      showToast('Please provide a message of at least 10 characters.', 'error');
      return;
    }

    setSubmittingContact(true);
    try {
      await submitContactInquiry({
        name: contactForm.name,
        email: contactForm.email,
        subject: contactForm.subject || 'General Inquiry',
        message: contactForm.message,
      });
      setContactSubmitted(true);
      setContactForm({ name: '', email: '', subject: '', message: '' });
      showToast('Your message has been sent to our community desk.', 'success');
    } catch {
      showToast('Could not submit inquiry right now. Please try again.', 'error');
    } finally {
      setSubmittingContact(false);
    }
  };

  return (
    <div className="bg-white">
      {/* HERO SECTION — UPLOADED HIGH-RESOLUTION STATIC STADIUM BACKGROUND */}
      <section className="relative bg-charcoal-950 overflow-hidden min-h-[calc(100vh-4rem)] flex flex-col justify-center">
        <div aria-hidden="true" className="absolute inset-0 select-none pointer-events-none">
          <img
            src={HOMEPAGE_STADIUM_BACKGROUND}
            alt="High-resolution night view of a grand illuminated stadium with packed multi-tier stands, floodlights, and a lush green playing field"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[52%_52%] md:object-[center_58%]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-charcoal-950/55 via-charcoal-950/22 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/45 via-transparent to-transparent" />
        </div>

        {/* Sign-out confirmation banner */}
        {showSignedOutBanner && !user && (
          <div className="relative z-20 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
            <div
              role="status"
              className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-forest-900/92 border border-lime-accent/40 text-white backdrop-blur-md shadow-lg"
            >
              <div className="flex items-center gap-2.5 text-sm">
                <CheckCircle2 className="w-4 h-4 text-lime-accent shrink-0" />
                <span className="font-medium">
                  You have successfully signed out. See you again!
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Link
                  to="/login"
                  className="text-xs font-bold text-lime-accent hover:underline whitespace-nowrap"
                >
                  Sign In Again
                </Link>
                <button
                  type="button"
                  onClick={dismissSignedOutBanner}
                  aria-label="Dismiss sign out message"
                  className="p-1 text-neutral-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Fixed Foreground Hero Content */}
        <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="max-w-3xl">
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.2em] text-lime-accent mb-4">
              {t('heroEyebrow')}
            </p>

            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl xl:text-[5.5rem] font-extrabold text-white tracking-tight leading-[0.92] text-balance mb-4">
              COMMUNITY
              <br />
              SPORTS HUB
            </h1>

            <p className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-lime-accent mb-4">
              {t('tagline')}
            </p>

            <p className="text-base sm:text-lg text-neutral-100 leading-relaxed max-w-xl mb-8">
              {t('heroDescription')}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              {user ? (
                <Link
                  to={roleDashboardPath}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-lime-accent text-charcoal-950 text-sm font-extrabold tracking-wide rounded-xl hover:bg-lime-hover transition-colors shadow-lg whitespace-nowrap"
                >
                  <span>{roleDashboardLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-lime-accent text-charcoal-950 text-sm font-extrabold tracking-wide rounded-xl hover:bg-lime-hover transition-colors shadow-lg whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t('loginGetStarted')}</span>
                </Link>
              )}
            </div>
          </div>

          {/* 4-Column Key Stats Strip */}
          <div className="mt-14 pt-8 border-t border-white/15 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            <div>
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                {t('statSportsTitle')}
              </p>
              <p className="text-xs sm:text-sm text-neutral-200 mt-1">{t('statSportsSub')}</p>
            </div>
            <div>
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight tabular-nums">
                {t('statHoursTitle')}
              </p>
              <p className="text-xs sm:text-sm text-neutral-200 mt-1">{t('statHoursSub')}</p>
            </div>
            <div>
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                {t('statLangTitle')}
              </p>
              <p className="text-xs sm:text-sm text-neutral-200 mt-1">{t('statLangSub')}</p>
            </div>
            <div>
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                {t('statQrTitle')}
              </p>
              <p className="text-xs sm:text-sm text-neutral-200 mt-1">{t('statQrSub')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Sports Venues (visible when authenticated) */}
      {user && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-4xl font-extrabold text-neutral-900 tracking-tight">
                Featured Community Venues
              </h2>
              <p className="text-sm text-neutral-600 mt-1">
                Book verified grounds, courts, and arenas with instant QR confirmation.
              </p>
            </div>
            <Link
              to="/facilities"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-900 hover:underline whitespace-nowrap"
            >
              <span>View all 18 facilities</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <SportsLoader label="Loading community grounds..." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {facilities.slice(0, 6).map((facility) => (
                <FacilityCard key={facility.facilityId} facility={facility} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Community Desk & Contact Section */}
      <section className="bg-neutral-50 border-t border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-4xl font-extrabold text-neutral-900 tracking-tight">
              Community Sports Desk
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Need tournament bulk reservations, school coaching slots, or help with facility
              schedules? Reach our local venue team directly.
            </p>
            <div className="space-y-2.5 pt-2 text-sm text-neutral-700">
              <p className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-forest-900 shrink-0" />
                <span>Central Stadium Precinct, Ring Road</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-forest-900 shrink-0" />
                <span className="font-mono">+91 80 4123 9000</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-forest-900 shrink-0" />
                <span>desk@communitysportshub.org</span>
              </p>
            </div>
          </div>

          <form
            onSubmit={handleContactSubmit}
            className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
          >
            {contactSubmitted && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Thank you! Your inquiry has been logged with the community desk.</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={contactForm.name}
                  onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={contactForm.email}
                  onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-900"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">Subject</label>
              <input
                type="text"
                value={contactForm.subject}
                onChange={(e) => setContactForm((f) => ({ ...f, subject: e.target.value }))}
                placeholder="League booking, coaching enquiry, etc."
                className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">Message</label>
              <textarea
                rows={3}
                required
                value={contactForm.message}
                onChange={(e) => setContactForm((f) => ({ ...f, message: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-forest-900"
              />
            </div>
            <button
              type="submit"
              disabled={submittingContact}
              className="px-6 py-2.5 bg-forest-900 text-white text-xs font-semibold rounded-lg hover:bg-forest-800 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submittingContact ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
