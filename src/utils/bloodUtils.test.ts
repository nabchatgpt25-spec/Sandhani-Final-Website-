import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isBloodCompatible,
  getCompatibleDonorsFor,
  calculateNextEligibilityDate,
  isDateEligible,
  maskPhoneNumber,
  generateCertificateId,
  evaluateDonorEligibility,
  calculateSmartEligibilityCountdown,
  normalizeBangladeshPhone,
  isValidBangladeshPhone,
  getCooldownDaysRemaining,
} from './bloodUtils.ts';

test('blood compatibility allows O- universal donor and restricts AB+ to AB+', () => {
  assert.equal(isBloodCompatible('O-', 'AB+'), true);
  assert.equal(isBloodCompatible('O-', 'O-'), true);
  assert.equal(isBloodCompatible('AB+', 'O-'), false);
  assert.equal(isBloodCompatible('AB+', 'AB+'), true);
  assert.equal(isBloodCompatible('A+', 'A-'), false);
  assert.equal(isBloodCompatible('A-', 'A+'), true);
});

test('getCompatibleDonorsFor returns exact compatible donor groups', () => {
  assert.deepEqual(getCompatibleDonorsFor('O-'), ['O-']);
  assert.deepEqual(getCompatibleDonorsFor('A-'), ['O-', 'A-']);
  assert.equal(getCompatibleDonorsFor('AB+').length, 8);
});

test('calculateNextEligibilityDate adds standard 120-day reminder cycle', () => {
  assert.equal(calculateNextEligibilityDate('2026-01-01'), '2026-05-01');
  assert.equal(isDateEligible('2020-01-01'), true);
  assert.equal(isDateEligible('2099-01-01'), false);
});

test('maskPhoneNumber hides middle digits and formats certificate IDs', () => {
  assert.equal(maskPhoneNumber('01712345678'), '017••••••78');
  assert.equal(maskPhoneNumber('123'), '017••••••');
  const year = new Date().getFullYear();
  assert.equal(generateCertificateId(42), `SDN-CERT-${year}-000042`);
});

test('evaluateDonorEligibility computes active cooldown, elapsed reminder, available, inactive, and fallback states', () => {
  const activeCooldown = evaluateDonorEligibility(
    {
      availabilityStatus: 'ineligible',
      lastDonationDate: '2026-01-01',
      estimatedNextEligibility: '2026-05-01',
    },
    '2026-03-02'
  );
  assert.equal(activeCooldown.state, 'cooldown');
  assert.equal(activeCooldown.daysElapsed, 60);
  assert.equal(activeCooldown.daysRemaining, 60);
  assert.equal(activeCooldown.totalDays, 120);
  assert.equal(activeCooldown.percent, 50);
  assert.equal(activeCooldown.readyForReminder, false);

  const midFebCooldown = evaluateDonorEligibility(
    {
      availabilityStatus: 'ineligible',
      lastDonationDate: '2026-01-01',
    },
    '2026-02-15'
  );
  assert.equal(midFebCooldown.daysElapsed, 45);
  assert.equal(midFebCooldown.daysRemaining, 75);
  assert.equal(midFebCooldown.totalDays, 120);
  assert.equal(midFebCooldown.nextEligibleDate, '2026-05-01');

  const elapsedCooldown = evaluateDonorEligibility(
    {
      availabilityStatus: 'ineligible',
      lastDonationDate: '2026-01-01',
      estimatedNextEligibility: '2026-05-01',
    },
    '2026-05-05'
  );
  assert.equal(elapsedCooldown.state, 'cooldown_elapsed');
  assert.equal(elapsedCooldown.daysRemaining, 0);
  assert.equal(elapsedCooldown.percent, 100);
  assert.equal(elapsedCooldown.readyForReminder, true);

  const noDateFallback = evaluateDonorEligibility(
    { availabilityStatus: 'ineligible' },
    '2026-05-05'
  );
  assert.equal(noDateFallback.state, 'cooldown');
  assert.equal(noDateFallback.daysElapsed, 60);
  assert.equal(noDateFallback.daysRemaining, 60);
  assert.equal(noDateFallback.totalDays, 120);

  const available = evaluateDonorEligibility(
    { availabilityStatus: 'available', estimatedNextEligibility: 'Ready' },
    '2026-05-05'
  );
  assert.equal(available.state, 'available');
  assert.equal(available.totalDays, 120);
  assert.equal(available.readyForReminder, false);

  const paused = evaluateDonorEligibility(
    { availabilityStatus: 'inactive', estimatedNextEligibility: 'Ready' },
    '2026-05-05'
  );
  assert.equal(paused.state, 'inactive');
  assert.equal(paused.percent, 0);
  assert.equal(paused.readyForReminder, false);
});

test('calculateSmartEligibilityCountdown defaults to 120 days, tracks history overrides, custom intervals, and screening wording', () => {
  const feb15Noon = Date.parse('2026-02-15T12:00:00Z');
  const active = calculateSmartEligibilityCountdown(
    {
      availabilityStatus: 'ineligible',
      lastDonationDate: '2026-01-01',
    },
    [],
    undefined,
    feb15Noon
  );
  assert.equal(active.totalIntervalDays, 120);
  assert.equal(active.exactDaysRemaining, 75);
  assert.equal(active.daysElapsed, 45);
  assert.equal(active.nextEligibleDateIso, '2026-05-01');
  assert.equal(active.isEligibleNow, false);
  assert.equal(active.recoveryStage.id, 'iron');
  assert.equal(active.statusMismatch, null);

  // Explicit custom interval still computes accurately
  const custom = calculateSmartEligibilityCountdown(
    {
      availabilityStatus: 'ineligible',
      lastDonationDate: '2026-01-01',
    },
    [],
    150,
    feb15Noon
  );
  assert.equal(custom.exactDaysRemaining, 105);
  assert.equal(custom.nextEligibleDateIso, '2026-05-31');

  // Newer verified history overrides stale donor.lastDonationDate and flags mismatch if marked available
  const mismatch = calculateSmartEligibilityCountdown(
    {
      availabilityStatus: 'available',
      lastDonationDate: '2025-06-01',
    },
    [{ date: '2026-02-14', status: 'verified' }],
    undefined,
    feb15Noon
  );
  assert.equal(mismatch.resolvedLastDonationDate, '2026-02-14');
  assert.equal(mismatch.exactDaysRemaining, 119);
  assert.equal(mismatch.recoveryStage.id, 'plasma');
  assert.equal(mismatch.statusMismatch, 'marked_available_during_cooldown');

  // Final window uses reminder wording (not medical clearance)
  const may01Noon = Date.parse('2026-04-20T12:00:00Z');
  const finalWindow = calculateSmartEligibilityCountdown(
    { availabilityStatus: 'ineligible', lastDonationDate: '2026-01-01' },
    [],
    undefined,
    may01Noon
  );
  assert.equal(finalWindow.recoveryStage.id, 'final');
  assert.equal(finalWindow.recoveryStage.label, 'Final Reminder Window');
  assert.match(finalWindow.recoveryStage.detail, /screening/i);

  // Completed cycle clarifies medical clearance is separate
  const after120 = calculateSmartEligibilityCountdown(
    { availabilityStatus: 'ineligible', lastDonationDate: '2026-01-01' },
    [],
    undefined,
    Date.parse('2026-05-05T12:00:00Z')
  );
  assert.equal(after120.isEligibleNow, true);
  assert.equal(after120.recoveryStage.label, 'Reminder Cycle Complete');
  assert.match(after120.recoveryStage.detail, /separate SZMC blood bank screening/i);

  // First-time donor with no history has no active cycle
  const firstTimer = calculateSmartEligibilityCountdown(
    { availabilityStatus: 'available' },
    [],
    undefined,
    feb15Noon
  );
  assert.equal(firstTimer.hasDonationHistory, false);
  assert.equal(firstTimer.exactDaysRemaining, 0);
  assert.equal(firstTimer.isEligibleNow, true);
  assert.match(firstTimer.recoveryStage.detail, /separate SZMC blood bank screening/i);
});

test('Bangladesh phone normalization and validation handle local and +880 formats', () => {
  assert.equal(normalizeBangladeshPhone('+880 1712-345678'), '01712345678');
  assert.equal(normalizeBangladeshPhone('8801912345678'), '01912345678');
  assert.equal(normalizeBangladeshPhone('01812 345 678'), '01812345678');

  assert.equal(isValidBangladeshPhone('01712345678'), true);
  assert.equal(isValidBangladeshPhone('+8801312345678'), true);
  assert.equal(isValidBangladeshPhone('01912-345678'), true);

  assert.equal(isValidBangladeshPhone('01212345678'), false);
  assert.equal(isValidBangladeshPhone('0171234567'), false);
  assert.equal(isValidBangladeshPhone('017123456789'), false);
  assert.equal(isValidBangladeshPhone('abc'), false);
});

test('getCooldownDaysRemaining enforces the Sondhani 120-day reminder cycle', () => {
  const active = getCooldownDaysRemaining('2026-01-01', '2026-02-15');
  assert.equal(active.daysRemaining, 75);
  assert.equal(active.nextEligibleDate, '2026-05-01');

  const cleared = getCooldownDaysRemaining('2026-01-01', '2026-05-01');
  assert.equal(cleared.daysRemaining, 0);
  assert.equal(cleared.nextEligibleDate, '2026-05-01');

  const noHistory = getCooldownDaysRemaining(undefined, '2026-05-01');
  assert.equal(noHistory.daysRemaining, 0);
  assert.equal(noHistory.nextEligibleDate, null);
});
