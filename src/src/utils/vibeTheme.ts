import type { AppVibe } from '../types/cycle';

export interface VibeTheme {
  id: AppVibe;
  name: string;
  tagline: string;
  isDark: boolean;
  pageBg: string;
  headerBg: string;
  mobileNavBg: string;
  footerBg: string;
  cardClass: string;
  subCardClass: string;
  dividerClass: string;
  divideListClass: string;
  headingText: string;
  bodyText: string;
  mutedText: string;
  accentText: string;
  accentBgSoft: string;
  accentBorderSoft: string;
  primaryBtn: string;
  secondaryBtn: string;
  activeChoice: string;
  inactiveChoice: string;
  activePeriodYes: string;
  inputClass: string;
  progressTrack: string;
  progressFill: string;
  navActiveText: string;
  navInactiveText: string;
  navActiveBar: string;
  ringOffset: string;
  // Theme-specific framing copy (keeps her moods/symptoms respectful in all modes)
  copy: {
    logKicker: string;
    logTitleToday: string;
    showedUpTitle: string;
    showedUpHint: string;
    contextCardTitle: string;
    patternsKicker: string;
    patternsTitle: string;
    confidenceLabel: string;
    guideKicker: string;
    guideTitle: string;
    gesturesTitle: string;
    practicalTitle: string;
    promptsTitle: string;
    avoidTitle: string;
  };
}

export const VIBE_THEMES: Record<AppVibe, VibeTheme> = {
  minimalist: {
    id: 'minimalist',
    name: 'Minimalist',
    tagline: 'Calm editorial · Clean neutral clarity',
    isDark: false,
    pageBg: 'bg-[#F4F6F9] text-slate-900',
    headerBg: 'border-slate-200 bg-white/95',
    mobileNavBg: 'border-slate-200 bg-white/95',
    footerBg: 'border-slate-200 bg-white/70 text-slate-600',
    cardClass: 'border-slate-200 bg-white shadow-xs',
    subCardClass: 'border-slate-200 bg-slate-50',
    dividerClass: 'border-slate-200',
    divideListClass: 'divide-slate-200',
    headingText: 'text-slate-900',
    bodyText: 'text-slate-800',
    mutedText: 'text-slate-600',
    accentText: 'text-teal-800',
    accentBgSoft: 'bg-teal-50/80',
    accentBorderSoft: 'border-teal-300',
    primaryBtn: 'bg-teal-700 hover:bg-teal-800 text-white focus-visible:ring-teal-600',
    secondaryBtn:
      'border-slate-300 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50',
    activeChoice: 'border-teal-700 bg-teal-50 text-teal-950',
    inactiveChoice:
      'border-slate-300 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50',
    activePeriodYes: 'border-rose-600 bg-rose-50 text-rose-950',
    inputClass:
      'border-slate-300 bg-white text-slate-900 placeholder:text-slate-500 focus:border-teal-700',
    progressTrack: 'bg-slate-200',
    progressFill: 'bg-indigo-600',
    navActiveText: 'text-slate-900',
    navInactiveText: 'text-slate-600 hover:text-slate-900',
    navActiveBar: 'bg-teal-700',
    ringOffset: 'ring-offset-white',
    copy: {
      logKicker: 'Quick Daily Check-In',
      logTitleToday: "Today's Observation",
      showedUpTitle: 'How I Showed Up',
      showedUpHint:
        'Track what actually felt supportive so you notice what works best for her.',
      contextCardTitle: 'Current Context',
      patternsKicker: 'Patterns & Outlook',
      patternsTitle: 'Cycle Timeline & Recurring Signals',
      confidenceLabel: 'Pattern Confidence',
      guideKicker: 'Thoughtful Response Playbook',
      guideTitle: 'What to Do & Say Without Stereotypes',
      gesturesTitle: 'Thoughtful Gestures & Small Acts',
      practicalTitle: 'Practical Support Ideas',
      promptsTitle: 'What to Say & Check-In Prompts',
      avoidTitle: 'What to Avoid',
    },
  },
  tactical: {
    id: 'tactical',
    name: 'Tactical Co-Pilot',
    tagline: 'Dark slate telemetry · Cycle Radar & plays',
    isDark: true,
    pageBg: 'bg-[#0B1120] text-slate-100',
    headerBg: 'border-slate-800 bg-[#0F172A]/95',
    mobileNavBg: 'border-slate-800 bg-[#0F172A]/95',
    footerBg: 'border-slate-800 bg-[#0F172A]/80 text-slate-300',
    cardClass: 'border-slate-700/80 bg-[#131C2E] shadow-none',
    subCardClass: 'border-slate-700 bg-slate-900/70',
    dividerClass: 'border-slate-800',
    divideListClass: 'divide-slate-800',
    headingText: 'text-white',
    bodyText: 'text-slate-200',
    mutedText: 'text-slate-300',
    accentText: 'text-cyan-300',
    accentBgSoft: 'bg-cyan-950/50',
    accentBorderSoft: 'border-cyan-700/70',
    primaryBtn:
      'bg-cyan-400 hover:bg-cyan-300 text-slate-950 focus-visible:ring-cyan-300',
    secondaryBtn:
      'border-slate-700 bg-slate-900/80 text-slate-100 hover:border-slate-500 hover:bg-slate-800',
    activeChoice: 'border-cyan-400 bg-cyan-950/60 text-cyan-50',
    inactiveChoice:
      'border-slate-700 bg-slate-900/70 text-slate-100 hover:border-slate-500 hover:bg-slate-800/80',
    activePeriodYes: 'border-rose-400 bg-rose-950/60 text-rose-100',
    inputClass:
      'border-slate-700 bg-slate-900/80 text-white placeholder:text-slate-400 focus:border-cyan-400',
    progressTrack: 'bg-slate-800',
    progressFill: 'bg-cyan-400',
    navActiveText: 'text-white',
    navInactiveText: 'text-slate-300 hover:text-white',
    navActiveBar: 'bg-cyan-400',
    ringOffset: 'ring-offset-[#131C2E]',
    copy: {
      logKicker: 'Daily Telemetry Check-In',
      logTitleToday: "Today's Field Log",
      showedUpTitle: 'How I Showed Up (Support Plays)',
      showedUpHint:
        'Log the support actions you took today to calibrate what works best in this window.',
      contextCardTitle: 'Cycle Radar',
      patternsKicker: 'Cycle Radar & Telemetry',
      patternsTitle: 'Cycle Radar & Recurring Signals',
      confidenceLabel: 'Calibration Progress',
      guideKicker: 'Daily Support Plays',
      guideTitle: 'Daily Support Plays & Check-In Cues',
      gesturesTitle: 'High-Signal Support Gestures',
      practicalTitle: 'Tactical Support Plays',
      promptsTitle: 'Low-Friction Check-In Lines',
      avoidTitle: 'Friction Risks to Avoid',
    },
  },
  quest: {
    id: 'quest',
    name: 'Quest & Streak',
    tagline: 'Habit builder · Forgiving streaks & Support XP',
    isDark: false,
    pageBg: 'bg-[#FAF7F2] text-stone-900',
    headerBg: 'border-stone-200 bg-white/95',
    mobileNavBg: 'border-stone-200 bg-white/95',
    footerBg: 'border-stone-200 bg-white/75 text-stone-700',
    cardClass: 'border-stone-200 bg-white shadow-xs',
    subCardClass: 'border-stone-200 bg-stone-50',
    dividerClass: 'border-stone-200',
    divideListClass: 'divide-stone-200',
    headingText: 'text-stone-900',
    bodyText: 'text-stone-800',
    mutedText: 'text-stone-600',
    accentText: 'text-emerald-800',
    accentBgSoft: 'bg-emerald-50/90',
    accentBorderSoft: 'border-emerald-300',
    primaryBtn:
      'bg-emerald-700 hover:bg-emerald-800 text-white focus-visible:ring-emerald-600',
    secondaryBtn:
      'border-stone-300 bg-white text-stone-900 hover:border-stone-400 hover:bg-stone-50',
    activeChoice: 'border-emerald-700 bg-emerald-50 text-emerald-950',
    inactiveChoice:
      'border-stone-300 bg-white text-stone-900 hover:border-stone-400 hover:bg-stone-50',
    activePeriodYes: 'border-rose-600 bg-rose-50 text-rose-950',
    inputClass:
      'border-stone-300 bg-white text-stone-900 placeholder:text-stone-500 focus:border-emerald-700',
    progressTrack: 'bg-stone-200',
    progressFill: 'bg-emerald-600',
    navActiveText: 'text-stone-900',
    navInactiveText: 'text-stone-600 hover:text-stone-900',
    navActiveBar: 'bg-emerald-700',
    ringOffset: 'ring-offset-white',
    copy: {
      logKicker: 'Daily Consistency Check-In (+15 XP)',
      logTitleToday: "Today's Check-In",
      showedUpTitle: 'How I Showed Up (+10 XP each)',
      showedUpHint:
        'Earn Support XP for your own consistency and care—never for her moods.',
      contextCardTitle: 'Current Window',
      patternsKicker: 'Milestones & Cycle Insights',
      patternsTitle: 'Cycle Milestones & Recurring Patterns',
      confidenceLabel: 'Cycle Calibration',
      guideKicker: 'Daily Support Quests',
      guideTitle: 'Thoughtful Support Plays & Ideas',
      gesturesTitle: 'Bonus Care Actions',
      practicalTitle: 'Practical Support Ideas',
      promptsTitle: 'What to Say & Check-In Prompts',
      avoidTitle: 'Pitfalls to Avoid',
    },
  },
};
