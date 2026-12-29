import React, { useEffect, useState } from 'react';
import {
  X,
  Search,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  Clock,
  MapPin,
  Droplet,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { BloodRequest } from '../../types';
import { isValidBangladeshPhone, normalizeBangladeshPhone } from '../../utils/bloodUtils';
import { useModalScrollLock } from '../../hooks/useModalScrollLock';

interface RequestTrackerModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTrackingCode?: string;
  accessToken?: string | null;
  onRequestUpdated?: (updated: BloodRequest) => void;
}

const STATUS_BADGE_MAP: Record<BloodRequest['status'], { label: string; className: string }> = {
  pending: {
    label: 'Pending Triage',
    className: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  },
  verified: {
    label: 'Verified & Live',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  },
  active: {
    label: 'Active',
    className: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  },
  partially_fulfilled: {
    label: 'Partially Fulfilled',
    className: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  },
  fulfilled: {
    label: 'Fulfilled',
    className: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-500/40',
  },
  rejected: {
    label: 'Cancelled / Closed',
    className: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-white/10 dark:text-slate-300 dark:border-white/15',
  },
  expired: {
    label: 'Expired',
    className: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-white/10 dark:text-slate-400 dark:border-white/15',
  },
};

export const RequestTrackerModal: React.FC<RequestTrackerModalProps> = ({
  isOpen,
  onClose,
  initialTrackingCode = '',
  accessToken,
  onRequestUpdated,
}) => {
  useModalScrollLock(isOpen);

  const [trackingCode, setTrackingCode] = useState(initialTrackingCode);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState<'fulfilled' | 'rejected' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [foundRequest, setFoundRequest] = useState<BloodRequest | null>(null);
  const [canManage, setCanManage] = useState(false);
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTrackingCode(initialTrackingCode);
      setError(null);
      setNotice(null);
    }
  }, [isOpen, initialTrackingCode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setFoundRequest(null);

    const code = trackingCode.trim().toUpperCase();
    if (!code) {
      setError('Enter your Tracking ID (for example, SDN-REQ-XXXXXX).');
      return;
    }
    if (!isValidBangladeshPhone(phone)) {
      setError('Enter the 11-digit Bangladesh mobile number used when submitting the request.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/requests/track', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          trackingCode: code,
          phone: normalizeBangladeshPhone(phone),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not locate a matching blood request.');
        return;
      }
      setFoundRequest(data.request);
      setCanManage(Boolean(data.canManage));
    } catch {
      setError('Network error while checking request status. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleManage = async (status: 'fulfilled' | 'rejected') => {
    if (!foundRequest || updating) return;
    setError(null);
    setNotice(null);
    setUpdating(status);
    try {
      const res = await fetch(`/api/requests/${encodeURIComponent(foundRequest.id)}/manage`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          status,
          trackingCode: trackingCode.trim().toUpperCase(),
          phone: normalizeBangladeshPhone(phone),
          reason: reason.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Unable to update request status.');
        return;
      }
      setFoundRequest(data.request);
      setCanManage(false);
      setNotice(
        status === 'fulfilled'
          ? 'Request marked as fulfilled. Thank you for updating Sondhani SZMC.'
          : 'Request has been cancelled and closed.'
      );
      onRequestUpdated?.(data.request);
    } catch {
      setError('Network error while updating request status.');
    } finally {
      setUpdating(null);
    }
  };

  const inputClass =
    'w-full min-h-[42px] px-3.5 py-2.5 rounded-2xl bg-white/80 dark:bg-white/[0.06] border border-[#E7CFD3] dark:border-white/15 text-[#171E26] dark:text-white text-sm font-medium placeholder-[#6B7280]/75 focus:outline-none focus:border-[#C81931]/55 focus:ring-2 focus:ring-[#C81931]/15';

  const statusMeta = foundRequest ? STATUS_BADGE_MAP[foundRequest.status] : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Track or Manage Blood Request"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#190A0F]/45 dark:bg-black/70 backdrop-blur-md overflow-y-auto animate-fade-in"
    >
      <div className="relative w-full max-w-lg my-auto rounded-[28px] bg-[linear-gradient(145deg,rgba(255,255,255,0.96),rgba(255,244,247,0.92))] dark:bg-[linear-gradient(145deg,rgba(24,30,40,0.96),rgba(14,18,24,0.92))] border border-white/80 dark:border-white/15 p-5 sm:p-6 shadow-[0_28px_72px_-14px_rgba(121,26,53,0.3)] max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close tracker"
          className="btn-tactile absolute top-4 right-4 w-9 h-9 rounded-full bg-white/80 hover:bg-white dark:bg-white/10 border border-white/90 dark:border-white/15 flex items-center justify-center text-[#374151] dark:text-[#D4D8D5]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4 pr-10">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-b from-[#EE2B44] to-[#981026] text-white flex items-center justify-center shrink-0 shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#171E26] dark:text-white leading-tight">
              Track or Manage Request
            </h2>
            <p className="text-xs text-[#4B5563] dark:text-[#9BA6A3]">
              Verify using your Tracking ID and submitted mobile number
            </p>
          </div>
        </div>

        <form onSubmit={handleLookup} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#171E26] dark:text-white mb-1">
                Tracking ID
              </label>
              <input
                type="text"
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value.toUpperCase())}
                placeholder="SDN-REQ-XXXXXX"
                className={`${inputClass} font-mono uppercase`}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171E26] dark:text-white mb-1">
                Submitted Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className={inputClass}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-tactile w-full min-h-[42px] rounded-full bg-gradient-to-r from-[#D91B36] to-[#9E0E26] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>{loading ? 'Checking...' : 'Check Status'}</span>
          </button>
        </form>

        {error && (
          <div className="mt-3 p-3 rounded-2xl bg-[#FDF2F4] dark:bg-[#2A1218] border border-[#B92F45]/35 text-xs text-[#641626] dark:text-[#FAD7DD] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="mt-3 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {foundRequest && statusMeta && (
          <div className="mt-4 rounded-2xl bg-white/80 dark:bg-white/[0.05] border border-[#E7CFD3] dark:border-white/12 p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Droplet className="w-4 h-4 text-[#C81931]" />
                <span className="font-bold text-sm text-[#171E26] dark:text-white">
                  {foundRequest.bloodGroup} · {foundRequest.unitsRequired} unit{foundRequest.unitsRequired > 1 ? 's' : ''}
                </span>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusMeta.className}`}>
                {statusMeta.label}
              </span>
            </div>

            <div className="space-y-1.5 text-[#374151] dark:text-[#CBD5E1]">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 shrink-0 text-[#6B7280]" />
                <span>{foundRequest.hospitalLocation}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 shrink-0 text-[#6B7280]" />
                <span>
                  {foundRequest.requiredDate} · {foundRequest.requiredTime}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-3.5 h-3.5 shrink-0 text-[#6B7280]" />
                <span>{foundRequest.responsesCount} pledged donor{foundRequest.responsesCount === 1 ? '' : 's'}</span>
              </div>
              {foundRequest.closedReason && (
                <p className="pt-1 text-[11px] text-[#6B7280] dark:text-[#9BA6A3]">
                  Note: {foundRequest.closedReason}
                </p>
              )}
            </div>

            {canManage && (
              <div className="pt-2 border-t border-black/5 dark:border-white/10 space-y-2.5">
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Optional note (e.g., Arranged from family / ward)"
                  className={inputClass}
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={updating !== null}
                    onClick={() => handleManage('fulfilled')}
                    className="btn-tactile flex-1 min-h-[40px] px-4 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                  >
                    {updating === 'fulfilled' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>Mark Fulfilled</span>
                  </button>
                  <button
                    type="button"
                    disabled={updating !== null}
                    onClick={() => handleManage('rejected')}
                    className="btn-tactile flex-1 min-h-[40px] px-4 rounded-full bg-white hover:bg-rose-50 dark:bg-white/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                  >
                    {updating === 'rejected' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5" />
                    )}
                    <span>Cancel Request</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <p className="mt-4 text-[11px] text-[#6B7280] dark:text-[#9BA6A3] leading-relaxed">
          Alerts are delivered in-app to compatible donors and the Sondhani desk. SMS and WhatsApp notifications are not currently active.
        </p>
      </div>
    </div>
  );
};
