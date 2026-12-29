import React, { useMemo, useState } from 'react';
import { Check, Copy, HeartHandshake } from 'lucide-react';
import {
  buildBirthdayAppreciationCopy,
  buildDonationThankYouCopy,
  buildFirstDonationCopy,
  buildMilestoneDonationCopy,
  buildPublicProfileAppreciation,
  buildReminder120DaysCopy,
  buildShortSmsCopy,
  SOCIAL_MEDIA_SHARE_CAPTION,
} from '../../utils/donorAppreciationCopy';

interface AppreciationTemplatesCardProps {
  donorName?: string;
  donationCount?: number;
  onNotify?: (msg: string) => void;
}

type TemplateKey =
  | 'thank_you'
  | 'short_sms'
  | 'birthday'
  | 'reminder_120'
  | 'first_donation'
  | 'milestone'
  | 'public_profile'
  | 'social_caption';

export const AppreciationTemplatesCard: React.FC<AppreciationTemplatesCardProps> = ({
  donorName = '',
  donationCount = 1,
  onNotify,
}) => {
  const [activeKey, setActiveKey] = useState<TemplateKey>('thank_you');
  const [copied, setCopied] = useState(false);

  const safeName = donorName.trim() || '[Donor Name]';
  const safeCount = Math.max(1, Number(donationCount) || 1);

  const templates = useMemo(
    () => [
      {
        key: 'thank_you' as const,
        label: 'Thank You',
        text: (() => {
          const msg = buildDonationThankYouCopy(safeName);
          return `${msg.title}\n\n${msg.body}`;
        })(),
      },
      {
        key: 'short_sms' as const,
        label: 'Short SMS',
        text: buildShortSmsCopy(safeName),
      },
      {
        key: 'birthday' as const,
        label: 'Birthday',
        text: (() => {
          const msg = buildBirthdayAppreciationCopy(safeName, safeCount);
          return `${msg.title}\n\n${msg.body}`;
        })(),
      },
      {
        key: 'reminder_120' as const,
        label: '120-Day Reminder',
        text: (() => {
          const msg = buildReminder120DaysCopy(safeName);
          return `${msg.title}\n\n${msg.body}`;
        })(),
      },
      {
        key: 'first_donation' as const,
        label: 'First Donation',
        text: (() => {
          const msg = buildFirstDonationCopy(safeName);
          return `${msg.title}\n\n${msg.body}`;
        })(),
      },
      {
        key: 'milestone' as const,
        label: 'Milestone (5/10/25)',
        text: (() => {
          const msg = buildMilestoneDonationCopy(safeName, safeCount);
          return `${msg.title}\n\n${msg.body}`;
        })(),
      },
      {
        key: 'public_profile' as const,
        label: 'Profile Card',
        text: (() => {
          const p = buildPublicProfileAppreciation(safeName, safeCount);
          return [
            p.headline,
            '',
            p.donorName,
            p.roleLabel,
            p.donationCountLabel,
            p.membershipLabel,
            '',
            p.quote,
            '',
            p.motto,
          ].join('\n');
        })(),
      },
      {
        key: 'social_caption' as const,
        label: 'Social Caption',
        text: SOCIAL_MEDIA_SHARE_CAPTION,
      },
    ],
    [safeName, safeCount]
  );

  const activeTemplate = templates.find((t) => t.key === activeKey) || templates[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeTemplate.text);
      setCopied(true);
      onNotify?.(`${activeTemplate.label} template copied to clipboard.`);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      onNotify?.('Unable to copy template automatically.');
    }
  };

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#181923] p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-300">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Official Donor Appreciation Copy</h3>
            <p className="text-xs text-slate-400">
              Ready-to-copy templates personalized for{' '}
              <strong className="text-slate-200">{safeName}</strong>. Copy-only — automatic SMS and
              WhatsApp delivery are not connected.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-500 cursor-pointer"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Copied' : 'Copy Message'}</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {templates.map((tpl) => {
          const isActive = tpl.key === activeKey;
          return (
            <button
              key={tpl.key}
              type="button"
              onClick={() => {
                setActiveKey(tpl.key);
                setCopied(false);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-rose-500/20 text-rose-200 border border-rose-400/35'
                  : 'bg-[#111218] text-slate-400 border border-white/[0.07] hover:text-white'
              }`}
            >
              {tpl.label}
            </button>
          );
        })}
      </div>

      <pre className="whitespace-pre-wrap break-words rounded-xl border border-white/[0.07] bg-[#111218] p-4 font-sans text-xs leading-relaxed text-slate-200">
        {activeTemplate.text}
      </pre>
    </div>
  );
};
