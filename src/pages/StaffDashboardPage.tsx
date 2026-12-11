import React, { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, ClipboardCheck, QrCode, Wrench } from 'lucide-react';
import {
  Booking,
  Facility,
  MaintenanceReport,
  MaintenanceSeverity,
  MaintenanceStatus,
} from '../types';
import {
  fetchAllBookingsForAdmin,
  fetchFacilities,
  fetchMaintenanceReports,
  saveMaintenanceReport,
  updateBookingCheckIn,
  updateMaintenanceStatus,
} from '../services/dataService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { QRScannerPanel } from '../components/QRScannerPanel';
import { SportsLoader } from '../components/SportsLoader';

type StaffTab = 'schedule' | 'verify' | 'maintenance';

export function StaffDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<StaffTab>('schedule');
  const [loading, setLoading] = useState(true);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reports, setReports] = useState<MaintenanceReport[]>([]);

  const [reportFacId, setReportFacId] = useState('');
  const [reportTitle, setReportTitle] = useState('');
  const [reportDesc, setReportDesc] = useState('');
  const [reportSeverity, setReportSeverity] = useState<MaintenanceSeverity>('medium');

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [facs, bks, mnt] = await Promise.all([
        fetchFacilities(user.authMode),
        fetchAllBookingsForAdmin(user),
        fetchMaintenanceReports(user),
      ]);
      setFacilities(facs);
      setBookings(bks);
      setReports(mnt);
      if (facs.length > 0 && !reportFacId) {
        setReportFacId(facs[0].facilityId);
      }
    } finally {
      setLoading(false);
    }
  }, [user, reportFacId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCheckIn = async (bookingId: string, next: 'checked_in' | 'checked_out') => {
    const updated = await updateBookingCheckIn(bookingId, next);
    setBookings((prev) => prev.map((b) => (b.bookingId === updated.bookingId ? updated : b)));
    showToast(`Updated ${updated.bookingId} check-in status.`, 'success');
  };

  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !reportTitle.trim()) return;
    const fac = facilities.find((f) => f.facilityId === reportFacId);
    const next = await saveMaintenanceReport({
      facilityId: reportFacId,
      facilityName: fac?.name || 'Sports Facility',
      title: reportTitle.trim(),
      description: reportDesc.trim(),
      severity: reportSeverity,
      status: 'open',
      reportedByUserId: user.userId,
      reportedByName: user.fullName,
      isDemoData: user.authMode === 'demo',
    });
    setReports(next);
    setReportTitle('');
    setReportDesc('');
    showToast('Maintenance report logged.', 'success');
  };

  const handleUpdateReportStatus = async (reportId: string, status: MaintenanceStatus) => {
    const next = await updateMaintenanceStatus(reportId, status);
    setReports(next);
    showToast(`Report ${reportId} marked as ${status.replace('_', ' ')}.`, 'success');
  };

  if (!user) return null;

  return (
    <div className="bg-neutral-50 min-h-screen pb-16">
      <section className="bg-charcoal-950 text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-lime-accent uppercase tracking-widest">
              Ground Manager Desk
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-white mt-1">
              {user.fullName}
            </h1>
            <p className="text-sm text-neutral-300 mt-1">
              Manage daily court schedules, verify QR gate passes, and log ground maintenance.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 bg-white/10 p-1 rounded-xl">
            {(
              [
                { id: 'schedule', label: 'Daily Schedule', icon: CalendarCheck },
                { id: 'verify', label: 'QR Verification', icon: QrCode },
                { id: 'maintenance', label: 'Maintenance Logs', icon: Wrench },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  tab === id
                    ? 'bg-lime-accent text-charcoal-950'
                    : 'text-neutral-200 hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {loading ? (
          <SportsLoader label="Loading staff operations..." />
        ) : tab === 'verify' ? (
          <QRScannerPanel onCheckInUpdated={() => void loadData()} />
        ) : tab === 'maintenance' ? (
          <div className="space-y-6">
            <form
              onSubmit={handleCreateReport}
              className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-2xl font-bold text-neutral-900">
                Log Facility Maintenance Issue
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <select
                  value={reportFacId}
                  onChange={(e) => setReportFacId(e.target.value)}
                  className="px-3 py-2 text-xs border border-neutral-300 rounded-lg bg-white"
                >
                  {facilities.map((f) => (
                    <option key={f.facilityId} value={f.facilityId}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Issue title (e.g. Floodlight relay check)"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  className="px-3 py-2 text-xs border border-neutral-300 rounded-lg"
                />
                <select
                  value={reportSeverity}
                  onChange={(e) => setReportSeverity(e.target.value as MaintenanceSeverity)}
                  className="px-3 py-2 text-xs border border-neutral-300 rounded-lg bg-white"
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                </select>
              </div>
              <textarea
                rows={2}
                placeholder="Details and recommended action..."
                value={reportDesc}
                onChange={(e) => setReportDesc(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg resize-none"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-forest-900 text-white text-xs font-semibold rounded-lg hover:bg-forest-800 cursor-pointer"
              >
                Submit Maintenance Report
              </button>
            </form>

            <div className="bg-white border border-neutral-200 rounded-xl divide-y divide-neutral-100">
              {reports.map((r) => (
                <div
                  key={r.reportId}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-xs text-neutral-500">
                      {r.facilityName} · Priority: <strong className="capitalize">{r.severity}</strong>
                    </p>
                    <h3 className="font-semibold text-neutral-900 mt-0.5">{r.title}</h3>
                    <p className="text-xs text-neutral-600 mt-0.5">{r.description}</p>
                  </div>
                  <select
                    value={r.status}
                    onChange={(e) =>
                      void handleUpdateReportStatus(r.reportId, e.target.value as MaintenanceStatus)
                    }
                    className="px-3 py-1.5 text-xs border border-neutral-300 rounded-lg bg-white"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-100 flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-forest-900" />
              <h2 className="font-display text-2xl font-bold text-neutral-900">
                Active Ground Bookings &amp; Player Check-In
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Booking ID</th>
                    <th className="py-3 px-4 font-semibold">Player</th>
                    <th className="py-3 px-4 font-semibold">Facility</th>
                    <th className="py-3 px-4 font-semibold">Date &amp; Slot</th>
                    <th className="py-3 px-4 font-semibold">Check-In</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {bookings
                    .filter((b) => b.bookingStatus !== 'cancelled')
                    .map((b) => (
                      <tr key={b.bookingId} className="hover:bg-neutral-50">
                        <td className="py-3 px-4 font-mono font-semibold text-neutral-900">
                          {b.bookingId}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-neutral-900">{b.customerName}</p>
                          <p className="text-[11px] text-neutral-500">{b.customerPhone || b.customerEmail}</p>
                        </td>
                        <td className="py-3 px-4 text-neutral-800">{b.facilityName}</td>
                        <td className="py-3 px-4 font-mono tabular-nums text-neutral-700">
                          {b.bookingDate} · {b.startTime}–{b.endTime}
                        </td>
                        <td className="py-3 px-4 capitalize font-semibold text-neutral-700">
                          {(b.checkInStatus || 'not_checked_in').replace(/_/g, ' ')}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          {b.checkInStatus !== 'checked_in' && b.checkInStatus !== 'checked_out' && (
                            <button
                              type="button"
                              onClick={() => void handleCheckIn(b.bookingId, 'checked_in')}
                              className="px-3 py-1.5 bg-forest-900 text-white rounded-lg font-semibold hover:bg-forest-800 cursor-pointer"
                            >
                              Check In
                            </button>
                          )}
                          {b.checkInStatus === 'checked_in' && (
                            <button
                              type="button"
                              onClick={() => void handleCheckIn(b.bookingId, 'checked_out')}
                              className="px-3 py-1.5 border border-neutral-300 text-neutral-800 rounded-lg font-semibold hover:bg-neutral-100 cursor-pointer"
                            >
                              Check Out
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
