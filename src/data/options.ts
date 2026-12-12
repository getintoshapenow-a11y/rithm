import type {
  MoodTone,
  PartnerLifeStage,
  PartnerResponseTag,
  PhysicalCue,
} from '../types/cycle';

export interface OptionItem<T extends string> {
  value: T;
  displayLabel?: string;
  shortHint: string;
}

export const LIFE_STAGE_OPTIONS: Array<{
  id: PartnerLifeStage;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'standard',
    label: 'Standard Cycle',
    shortLabel: 'Standard',
    description: 'Calendar + symptom phase predictions & pre-period pattern tracking.',
  },
  {
    id: 'perimenopause',
    label: 'Perimenopause / Irregular Cycles',
    shortLabel: 'Perimenopause',
    description:
      'Prioritizes sleep disruption, hot flashes, brain fog, and symptom clusters over rigid day counts.',
  },
  {
    id: 'postmenopause',
    label: 'Post-Menopause / Wellness & Milestones',
    shortLabel: 'Post-Menopause',
    description:
      'Hides period & phase countdowns to focus on daily pulse check-ins, support plays, and milestones.',
  },
];

export const MOOD_OPTIONS: OptionItem<MoodTone>[] = [
  { value: 'Calm', shortHint: 'Steady, even-keeled' },
  { value: 'Energized', shortHint: 'Upbeat, motivated' },
  { value: 'Affectionate', shortHint: 'Warm, connected' },
  { value: 'Sensitive', shortHint: 'More easily moved or hurt' },
  { value: 'Stressed', shortHint: 'Pressured, stretched thin' },
  { value: 'Irritable', shortHint: 'Short fuse, overstimulated' },
  { value: 'Low / Withdrawn', shortHint: 'Quiet, needing solitude' },
];

export const PHYSICAL_CUE_OPTIONS: OptionItem<PhysicalCue>[] = [
  { value: 'Fatigue / Low energy', shortHint: 'Heavy or drained' },
  { value: 'Poor sleep', shortHint: 'Restless or short night' },
  { value: 'Cramps / Headache / Bloating', shortHint: 'Physical discomfort' },
  { value: 'Cravings', shortHint: 'Specific appetite shifts' },
  { value: 'Lower social battery', shortHint: 'Preferring quiet over plans' },
  { value: 'High stress / Work pressure', shortHint: 'External life load' },
];

export const PERIMENOPAUSE_CUE_OPTIONS: OptionItem<PhysicalCue>[] = [
  { value: 'Night sweats / Hot flashes', shortHint: 'Sudden heat surges or waking warm' },
  { value: 'Restless sleep', shortHint: '3 AM waking or light, broken rest' },
  { value: 'Brain fog', shortHint: 'Mental fatigue or forgetfulness' },
  { value: 'Sudden fatigue', shortHint: 'Abrupt afternoon or evening energy drop' },
  { value: 'Temperature sensitivity', shortHint: 'Room feels too warm or chills' },
  { value: 'Lower social battery', shortHint: 'Preferring quiet over plans' },
  { value: 'High stress / Work pressure', shortHint: 'External life load' },
];

export const POSTMENOPAUSE_CUE_OPTIONS: OptionItem<PhysicalCue>[] = [
  { value: 'Restless sleep', shortHint: 'Interrupted or lighter sleep' },
  { value: 'Sudden fatigue', shortHint: 'Midday or evening energy dip' },
  { value: 'Brain fog', shortHint: 'Mental overload or scattered focus' },
  { value: 'Temperature sensitivity', shortHint: 'Warm flashes or sensitivity to room temp' },
  { value: 'Lower social battery', shortHint: 'Preferring quiet over plans' },
  { value: 'High stress / Work pressure', shortHint: 'External life load' },
];

export function getCueOptionsForStage(
  stage: PartnerLifeStage
): OptionItem<PhysicalCue>[] {
  if (stage === 'perimenopause') return PERIMENOPAUSE_CUE_OPTIONS;
  if (stage === 'postmenopause') return POSTMENOPAUSE_CUE_OPTIONS;
  return PHYSICAL_CUE_OPTIONS;
}

export const PARTNER_RESPONSE_OPTIONS: OptionItem<PartnerResponseTag>[] = [
  { value: 'Listened without fixing', shortHint: 'Validated without problem-solving' },
  { value: 'Helped with chores', displayLabel: 'Handled dinner / chores', shortHint: 'Took friction off her plate' },
  { value: 'Planned a low-key night', displayLabel: 'Planned a low-key evening', shortHint: 'Kept the night calm and easy' },
  { value: 'Gave space', shortHint: 'Respected quiet time' },
  { value: 'Checked in gently', shortHint: 'Asked what felt helpful' },
  { value: 'Handled logistics / errands', shortHint: 'Covered groceries or errands' },
];
