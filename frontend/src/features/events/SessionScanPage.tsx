import {
  ArrowLeft,
  ArrowsClockwise,
  Camera,
  CameraSlash,
  CheckCircle,
  QrCode,
  Warning,
} from '@phosphor-icons/react';
import { Html5Qrcode } from 'html5-qrcode';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { OfficerPageShell } from '../../components/officer/OfficerPageShell';
import { apiClient } from '../../lib/apiClient';

interface ScanRecord {
  id: number;
  ok: boolean;
  message: string;
  time: string;
}

export function SessionScanPage() {
  const { eventId, sessionId } = useParams();
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [recentScans, setRecentScans] = useState<ScanRecord[]>([]);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const submittingRef = useRef(false);
  const lastScannedRef = useRef<{ token: string; time: number }>({ token: '', time: 0 });

  async function submitToken(token: string) {
    const trimmed = token.trim();
    if (!trimmed || submittingRef.current) return;

    const now = Date.now();
    if (lastScannedRef.current.token === trimmed && now - lastScannedRef.current.time < 3000) {
      return;
    }

    lastScannedRef.current = { token: trimmed, time: now };
    submittingRef.current = true;

    const timeLabel = new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
    });

    try {
      const res = await apiClient.post<{
        success: boolean;
        data: { firstName: string; lastName: string; idNumber: string };
      }>(`/officer/events/sessions/${sessionId}/scan`, { qrToken: trimmed });

      const s = res.data.data;
      setRecentScans((prev) => [
        {
          id: now,
          ok: true,
          message: `${s.firstName} ${s.lastName} (${s.idNumber})`,
          time: timeLabel,
        },
        ...prev.slice(0, 9),
      ]);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: { message?: string } } } };
      const message = axiosErr.response?.data?.error?.message ?? 'Unable to record scan.';
      setRecentScans((prev) => [
        {
          id: now,
          ok: false,
          message,
          time: timeLabel,
        },
        ...prev.slice(0, 9),
      ]);
    } finally {
      submittingRef.current = false;
    }
  }

  async function startCamera(mode: 'environment' | 'user' = facingMode) {
    setCameraError(null);
    if (scannerRef.current?.isScanning) return;

    const scanner = new Html5Qrcode('qr-reader');
    scannerRef.current = scanner;

    try {
      await scanner.start(
        { facingMode: mode },
        {
          fps: 10,
          qrbox: (viewfinderWidth, viewfinderHeight) => {
            const size = Math.min(
              Math.floor(Math.min(viewfinderWidth, viewfinderHeight) * 0.72),
              340
            );
            return { width: size, height: size };
          },
        },
        (decodedText) => {
          submitToken(decodedText);
        },
        () => {}
      );
      setCameraActive(true);
    } catch {
      setCameraError('Camera access denied or unavailable.');
      scannerRef.current = null;
      setCameraActive(false);
    }
  }

  async function stopCamera() {
    const scanner = scannerRef.current;
    if (!scanner) return;
    setCameraError(null);

    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
      scanner.clear();
      scannerRef.current = null;
      setCameraActive(false);
    } catch {
      setCameraError('Unable to stop camera.');
    }
  }

  async function flipCamera() {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    if (cameraActive) {
      await stopCamera();
      await startCamera(nextMode);
    }
  }

  useEffect(() => {
    return () => {
      const scanner = scannerRef.current;
      if (scanner) {
        if (scanner.isScanning) {
          scanner
            .stop()
            .then(() => scanner.clear())
            .catch(() => {
              setCameraError('Unable to stop camera.');
            });
        } else {
          scanner.clear();
        }
        scannerRef.current = null;
      }
    };
  }, []);

  return (
    <OfficerPageShell title="Session Scan" description="Scan student QR codes for this session.">
      <div className="mb-6">
        <Link
          to={`/officer/events/${eventId}`}
          className="border border-neutral-300 px-3 py-2 label text-black rounded-none inline-flex items-center gap-2 motion-fast hover:border-black"
        >
          <ArrowLeft size={14} />
          Back to event
        </Link>
      </div>

      <div className="space-y-6">
        <div className="relative w-full lg:w-3/4 mx-auto border border-neutral-300 bg-neutral-950 min-h-[300px] sm:min-h-[420px] overflow-hidden">
          <div
            id="qr-reader"
            className="w-full [&_video]:w-full [&_video]:min-h-[300px] sm:[&_video]:min-h-[420px] [&_video]:max-h-[520px] [&_video]:object-cover"
          />

          {!cameraActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-neutral-400 pointer-events-none">
              <QrCode size={40} />
              <p className="body-sm mt-2">Camera is off</p>
            </div>
          )}

          <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
            {cameraActive && (
              <button
                type="button"
                onClick={flipCamera}
                className="bg-black text-white border border-neutral-700 px-3 py-2 label font-semibold rounded-none inline-flex items-center gap-2 motion-fast hover:border-white"
              >
                <ArrowsClockwise size={16} weight="bold" />
                Flip
              </button>
            )}

            {!cameraActive ? (
              <button
                type="button"
                onClick={() => startCamera()}
                className="bg-white text-black px-4 py-2 label font-semibold rounded-none inline-flex items-center gap-2 motion-fast hover:bg-neutral-200"
              >
                <Camera size={16} weight="bold" />
                Start camera
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="bg-black text-white border border-neutral-700 px-4 py-2 label font-semibold rounded-none inline-flex items-center gap-2 motion-fast hover:border-white"
              >
                <CameraSlash size={16} weight="bold" />
                Stop camera
              </button>
            )}
          </div>
        </div>

        {cameraError && (
          <div className="w-full lg:w-3/4 mx-auto border border-neutral-300 p-4 flex items-center gap-3">
            <Warning size={18} weight="bold" className="text-black shrink-0" />
            <p className="body-sm text-black">{cameraError}</p>
          </div>
        )}

        <div className="w-full lg:w-3/4 mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border border-neutral-200 p-5">
            <h2 className="heading-4 text-black mb-3">Scanning guide</h2>
            <ul className="space-y-2 body-sm text-neutral-600">
              <li>1. Select Start camera in the top right corner.</li>
              <li>2. Hold the student QR code inside the frame.</li>
              <li>3. Wait for confirmation before scanning the next student.</li>
            </ul>
          </div>

          <div className="border border-neutral-200 p-5">
            <h2 className="heading-4 text-black mb-3">Recent scans</h2>
            {recentScans.length === 0 ? (
              <p className="body-sm text-neutral-500">No scans recorded yet.</p>
            ) : (
              <div className="divide-y divide-neutral-200">
                {recentScans.map((scan) => (
                  <div key={scan.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      {scan.ok ? (
                        <CheckCircle size={18} weight="bold" className="text-black shrink-0" />
                      ) : (
                        <Warning size={18} weight="bold" className="text-black shrink-0" />
                      )}
                      <span className="body-sm text-black">{scan.message}</span>
                    </div>
                    <span className="caption text-neutral-500 whitespace-nowrap">{scan.time}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </OfficerPageShell>
  );
}
