import type {
  ConnectionStyleId,
  ConnectionStylePreferences,
  MoodTone,
  PartnerLifeStage,
  PartnerResponseTag,
  PhysicalCue,
} from '../types/cycle';

export interface OptionItem<T extends string> {
  value: T;
  displayLabel?: string;
  shortHint: string;
  polarity?: 'positive' | 'sensitive';
}

export interface ConnectionStyleOption {
  id: ConnectionStyleId;
  label: string;
  shortLabel: string;
  description: string;
  sensitivityNote?: string;
}

export const DEFAULT_CONNECTION_STYLES: ConnectionStylePreferences = {
  primary: 'words',
  secondary: null,
};

export const CONNECTION_STYLE_OPTIONS: ConnectionStyleOption[] = [
  {
    id: 'words',
    label: 'Words of Affirmation',
    shortLabel: 'Words',
    description: 'Spoken appreciation, encouraging texts, two-line notes',
  },
  {
    id: 'acts',
    label: 'Acts of Service',
    shortLabel: 'Acts of Service',
    description: 'Taking chores, errands, or logistics off her plate unprompted',
  },
  {
    id: 'time',
    label: 'Quality Time',
    shortLabel: 'Quality Time',
    description: 'Undivided, phone-free attention, walks, and shared presence',
  },
  {
    id: 'touch',
    label: 'Physical Touch',
    shortLabel: 'Physical Touch',
    description: 'Warm hugs, holding hands, back rubs, reassuring closeness',
    sensitivityNote:
      'On low-energy, warm, or overstimulated days, check in softly first and offer gentle, zero-pressure touch.',
  },
  {
    id: 'gifts',
    label: 'Thoughtful Gifts',
    shortLabel: 'Thoughtful Gifts',
    description: 'Small meaningful tokens, favorite treats, and planned surprises',
  },
];

export function getConnectionStyleOption(
  id: ConnectionStyleId
): ConnectionStyleOption {
  return (
    CONNECTION_STYLE_OPTIONS.find((item) => item.id === id) ??
    CONNECTION_STYLE_OPTIONS[0]
  );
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

export const UPLIFTING_MOOD_OPTIONS: OptionItem<MoodTone>[] = [
  {
    value: 'Warm & connected',
    shortHint: 'Affectionate, close, open',
    polarity: 'positive',
  },
  {
    value: 'Upbeat & optimistic',
    shortHint: 'Bright outlook, hopeful',
    polarity: 'positive',
  },
  {
    value: 'Playful & lighthearted',
    shortHint: 'Bantering, laughing easily',
    polarity: 'positive',
  },
  {
    value: 'Calm & centered',
    shortHint: 'Steady, peaceful, grounded',
    polarity: 'positive',
  },
  {
    value: 'Confident & energized',
    shortHint: 'Vibrant, motivated, strong',
    polarity: 'positive',
  },
  {
    value: 'Grateful / appreciative',
    shortHint: 'Warm, thankful, expressive',
    polarity: 'positive',
  },
];

export const SENSITIVE_MOOD_OPTIONS: OptionItem<MoodTone>[] = [
  {
    value: 'Anxious / tense',
    shortHint: 'Pressured, on edge, worried',
    polarity: 'sensitive',
  },
  {
    value: 'Irritable',
    shortHint: 'Short fuse, overstimulated',
    polarity: 'sensitive',
  },
  {
    value: 'Sensitive / teary',
    shortHint: 'More easily moved or hurt',
    polarity: 'sensitive',
  },
  {
    value: 'Overwhelmed',
    shortHint: 'Overloaded, too much at once',
    polarity: 'sensitive',
  },
  {
    value: 'Flat / withdrawn',
    shortHint: 'Quiet, low spark, needing space',
    polarity: 'sensitive',
  },
];

export const MOOD_OPTIONS: OptionItem<MoodTone>[] = [
  ...UPLIFTING_MOOD_OPTIONS,
  ...SENSITIVE_MOOD_OPTIONS,
];

export function getGroupedMoodOptions(): {
  uplifting: OptionItem<MoodTone>[];
  sensitive: OptionItem<MoodTone>[];
} {
  return {
    uplifting: UPLIFTING_MOOD_OPTIONS,
    sensitive: SENSITIVE_MOOD_OPTIONS,
  };
}

const UPLIFTING_MOOD_VALUES = new Set<MoodTone>([
  ...UPLIFTING_MOOD_OPTIONS.map((item) => item.value),
  'Calm',
  'Energized',
  'Affectionate',
]);

const SENSITIVE_MOOD_VALUES = new Set<MoodTone>([
  ...SENSITIVE_MOOD_OPTIONS.map((item) => item.value),
  'Sensitive',
  'Low / Withdrawn',
  'Stressed',
]);

export function isPositiveMood(mood: MoodTone): boolean {
  return UPLIFTING_MOOD_VALUES.has(mood);
}

export function isSensitiveMood(mood: MoodTone): boolean {
  return SENSITIVE_MOOD_VALUES.has(mood);
}

const LEGACY_MOOD_MAP: Record<string, MoodTone> = {
  Calm: 'Calm & centered',
  Energized: 'Confident & energized',
  Affectionate: 'Warm & connected',
  Sensitive: 'Sensitive / teary',
  Stressed: 'Anxious / tense',
  'Low / Withdrawn': 'Flat / withdrawn',
};

const CANONICAL_MOOD_SET = new Set<MoodTone>(
  MOOD_OPTIONS.map((item) => item.value)
);

export function normalizeMoodTone(raw: unknown): MoodTone | null {
  if (typeof raw !== 'string') return null;
  if (CANONICAL_MOOD_SET.has(raw as MoodTone)) {
    return raw as MoodTone;
  }
  if (raw in LEGACY_MOOD_MAP) {
    return LEGACY_MOOD_MAP[raw];
  }
  return null;
}

export const POSITIVE_CUE_OPTIONS: OptionItem<PhysicalCue>[] = [
  {
    value: 'High energy / rested',
    shortHint: 'Woke refreshed, strong stamina',
    polarity: 'positive',
  },
  {
    value: 'Upbeat / playful',
    shortHint: 'Lighthearted, joking, bright mood',
    polarity: 'positive',
  },
  {
    value: 'Calm & grounded',
    shortHint: 'Steady, relaxed, unbothered',
    polarity: 'positive',
  },
  {
    value: 'Affectionate / chatty',
    shortHint: 'Warm, expressive, eager to connect',
    polarity: 'positive',
  },
  {
    value: 'Feeling strong / comfortable',
    shortHint: 'Physically at ease, active',
    polarity: 'positive',
  },
  {
    value: 'Focused / motivated',
    shortHint: 'Clear-headed, locked in, proactive',
    polarity: 'positive',
  },
];

export const POSITIVE_CUE_VALUES = new Set<PhysicalCue>(
  POSITIVE_CUE_OPTIONS.map((item) => item.value)
);

export function isPositiveCue(cue: PhysicalCue): boolean {
  return POSITIVE_CUE_VALUES.has(cue);
}

export const PHYSICAL_CUE_OPTIONS: OptionItem<PhysicalCue>[] = [
  { value: 'Fatigue / Low energy', shortHint: 'Heavy or drained', polarity: 'sensitive' },
  { value: 'Poor sleep', shortHint: 'Restless or short night', polarity: 'sensitive' },
  { value: 'Cramps / Headache / Bloating', shortHint: 'Physical discomfort', polarity: 'sensitive' },
  { value: 'Cravings', shortHint: 'Specific appetite shifts', polarity: 'sensitive' },
  { value: 'Lower social battery', shortHint: 'Preferring quiet over plans', polarity: 'sensitive' },
  { value: 'High stress / Work pressure', shortHint: 'External life load', polarity: 'sensitive' },
];

export const PERIMENOPAUSE_CUE_OPTIONS: OptionItem<PhysicalCue>[] = [
  { value: 'Night sweats / Hot flashes', shortHint: 'Sudden heat surges or waking warm', polarity: 'sensitive' },
  { value: 'Restless sleep', shortHint: '3 AM waking or light, broken rest', polarity: 'sensitive' },
  { value: 'Brain fog', shortHint: 'Mental fatigue or forgetfulness', polarity: 'sensitive' },
  { value: 'Sudden fatigue', shortHint: 'Abrupt afternoon or evening energy drop', polarity: 'sensitive' },
  { value: 'Temperature sensitivity', shortHint: 'Room feels too warm or chills', polarity: 'sensitive' },
  { value: 'Lower social battery', shortHint: 'Preferring quiet over plans', polarity: 'sensitive' },
  { value: 'High stress / Work pressure', shortHint: 'External life load', polarity: 'sensitive' },
];

export const POSTMENOPAUSE_CUE_OPTIONS: OptionItem<PhysicalCue>[] = [
  { value: 'Restless sleep', shortHint: 'Interrupted or lighter sleep', polarity: 'sensitive' },
  { value: 'Sudden fatigue', shortHint: 'Midday or evening energy dip', polarity: 'sensitive' },
  { value: 'Brain fog', shortHint: 'Mental overload or scattered focus', polarity: 'sensitive' },
  { value: 'Temperature sensitivity', shortHint: 'Warm flashes or sensitivity to room temp', polarity: 'sensitive' },
  { value: 'Lower social battery', shortHint: 'Preferring quiet over plans', polarity: 'sensitive' },
  { value: 'High stress / Work pressure', shortHint: 'External life load', polarity: 'sensitive' },
];

export function getGroupedCueOptionsForStage(stage: PartnerLifeStage): {
  positive: OptionItem<PhysicalCue>[];
  sensitive: OptionItem<PhysicalCue>[];
} {
  const sensitive =
    stage === 'perimenopause'
      ? PERIMENOPAUSE_CUE_OPTIONS
      : stage === 'postmenopause'
        ? POSTMENOPAUSE_CUE_OPTIONS
        : PHYSICAL_CUE_OPTIONS;
  return {
    positive: POSITIVE_CUE_OPTIONS,
    sensitive,
  };
}

export function getCueOptionsForStage(
  stage: PartnerLifeStage
): OptionItem<PhysicalCue>[] {
  const { positive, sensitive } = getGroupedCueOptionsForStage(stage);
  return [...positive, ...sensitive];
}

export const GROUNDED_RESPONSE_OPTIONS: OptionItem<PartnerResponseTag>[] = [
  {
    value: 'Patient & present',
    shortHint: 'Unhurried tone, attentive presence',
    polarity: 'positive',
  },
  {
    value: 'Listened without fixing',
    shortHint: 'Validated without problem-solving',
    polarity: 'positive',
  },
  {
    value: 'Helped with chores',
    displayLabel: 'Helped unprompted',
    shortHint: 'Took dinner or chores off her plate',
    polarity: 'positive',
  },
  {
    value: 'Affectionate & warm',
    shortHint: 'Warm hug, gentle touch, or kind words',
    polarity: 'positive',
  },
  {
    value: 'Calm & steady',
    shortHint: 'Kept composure even when tension rose',
    polarity: 'positive',
  },
  {
    value: 'Planned a low-key night',
    displayLabel: 'Planned a low-key evening',
    shortHint: 'Kept the night calm and easy',
    polarity: 'positive',
  },
  {
    value: 'Gave space',
    shortHint: 'Respected quiet breathing room',
    polarity: 'positive',
  },
  {
    value: 'Checked in gently',
    shortHint: 'Asked what felt helpful',
    polarity: 'positive',
  },
  {
    value: 'Handled logistics / errands',
    shortHint: 'Covered groceries or errands',
    polarity: 'positive',
  },
];

export const OFF_TRACK_RESPONSE_OPTIONS: OptionItem<PartnerResponseTag>[] = [
  {
    value: 'Got impatient / snapped',
    shortHint: 'Short fuse, sharp tone, or rushed reaction',
    polarity: 'sensitive',
  },
  {
    value: 'Distracted / on phone',
    shortHint: 'Half-listening while scrolling or multitasking',
    polarity: 'sensitive',
  },
  {
    value: 'Tried to fix instead of listen',
    shortHint: 'Jumped into unsolicited advice or lecturing',
    polarity: 'sensitive',
  },
  {
    value: 'Got defensive / shut down',
    shortHint: 'Pulled back, walled off, or argued reflexively',
    polarity: 'sensitive',
  },
  {
    value: 'Forgot / dropped the ball',
    shortHint: 'Missed a commitment, errand, or reminder',
    polarity: 'sensitive',
  },
  {
    value: 'Stressed / low bandwidth',
    shortHint: 'Let outside pressure spill into how you showed up',
    polarity: 'sensitive',
  },
];

export const PARTNER_RESPONSE_OPTIONS: OptionItem<PartnerResponseTag>[] = [
  ...GROUNDED_RESPONSE_OPTIONS,
  ...OFF_TRACK_RESPONSE_OPTIONS,
];

const OFF_TRACK_RESPONSE_SET = new Set<PartnerResponseTag>(
  OFF_TRACK_RESPONSE_OPTIONS.map((item) => item.value)
);

export function isOffTrackResponse(tag: PartnerResponseTag): boolean {
  return OFF_TRACK_RESPONSE_SET.has(tag);
}

export function isGroundedResponse(tag: PartnerResponseTag): boolean {
  return !OFF_TRACK_RESPONSE_SET.has(tag);
}

export function getGroupedPartnerResponseOptions(): {
  grounded: OptionItem<PartnerResponseTag>[];
  offTrack: OptionItem<PartnerResponseTag>[];
} {
  return {
    grounded: GROUNDED_RESPONSE_OPTIONS,
    offTrack: OFF_TRACK_RESPONSE_OPTIONS,
  };
}

