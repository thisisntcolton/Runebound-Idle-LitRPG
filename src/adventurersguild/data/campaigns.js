import { missingMerchant } from './missing-merchant.js';

export const campaigns = {
  ashmere: {
    title: 'The Silent Bell of Ashmere',
    description: 'A storm threatens the lower town. Recover the missing sluice key before midnight.',
    start: 'start',
    introduction: 'tutorial_tracks',
    timeout: 'late',
    hours: 12,
    timeExtensions: {lever: 2},
    requiredScenes: ['tutorial_wolf', 'gate', 'saved'],
    objective: 'Find the sluice key and open the floodgates.',
  },
  littlebranch: {
    title: 'Little Branch',
    description: 'Find Daiza before dawn. Based on Peter Carlson’s solo adventure.',
    start: 'lb1',
    timeout: 'lb53',
    hours: 12,
    objective: 'Find Daiza before dawn.',
  },
  missing_merchant: missingMerchant,
};

export const campaignOf = run => campaigns[run.contract || 'ashmere'];
export function deadline(run) {
  const campaign = campaignOf(run);
  if (!campaign.hours) return Infinity;
  return campaign.hours + Object.entries(campaign.timeExtensions || {})
    .reduce((extra, [flag, hours]) => extra + (run.flags[flag] ? hours : 0), 0);
}
