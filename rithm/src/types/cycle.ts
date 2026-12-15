export type AppView = 'log' | 'patterns' | 'guide' | 'milestones';

export type AppVibe = 'minimalist' | 'tactical' | 'quest';

export type PartnerLifeStage = 'standard' | 'perimenopause' | 'postmenopause';

export type ConnectionStyleId =
  | 'words'
  | 'acts'
  | 'time'
  | 'touch'
  | 'gifts';

export interface ConnectionStylePreferences {
  primary: ConnectionStyleId;
  secondary: ConnectionStyleId | null;
}

export type MilestonePreset =
  | 'Birthday'
  | 'Anniversary'
  | 'Day We Met'
  | 'First Date'
  | 'First Kiss'
  | 'Engagement / Wedding'
  | 'Custom';

export type PeriodStatus = 'yes' | 'no' | 'unsure';

export type MoodTone =
  | 'Warm & connected'
  | 'Upbeat & optimistic'
  | 'Playful & lighthearted'
  | 'Calm & centered'
  | 'Confident & energized'
  | 'Grateful / appreciative'
  | 'Anxious / tense'
  | 'Irritable'
  | 'Sensitive / teary'
  | 'Overwhelmed'
  | 'Flat / withdrawn'
  | 'Calm'
  | 'Energized'
  | 'Sensitive'
  | 'Low / Withdrawn'
  | 'Stressed'
  | 'Affectionate';

export type PhysicalCue =
  | 'High energy / rested'
  | 'Upbeat / playful'
  | 'Calm & grounded'
  | 'Affectionate / chatty'
  | 'Feeling strong / comfortable'
  | 'Focused / motivated'
  | 'Fatigue / Low energy'
  | 'Poor sleep'
  | 'Cravings'
  | 'Cramps / Headache / Bloating'
  | 'Lower social battery'
  | 'High stress / Work pressure'
  | 'Night sweats / Hot flashes'
  | 'Restless sleep'
  | 'Brain fog'
  | 'Sudden fatigue'
  | 'Temperature sensitivity';

export type PartnerResponseTag =
  | 'Patient & present'
  | 'Listened without fixing'
  | 'Helped with chores'
  | 'Affectionate & warm'
  | 'Calm & steady'
  | 'Planned a low-key night'
  | 'Gave space'
  | 'Checked in gently'
  | 'Handled logistics / errands'
  | 'Got impatient / snapped'
  | 'Distracted / on phone'
  | 'Tried to fix instead of listen'
  | 'Got defensive / shut down'
  | 'Forgot / dropped the ball'
  | 'Stressed / low bandwidth';

export type CyclePhase =
  | 'Menstrual'
  | 'Follicular'
  | 'Ovulation'
  | 'Late Luteal'
  | 'Uncertain';

export type CheckInSlot = 'morning' | 'afternoon' | 'evening';

export interface CheckInEntry {
  slot: CheckInSlot;
  moods: MoodTone[];
  cues: PhysicalCue[];
  partnerResponses: PartnerResponseTag[];
  note: string;
  likes?: string[];
  dislikes?: string[];
  updatedAt: string; // ISO timestamp
}

export interface DailyLog {
  date: string; // YYYY-MM-DD (local calendar date)
  periodStatus: PeriodStatus;
  manualCycleDay?: number;
  checkIns?: Partial<Record<CheckInSlot, CheckInEntry>>;
  moods: MoodTone[];
  cues: PhysicalCue[];
  partnerResponses: PartnerResponseTag[];
  note: string;
  likes?: string[];
  dislikes?: string[];
  updatedAt: string; // ISO timestamp
}

export type PreferencePolarity = 'like' | 'dislike';

export type FavoriteCategory =
  | 'foods'
  | 'drinks'
  | 'restaurants'
  | 'activities'
  | 'treats';

export interface PartnerPreferenceItem {
  id: string;
  text: string;
  polarity: PreferencePolarity;
  category?: FavoriteCategory;
  loggedPhase: CyclePhase | 'Wellness';
  loggedDate: string; // YYYY-MM-DD
  createdAt: string;
}

export interface PartnerPreferencesProfile {
  likes: PartnerPreferenceItem[];
  dislikes: PartnerPreferenceItem[];
}

export interface CycleSettings {
  averageCycleLength: number; // default 28 (21 - 42)
  typicalPeriodLength: number; // default 5 (2 - 8)
  manualAnchorDate?: string; // optional date if user knows cycle day directly
  manualAnchorCycleDay?: number;
}

export interface CycleStartInfo {
  startDate: string;
  lengthFromPrevious: number | null;
}

export interface ConfidenceAssessment {
  level: 'Low' | 'Building' | 'Moderate' | 'Higher';
  cyclesLogged: number;
  daysLogged: number;
  observedAverageLength: number | null;
  effectiveCycleLength: number;
  summary: string;
}

export interface DayCycleEstimate {
  date: string;
  cycleDay: number | null;
  phase: CyclePhase;
  isPredictedPeriod: boolean;
  isLoggedPeriod: boolean;
  daysUntilNextPeriod: number | null;
}

export interface RecurringPatternItem {
  label: string;
  category: 'mood' | 'cue';
  prePeriodCount: number;
  prePeriodTotalDays: number;
  prePeriodRate: number; // 0 to 1
  overallRate: number; // 0 to 1
  windowsAppeared: number;
  totalPrePeriodWindows: number;
}

export interface TimeOfDayInsight {
  id: string;
  headline: string;
  detail: string;
  focusSlot: CheckInSlot;
  phaseContext: CyclePhase | 'All Windows';
  sampleCount: number;
}

export interface SlotBreakdown {
  slot: CheckInSlot;
  label: string;
  totalCheckIns: number;
  topMoods: Array<{ label: MoodTone; count: number }>;
  topCues: Array<{ label: PhysicalCue; count: number }>;
}

export interface SymptomClusterItem {
  id: string;
  title: string;
  summary: string;
  matchCount: number;
  totalDaysConsidered: number;
  rate: number; // 0 to 1
}

export interface CycleSummary {
  cycleStarts: CycleStartInfo[];
  confidence: ConfidenceAssessment;
  nextPeriodStart: string | null;
  nextPeriodWindowEnd: string | null;
  currentEstimate: DayCycleEstimate;
  prePeriodPatterns: RecurringPatternItem[];
  symptomClusters: SymptomClusterItem[];
  timeOfDayInsights: TimeOfDayInsight[];
  slotBreakdowns: SlotBreakdown[];
  multiSlotDaysCount: number;
  overallMoodCounts: Array<{ label: MoodTone; count: number }>;
  overallCueCounts: Array<{ label: PhysicalCue; count: number }>;
  topUpliftingMoods: Array<{ label: MoodTone; count: number }>;
  topSensitiveMoods: Array<{ label: MoodTone; count: number }>;
  upliftingMoodDaysCount: number;
  sensitiveMoodDaysCount: number;
  topPositiveCues: Array<{ label: PhysicalCue; count: number }>;
  topSensitiveCues: Array<{ label: PhysicalCue; count: number }>;
  positiveDaysCount: number;
  sensitiveDaysCount: number;
  helpfulResponsesInLateLuteal: Array<{ label: PartnerResponseTag; count: number }>;
  overallHelpfulResponses: Array<{ label: PartnerResponseTag; count: number }>;
  overallOffTrackResponses: Array<{ label: PartnerResponseTag; count: number }>;
  offTrackDaysCount: number;
  repairRecoveryCount: number;
}

export interface ThoughtfulGesture {
  title: string;
  detail: string;
}

export interface PhasePlaybookContent {
  phase: CyclePhase;
  windowSummary: string;
  overview: string;
  thoughtfulGestures: ThoughtfulGesture[];
  practicalSupport: string[];
  checkInPrompts: string[];
  whatToAvoid: string[];
}

export interface MilestoneBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressLabel: string;
}

export interface HabitStats {
  forgivingStreakDays: number;
  graceUsedInStreak: boolean;
  totalDaysLogged: number;
  multiSlotDaysCount: number;
  totalSupportActions: number;
  plannedMilestonesCount: number;
  supportXp: number;
  level: number;
  levelTitle: string;
  xpInCurrentLevel: number;
  xpPerLevel: number;
  milestones: MilestoneBadge[];
}

export interface RelationshipMilestone {
  id: string;
  preset: MilestonePreset;
  label: string;
  date: string; // YYYY-MM-DD
  repeatsAnnually: boolean;
  notes: string;
  plannedOccurrenceYear: number | null;
  createdAt: string;
}

export interface EnrichedMilestone {
  milestone: RelationshipMilestone;
  nextOccurrenceDate: string;
  nextOccurrenceYear: number;
  daysUntil: number;
  celebratingLabel: string;
  predictedPhase: CyclePhase;
  predictedCycleDay: number | null;
  planningStatusLabel: string;
  urgencyTier: 'today' | 'soon' | 'upcoming' | 'early' | 'later';
  isPlanned: boolean;
  cycleTipTitle: string;
  cycleTipDetail: string;
  cycleTipIdeas: string[];
  styleMatchLabel?: string;
  preferenceNote?: string;
}

export interface ReminderSettings {
  notificationsEnabled: boolean;
  discreetMode: boolean;
  morningTime: string; // HH:MM
  afternoonTime: string; // HH:MM
  eveningTime: string; // HH:MM
  milestoneShiftTime: string; // HH:MM
}

export type NudgeTriggerType = 'milestone' | 'phase_shift' | 'unlogged_slot';

export interface InAppNudge {
  id: string;
  type: NudgeTriggerType;
  kicker: string;
  title: string;
  body: string;
  detailNote?: string;
  targetSlot?: CheckInSlot;
  milestoneId?: string;
  predictedPhase?: CyclePhase;
}

export interface LoveNoteState {
  lastLoveNoteDate: string | null;
  nextLoveNoteTargetDate: string;
  givenCount: number;
  recentDates: string[];
}

export interface LoveNoteSuggestion {
  id: string;
  topic: string;
  angleLabel: string;
  wording: string;
  deliveryTip: string;
  contextReason: string;
}

export type EventTimeWindow = 'morning' | 'afternoon' | 'evening' | 'fullday';

export type EventPlanType =
  | 'cozy_in'
  | 'dinner_out'
  | 'social_group'
  | 'active_outdoors'
  | 'milestone_surprise';

export type TimingFitTier = 'prime' | 'adjustments' | 'low_bandwidth';

export interface AlternativeDateSuggestion {
  date: string;
  phase: CyclePhase;
  cycleDay: number | null;
  fitTier: TimingFitTier;
  fitBadge: string;
  reason: string;
}

export interface EventDateAssessment {
  date: string;
  timeWindow: EventTimeWindow;
  planType: EventPlanType;
  projectedPhase: CyclePhase;
  projectedCycleDay: number | null;
  fitTier: TimingFitTier;
  fitBadge: string;
  verdictSummary: string;
  patternContextNote: string;
  betterDates: AlternativeDateSuggestion[];
  playbook: {
    pacingAndVenueTip: string;
    howToShowUpBest: string;
    whatToSayBeforehand: string;
  };
  matchedLikes: string[];
  matchedDislikes: string[];
  disclaimer: string;
}

