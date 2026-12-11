import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CheckCircle2, QrCode, Search, StopCircle, XCircle } from 'lucide-react';
import { Booking } from '../types';
import { updateBookingCheckIn, verifyBookingById } from '../services/dataService';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';

interface QRScannerPanelProps {
  onCheckInUpdated?: () => void;
}

export function QRScannerPanel({ onCheckInUpdated }: QRScannerPanelProps) {
  const { formatPrice } = useCurrency();
  const { showToast } = useToast();

  const [manualInput, setManualInput] = useState('');
  const [matchedBooking, setMatchedBooking] = useState<Booking | null>(null);
  const [notFoundMsg, setNotFoundMsg] = useState('');
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const verifyCode = async (raw: string) => {
    setNotFoundMsg('');
    const { booking } = await verifyBookingById(raw);
    if (!booking) {
      setMatchedBooking(null);
      setNotFoundMsg(`No booking matched "${raw.trim()}".`);
      return;
    }
    setMatchedBooking(booking);
    showToast(`Verified booking ${booking.bookingId}.`, 'success');
  };

  const handleManualVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    await verifyCode(manualInput);
  };

  const startCamera = async () => {
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setScanning(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
          scanLoop();
        }
      });
    } catch {
      setCameraError(
        'Camera access was unavailable or denied. Use the manual Booking ID lookup below.'
      );
    }
  };

  const scanLoop = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imgData.data, imgData.width, imgData.height);
        if (code?.data) {
          stopCamera();
          setManualInput(code.data);
          void verifyCode(code.data);
          return;
        }
      }
    }
    rafRef.current = requestAnimationFrame(scanLoop);
  };

  const handleCheckInAction = async (status: 'checked_in' | 'checked_out') => {
    if (!matchedBooking) return;
    const updated = await updateBookingCheckIn(matchedBooking.bookingId, status);
    setMatchedBooking(updated);
    onCheckInUpdated?.();
    showToast(
      status === 'checked_in'
        ? `${updated.customerName} checked in successfully.`
        : `${updated.customerName} checked out & booking completed.`,
      'success'
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-extrabold text-neutral-900 tracking-tight">
          QR Gate Pass Verification
        </h1>
        <p className="text-sm text-neutral-600 mt-1">
          Scan a player&apos;s booking QR pass using your camera or enter the Booking ID manually
          (e.g. <span className="font-mono font-semibold">CSH-2026-1001</span>).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-neutral-900 flex items-center gap-2">
              <QrCode className="w-5 h-5 text-forest-900" />
              <span>Scan or Enter Booking ID</span>
            </h2>
            {!scanning ? (
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-forest-900 text-white text-xs font-semibold rounded-lg hover:bg-forest-800 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Start Camera</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-red-700 text-white text-xs font-semibold rounded-lg hover:bg-red-800 cursor-pointer"
              >
                <StopCircle className="w-4 h-4" />
                <span>Stop Camera</span>
              </button>
            )}
          </div>

          {scanning && (
            <div className="rounded-xl overflow-hidden bg-black aspect-video relative">
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
              <canvas ref={canvasRef} className="hidden" />
            </div>
          )}

          {cameraError && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
              {cameraError}
            </p>
          )}

          <form onSubmit={handleManualVerify} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Enter Booking ID (e.g. CSH-2026-1001)"
                className="w-full pl-9 pr-3 py-2.5 text-sm font-mono border border-neutral-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 bg-charcoal-950 text-white text-xs font-semibold rounded-lg hover:bg-forest-900 cursor-pointer whitespace-nowrap"
            >
              Verify Pass
            </button>
          </form>

          {notFoundMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <XCircle className="w-4 h-4 shrink-0" />
              <span>{notFoundMsg}</span>
            </div>
          )}
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-6">
          <h2 className="font-display text-2xl font-bold text-neutral-900 mb-4">
            Verification Result
          </h2>
          {!matchedBooking ? (
            <p className="text-sm text-neutral-500 py-10 text-center">
              Scan a QR pass or submit a Booking ID to inspect reservation validity and check players
              in.
            </p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="flex items-center gap-2 text-emerald-700 font-semibold bg-emerald-50 border border-emerald-200 p-3 rounded-lg">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Valid Pass · Status: {matchedBooking.bookingStatus} · Check-In:{' '}
                  {(matchedBooking.checkInStatus || 'not_checked_in').replace(/_/g, ' ')}
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-neutral-500">Booking ID</dt>
                  <dd className="font-mono font-bold text-neutral-900 mt-0.5">
                    {matchedBooking.bookingId}
                  </dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Player</dt>
                  <dd className="font-semibold text-neutral-900 mt-0.5">
                    {matchedBooking.customerName}
                  </dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Facility</dt>
                  <dd className="font-semibold text-neutral-900 mt-0.5">
                    {matchedBooking.facilityName}
                  </dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Slot</dt>
                  <dd className="font-mono font-semibold text-neutral-900 mt-0.5">
                    {matchedBooking.bookingDate} · {matchedBooking.startTime}–
                    {matchedBooking.endTime}
                  </dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Amount</dt>
                  <dd className="font-mono font-bold text-forest-900 mt-0.5">
                    {formatPrice(matchedBooking.totalAmountINR)}
                  </dd>
                </div>
                <div>
                  <dt className="text-neutral-500">Payment</dt>
                  <dd className="font-semibold text-neutral-900 mt-0.5">
                    {matchedBooking.paymentStatus}
                  </dd>
                </div>
              </dl>

              {matchedBooking.bookingStatus !== 'cancelled' && (
                <div className="flex flex-wrap gap-2 pt-3 border-t border-neutral-100">
                  <button
                    type="button"
                    disabled={matchedBooking.checkInStatus === 'checked_in'}
                    onClick={() => handleCheckInAction('checked_in')}
                    className="px-4 py-2 bg-forest-900 text-white font-semibold rounded-lg hover:bg-forest-800 disabled:opacity-50 cursor-pointer"
                  >
                    Mark Checked In
                  </button>
                  <button
                    type="button"
                    disabled={matchedBooking.checkInStatus === 'checked_out'}
                    onClick={() => handleCheckInAction('checked_out')}
                    className="px-4 py-2 border border-neutral-300 text-neutral-800 font-semibold rounded-lg hover:bg-neutral-50 disabled:opacity-50 cursor-pointer"
                  >
                    Mark Checked Out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
