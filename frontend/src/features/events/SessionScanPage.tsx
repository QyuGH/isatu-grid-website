import { ArrowLeft, CheckCircle, QrCode, Warning } from '@phosphor-icons/react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { OfficerPageShell } from '../../components/officer/OfficerPageShell';
import { apiClient } from '../../lib/apiClient';

export function SessionScanPage() {
  const { eventId, sessionId } = useParams();
  const [manualToken, setManualToken] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const lastScannedRef = useRef<string>('');

  async function submitToken(token: string) {
    if (!token.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await apiClient.post<{
        success: boolean;
        data: { firstName: string; lastName: string; idNumber: string };
      }>(`/officer/events/sessions/${sessionId}/scan`, { qrToken: token.trim() });

      const s = res.data.data;
      setFeedback({ ok: true, message: `Recorded: ${s.firstName} ${s.lastName} (${s.idNumber})` });
      setManualToken('');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: { message?: string } } } };
      setFeedback({
        ok: false,
        message: axiosErr.response?.data?.error?.message ?? 'Scan failed.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      { fps: 10, qrbox: { width: 240, height: 240 } },
      false
    );

    scanner.render(
      (decodedText) => {
        if (decodedText !== lastScannedRef.current) {
          lastScannedRef.current = decodedText;
          submitToken(decodedText);
        }
      },
      () => {}
    );

    return () => {
      scanner.clear().catch(() => {});
    };
  }, [sessionId]);

  function handleManualSubmit(e: FormEvent) {
    e.preventDefault();
    submitToken(manualToken);
  }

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

      <div className="max-w-lg space-y-6">
        <div id="qr-reader" className="border border-neutral-300 bg-white p-4" />

        {feedback && (
          <div className="border border-neutral-300 p-4 flex items-center gap-3">
            {feedback.ok ? (
              <CheckCircle size={20} weight="bold" className="text-black shrink-0" />
            ) : (
              <Warning size={20} weight="bold" className="text-black shrink-0" />
            )}
            <p className="body-sm text-black">{feedback.message}</p>
          </div>
        )}

        <form onSubmit={handleManualSubmit} className="border border-neutral-200 p-4 space-y-3">
          <label htmlFor="manual-qr" className="label text-black block">
            Manual QR token
          </label>
          <div className="flex gap-2">
            <input
              id="manual-qr"
              type="text"
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
              className="flex-1 border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
            />
            <button
              type="submit"
              disabled={submitting}
              className="bg-black text-white px-4 py-2 label font-semibold rounded-none inline-flex items-center gap-2 hover:bg-neutral-800 disabled:opacity-50"
            >
              <QrCode size={16} />
              Record
            </button>
          </div>
        </form>
      </div>
    </OfficerPageShell>
  );
}
