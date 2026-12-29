// Official Sondhani SZMC Donor Appreciation Copy Collection
// Centralized single source of truth used across UI, notifications, certificates, and share captions.
// Note: SMS & Birthday templates are copy-only unless a real messaging provider is connected.

export const MILESTONE_DONATION_COUNTS = [5, 10, 25] as const;

export function isMilestoneDonationCount(count: number): boolean {
  return (MILESTONE_DONATION_COUNTS as readonly number[]).includes(count);
}

export interface AppreciationMessage {
  title: string;
  body: string;
}

/** 1. Donation Thank You Message */
export function buildDonationThankYouCopy(donorName: string): AppreciationMessage {
  const safeName = donorName.trim() || 'Valued Donor';
  return {
    title: 'You Made a Difference Today ❤️',
    body: [
      `Dear ${safeName},`,
      '',
      "Today, your kindness became someone's hope.",
      '',
      'Thank you for your voluntary blood donation and for standing beside humanity when someone needed it most.',
      '',
      'Your generosity matters more than words can express.',
      '',
      'Keep inspiring. Keep caring. Keep sharing life.',
      '',
      'With gratitude,',
      'Sondhani SZMC',
      'Give Blood. Share Life.',
    ].join('\n'),
  };
}

/** 2. Short SMS Version (copy-only template; no automatic SMS delivery is claimed) */
export function buildShortSmsCopy(name: string): string {
  const safeName = name.trim() || 'Donor';
  return [
    `❤️ Thank You, ${safeName}!`,
    '',
    'Your blood donation is a beautiful act of kindness. Thank you for giving hope to someone in need.',
    '',
    'You are making humanity stronger.',
    '',
    '— Sondhani SZMC',
    'Give Blood. Share Life.',
  ].join('\n');
}

/** 3. Birthday Appreciation Message */
export function buildBirthdayAppreciationCopy(
  donorName: string,
  donationCount: number
): AppreciationMessage {
  const safeName = donorName.trim() || 'Valued Donor';
  const count = Math.max(0, Math.floor(Number(donationCount) || 0));
  return {
    title: `Happy Birthday, ${safeName}! 🎂`,
    body: [
      'A new year of life, a new chapter of kindness!',
      '',
      `You have made ${count} verified blood donations as part of your journey with Sondhani.`,
      '',
      'Thank you for being a symbol of humanity and voluntary service.',
      '',
      'May your life be filled with happiness, good health and countless opportunities to make a difference.',
      '',
      'With love and gratitude,',
      'Sondhani SZMC ❤️',
    ].join('\n'),
  };
}

/** 4. Donor Reminder — 120 Days (strictly separate from medical eligibility) */
export function buildReminder120DaysCopy(donorName: string): AppreciationMessage {
  const safeName = donorName.trim() || 'Valued Donor';
  return {
    title: 'Your Kindness Inspires Us ❤️',
    body: [
      `Hello ${safeName},`,
      '',
      'It has been 120 days since your last recorded donation.',
      '',
      'If you are interested in donating again, please consider a medical eligibility assessment before your next donation.',
      '',
      'Your willingness to help can inspire another life-saving act.',
      '',
      'Thank you for being with Sondhani.',
      '',
      'Give Blood. Share Life.',
    ].join('\n'),
  };
}

/** 5. First Donation Special Message */
export function buildFirstDonationCopy(donorName: string): AppreciationMessage {
  const safeName = donorName.trim() || 'Valued Donor';
  return {
    title: 'Your Journey of Kindness Begins!',
    body: [
      `Congratulations, ${safeName}!`,
      '',
      'Today marks your first verified blood donation with Sondhani.',
      '',
      'Every meaningful journey begins with one small act of kindness.',
      '',
      'Thank you for taking this beautiful step towards humanity.',
      '',
      'We are proud to have you in our community.',
    ].join('\n'),
  };
}

/** 6. Donation Milestone Message (5th / 10th / 25th Verified Donation) */
export function buildMilestoneDonationCopy(
  donorName: string,
  donationCount: number
): AppreciationMessage {
  const safeName = donorName.trim() || 'Valued Donor';
  const count = Math.max(0, Math.floor(Number(donationCount) || 0));
  return {
    title: 'A Milestone of Humanity! 🏅',
    body: [
      `Dear ${safeName},`,
      '',
      `You have reached an incredible milestone of ${count} verified blood donations!`,
      '',
      'Your continued commitment to voluntary blood donation is an inspiration to our community.',
      '',
      'Thank you for making kindness a habit.',
      '',
      'With pride,',
      'Sondhani SZMC.',
    ].join('\n'),
  };
}

/** 7. Public Profile Appreciation */
export interface PublicProfileAppreciation {
  headline: string;
  donorName: string;
  roleLabel: string;
  donationCountLabel: string;
  membershipLabel: string;
  quote: string;
  motto: string;
}

export function buildPublicProfileAppreciation(
  donorName: string,
  donationCount: number
): PublicProfileAppreciation {
  const count = Math.max(0, Math.floor(Number(donationCount) || 0));
  return {
    headline: 'EVERY DROP MATTERS.',
    donorName: donorName.trim() || 'Sondhani Donor',
    roleLabel: 'Verified Voluntary Blood Donor',
    donationCountLabel: `${count} Verified ${count === 1 ? 'Donation' : 'Donations'}`,
    membershipLabel: 'Member of Sondhani SZMC',
    quote: '"Not all heroes wear capes. Some simply show up when humanity needs them."',
    motto: 'Give Blood. Share Life. ❤️',
  };
}

/** 8. Official Certificate Wording */
export const CERTIFICATE_APPRECIATION_COPY = {
  certificateTitle: 'CERTIFICATE OF APPRECIATION',
  presentedText: 'This certificate is proudly presented to',
  bodyPrefix:
    'In sincere recognition of your voluntary blood donation and your valuable contribution to humanity. Your generosity reflects compassion, kindness and a commitment to helping others through',
  bodySuffix: 'Thank you for being a part of the mission to promote voluntary blood donation.',
  tagline: 'Every Drop. Every Heart. Every Life.',
  orgTitle: 'SONDHANI',
  orgSubtitle: 'Issued by: Sondhani · Shaheed Ziaur Rahman Medical College Unit',
  motto: 'Give Blood. Share Life.',
  footerNote: 'Every Drop. Every Heart. Every Life. · Give Blood. Share Life.',
} as const;

/** 9. Social Media Share Caption */
export const SOCIAL_MEDIA_SHARE_CAPTION = [
  'Today, I am proud to be a part of something bigger than myself. ❤️',
  '',
  'Voluntary blood donation is more than an act of kindness. It is a commitment to humanity.',
  '',
  'Proud to be a part of Sondhani SZMC.',
  '',
  'Give Blood. Share Life.',
  '',
  '#Sondhani #BloodDonation #GiveBloodShareLife #Humanity',
].join('\n');

/**
 * Selects the official verification notification copy based on verified donation count:
 * - 1st verified donation -> #5 First Donation Special Message
 * - 5th / 10th / 25th -> #6 Donation Milestone Message
 * - All others -> #1 Donation Thank You Message
 */
export function buildVerificationAppreciationNotification(
  donorName: string,
  newCount: number,
  certId: string,
  verifierName: string
): AppreciationMessage {
  const base =
    newCount === 1
      ? buildFirstDonationCopy(donorName)
      : isMilestoneDonationCount(newCount)
      ? buildMilestoneDonationCopy(donorName, newCount)
      : buildDonationThankYouCopy(donorName);

  const metaLine = `Certificate ${certId} · Verified by ${verifierName}`;
  return {
    title: base.title,
    body: `${base.body}\n\n${metaLine}`,
  };
}
