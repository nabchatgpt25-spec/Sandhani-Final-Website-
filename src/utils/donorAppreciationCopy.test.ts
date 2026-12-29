import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBirthdayAppreciationCopy,
  buildDonationThankYouCopy,
  buildFirstDonationCopy,
  buildMilestoneDonationCopy,
  buildPublicProfileAppreciation,
  buildReminder120DaysCopy,
  buildShortSmsCopy,
  buildVerificationAppreciationNotification,
  CERTIFICATE_APPRECIATION_COPY,
  isMilestoneDonationCount,
  SOCIAL_MEDIA_SHARE_CAPTION,
} from './donorAppreciationCopy.ts';

test('all official donor appreciation copy templates render accurate donor details', () => {
  const thankYou = buildDonationThankYouCopy('Amina Rahman');
  assert.equal(thankYou.title, 'You Made a Difference Today ❤️');
  assert.match(thankYou.body, /Dear Amina Rahman,/);
  assert.match(thankYou.body, /Give Blood\. Share Life\./);

  const sms = buildShortSmsCopy('Amina');
  assert.match(sms, /Thank You, Amina!/);
  assert.match(sms, /Sondhani SZMC/);

  const birthday = buildBirthdayAppreciationCopy('Amina Rahman', 7);
  assert.equal(birthday.title, 'Happy Birthday, Amina Rahman! 🎂');
  assert.match(birthday.body, /7 verified blood donations/);

  const reminder = buildReminder120DaysCopy('Amina Rahman');
  assert.equal(reminder.title, 'Your Kindness Inspires Us ❤️');
  assert.match(reminder.body, /120 days since your last recorded donation/);
  assert.match(reminder.body, /medical eligibility assessment/i);

  const first = buildFirstDonationCopy('Amina Rahman');
  assert.equal(first.title, 'Your Journey of Kindness Begins!');
  assert.match(first.body, /first verified blood donation/);

  const milestone = buildMilestoneDonationCopy('Amina Rahman', 10);
  assert.equal(milestone.title, 'A Milestone of Humanity! 🏅');
  assert.match(milestone.body, /10 verified blood donations/);

  const profile = buildPublicProfileAppreciation('Amina Rahman', 1);
  assert.equal(profile.headline, 'EVERY DROP MATTERS.');
  assert.equal(profile.donationCountLabel, '1 Verified Donation');
  assert.equal(profile.membershipLabel, 'Member of Sondhani SZMC');

  assert.equal(CERTIFICATE_APPRECIATION_COPY.certificateTitle, 'CERTIFICATE OF APPRECIATION');
  assert.equal(CERTIFICATE_APPRECIATION_COPY.tagline, 'Every Drop. Every Heart. Every Life.');
  assert.match(SOCIAL_MEDIA_SHARE_CAPTION, /#Sondhani #BloodDonation #GiveBloodShareLife #Humanity/);
});

test('buildVerificationAppreciationNotification selects first, milestone (5/10/25), and standard thank-you copy', () => {
  assert.equal(isMilestoneDonationCount(5), true);
  assert.equal(isMilestoneDonationCount(10), true);
  assert.equal(isMilestoneDonationCount(25), true);
  assert.equal(isMilestoneDonationCount(3), false);

  const n1 = buildVerificationAppreciationNotification('Karim', 1, 'SDN-CERT-2026-000001', 'Admin');
  assert.equal(n1.title, 'Your Journey of Kindness Begins!');
  assert.match(n1.body, /SDN-CERT-2026-000001/);

  const n5 = buildVerificationAppreciationNotification('Karim', 5, 'SDN-CERT-2026-000005', 'Admin');
  assert.equal(n5.title, 'A Milestone of Humanity! 🏅');
  assert.match(n5.body, /5 verified blood donations/);

  const n3 = buildVerificationAppreciationNotification('Karim', 3, 'SDN-CERT-2026-000003', 'Admin');
  assert.equal(n3.title, 'You Made a Difference Today ❤️');
  assert.match(n3.body, /Verified by Admin/);
});
