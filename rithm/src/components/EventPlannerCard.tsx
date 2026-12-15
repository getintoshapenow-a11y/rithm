import { useEffect, useMemo, useState } from 'react';
import {
  BookHeart,
  CalendarCheck2,
  CalendarHeart,
  Check,
  Compass,
  HeartHandshake,
  MessageSquareQuote,
  Sparkles,
} from 'lucide-react';
import type {
  AppVibe,
  ConnectionStylePreferences,
  CycleSettings,
  CycleSummary,
  DailyLog,
  EventPlanType,
  EventTimeWindow,
  PartnerLifeStage,
  PartnerPreferencesProfile,
  RelationshipMilestone,
  TimingFitTier,
} from '../types/cycle';
import { getConnectionStyleOption } from '../data/options';
import { formatReadableDate, toLocalDateString } from '../utils/cycleEngine';
import {
  EVENT_PLAN_TYPES,
  EVENT_TIME_WINDOWS,
  evaluateEventDate,
  getDefaultEventDate,
  getPlanTypeLabel,
  getTimeWindowLabel,
} from '../utils/eventPlanner';
import { getPhaseVisuals } from '../utils/phaseStyle';
import type { VibeTheme } from '../utils/vibeTheme';

interface EventPlannerCardProps {
  logs: DailyLog[];
  settings: CycleSettings;
  summary: CycleSummary;
  lifeStage: PartnerLifeStage;
  connectionStyles: ConnectionStylePreferences;
  preferencesProfile: PartnerPreferencesProfile;
  initialDate?: string | null;
  onConsumeInitialDate?: () => void;
  onSaveAsMilestone: (milestone: RelationshipMilestone) => void;
  onOpenFavoritesCheatsheet?: () => void;
  vibe: AppVibe;
  theme: VibeTheme;
}

export function EventPlannerCard({
  logs,
  settings,
  summary,
  lifeStage,
  connectionStyles,
  preferencesProfile,
  initialDate,
  onConsumeInitialDate,
  onSaveAsMilestone,
  onOpenFavoritesCheatsheet,
  vibe,
  theme,
}: EventPlannerCardProps) {
  const todayStr = toLocalDateString(new Date());

  const [selectedDate, setSelectedDate] = useState<string>(() =>
    initialDate || getDefaultEventDate(todayStr)
  );
  const [timeWindow, setTimeWindow] = useState<EventTimeWindow>('evening');
  const [planType, setPlanType] = useState<EventPlanType>('dinner_out');
  const [eventTitle, setEventTitle] = useState<string>('');
  const [justSavedSignature, setJustSavedSignature] = useState<string | null>(null);

  useEffect(() => {
    if (initialDate) {
      setSelectedDate(initialDate);
      onConsumeInitialDate?.();
    }
  }, [initialDate, onConsumeInitialDate]);

  const assessment = useMemo(
    () =>
      evaluateEventDate({
        targetDate: selectedDate || todayStr,
        timeWindow,
        planType,
        logs,
        settings,
        summary,
        lifeStage,
        connectionStyles,
        preferencesProfile,
        todayStr,
      }),
    [
      selectedDate,
      todayStr,
      timeWindow,
      planType,
      logs,
      settings,
      summary,
      lifeStage,
      connectionStyles,
      preferencesProfile,
    ]
  );

  const currentSignature = `${assessment.date}|${assessment.timeWindow}|${assessment.planType}|${eventTitle.trim()}`;
  const isRecentlySaved = justSavedSignature === currentSignature;

  const primaryStyleOpt = getConnectionStyleOption(connectionStyles.primary);
  const secondaryStyleOpt = connectionStyles.secondary
    ? getConnectionStyleOption(connectionStyles.secondary)
    : null;

  const fitBadgeClass = (tier: TimingFitTier): string => {
    if (tier === 'prime') {
      return theme.isDark
        ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200'
        : 'border-emerald-300 bg-emerald-50 text-emerald-900';
    }
    if (tier === 'adjustments') {
      return theme.isDark
        ? 'border-cyan-500/40 bg-cyan-950/50 text-cyan-200'
        : 'border-teal-300 bg-teal-50 text-teal-900';
    }
    return theme.isDark
      ? 'border-amber-500/40 bg-amber-950/50 text-amber-200'
      : 'border-amber-300 bg-amber-50 text-amber-900';
  };

  const phaseVisual = getPhaseVisuals(vibe, assessment.projectedPhase);

  const handleSaveMilestone = () => {
    const planLabel = getPlanTypeLabel(assessment.planType);
    const windowLabel = getTimeWindowLabel(assessment.timeWindow);
    const label = eventTitle.trim() || `${planLabel} (${windowLabel})`;

    const notesParts = [
      `${assessment.fitBadge} · ${windowLabel}`,
      `Venue & Pacing: ${assessment.playbook.pacingAndVenueTip}`,
      `How to Show Up (${primaryStyleOpt.shortLabel}${secondaryStyleOpt ? ` + ${secondaryStyleOpt.shortLabel}` : ''}): ${assessment.playbook.howToShowUpBest}`,
      `Opener: ${assessment.playbook.whatToSayBeforehand}`,
    ];

    onSaveAsMilestone({
      id: `ms-plan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      preset: 'Custom',
      label,
      date: assessment.date,
      repeatsAnnually: false,
      notes: notesParts.join(' | ').slice(0, 280),
      plannedOccurrenceYear: null,
      createdAt: new Date().toISOString(),
    });

    setJustSavedSignature(currentSignature);
  };

  return (
    <section
      aria-labelledby="event-planner-heading"
      className={`rounded-xl border p-5 sm:p-7 ${theme.cardClass}`}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className={`text-sm font-medium ${theme.mutedText}`}>
            Check a Date · Forward-Looking Timing Guide
          </p>
          <h2
            id="event-planner-heading"
            className={`mt-1 font-display text-xl font-bold tracking-tight sm:text-2xl ${theme.headingText}`}
          >
            Plan an Event or Date Night
          </h2>
          <p className={`mt-1 max-w-2xl text-sm leading-relaxed ${theme.bodyText}`}>
            Test an upcoming date, time window, and energy level against her projected rhythm, logged patterns, Connection Styles, and saved Likes &amp; Dislikes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenFavoritesCheatsheet && (
            <button
              type="button"
              onClick={onOpenFavoritesCheatsheet}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${theme.secondaryBtn}`}
            >
              <BookHeart className={`h-3.5 w-3.5 ${theme.accentText}`} aria-hidden="true" />
              <span>Her Favorites</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setSelectedDate(getDefaultEventDate(todayStr))}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${theme.secondaryBtn}`}
          >
            <CalendarCheck2 className={`h-3.5 w-3.5 ${theme.accentText}`} aria-hidden="true" />
            <span>Reset to Upcoming Weekend</span>
          </button>
        </div>
      </div>

      {/* Inputs */}
      <div className={`mt-5 space-y-5 border-t pt-5 ${theme.dividerClass}`}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="planner-date-input"
              className={`block text-sm font-semibold ${theme.headingText}`}
            >
              Date to check
            </label>
            <input
              id="planner-date-input"
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className={`mt-1.5 h-11 w-full rounded-lg border px-3.5 font-mono text-sm focus:outline-none tabular-nums ${theme.inputClass}`}
            />
          </div>

          <div>
            <label
              htmlFor="planner-title-input"
              className={`block text-sm font-semibold ${theme.headingText}`}
            >
              Event name{' '}
              <span className={`font-normal ${theme.mutedText}`}>(optional for saving)</span>
            </label>
            <input
              id="planner-title-input"
              type="text"
              maxLength={60}
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder="e.g., Friday Date Night, Friends Dinner, Day Trip"
              className={`mt-1.5 h-11 w-full rounded-lg border px-3.5 text-sm focus:outline-none ${theme.inputClass}`}
            />
          </div>
        </div>

        <div>
          <p className={`text-sm font-semibold ${theme.headingText}`}>Time Window</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {EVENT_TIME_WINDOWS.map((win) => {
              const active = timeWindow === win.id;
              return (
                <button
                  key={win.id}
                  type="button"
                  onClick={() => setTimeWindow(win.id)}
                  aria-pressed={active}
                  className={`min-h-[44px] rounded-lg border px-3 py-2 text-left transition-colors ${
                    active ? theme.activeChoice : theme.inactiveChoice
                  }`}
                >
                  <span className="block text-sm font-semibold leading-tight">
                    {win.label}
                  </span>
                  <span
                    className={`mt-0.5 block text-xs ${
                      active ? 'opacity-90' : theme.mutedText
                    }`}
                  >
                    {win.shortHint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className={`text-sm font-semibold ${theme.headingText}`}>
            Plan Type &amp; Energy
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {EVENT_PLAN_TYPES.map((plan) => {
              const active = planType === plan.id;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setPlanType(plan.id)}
                  aria-pressed={active}
                  className={`min-h-[42px] rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                    active ? theme.activeChoice : theme.inactiveChoice
                  }`}
                >
                  {plan.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Verdict & Cycle / Pattern Assessment */}
      <div className={`mt-6 rounded-xl border p-4 sm:p-5 ${theme.subCardClass}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center rounded-md border px-3 py-1 text-sm font-bold ${fitBadgeClass(
                assessment.fitTier
              )}`}
            >
              {assessment.fitBadge}
            </span>
            <span className={`font-mono text-sm font-semibold tabular-nums ${theme.headingText}`}>
              {formatReadableDate(assessment.date)}
            </span>
          </div>

          <div className="text-sm font-semibold tabular-nums">
            {lifeStage === 'standard' ? (
              <span className={phaseVisual.textClass}>
                {assessment.projectedPhase === 'Uncertain'
                  ? 'Cycle window pending calibration'
                  : `Projected ${assessment.projectedPhase}`}
                {assessment.projectedCycleDay !== null
                  ? ` · Est. Day ${assessment.projectedCycleDay}`
                  : ''}
              </span>
            ) : (
              <span className={theme.accentText}>
                {lifeStage === 'perimenopause'
                  ? 'Perimenopause · Sleep & comfort-first timing'
                  : 'Post-Menopause · Wellness pulse timing'}
              </span>
            )}
          </div>
        </div>

        <p className={`mt-3 text-[15px] leading-relaxed ${theme.headingText}`}>
          {assessment.verdictSummary}
        </p>
        <p className={`mt-1.5 text-sm leading-relaxed ${theme.mutedText}`}>
          {assessment.patternContextNote}
        </p>

        {/* Better Dates Within ±7 Days */}
        {assessment.betterDates.length > 0 && (
          <div className={`mt-4 border-t pt-4 ${theme.dividerClass}`}>
            <div className="flex items-center gap-1.5">
              <Sparkles className={`h-4 w-4 ${theme.accentText}`} aria-hidden="true" />
              <p className={`text-sm font-bold ${theme.headingText}`}>
                {assessment.fitTier === 'prime'
                  ? 'Other strong windows within ±7 days'
                  : 'Better-fit dates within ±7 days'}
              </p>
            </div>
            <p className={`mt-0.5 text-xs ${theme.mutedText}`}>
              Click any date below to switch the planner and preview its setup:
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {assessment.betterDates.map((alt) => (
                <button
                  key={alt.date}
                  type="button"
                  onClick={() => setSelectedDate(alt.date)}
                  className={`inline-flex min-h-[42px] flex-col items-start rounded-lg border px-3.5 py-2 text-left transition-colors ${theme.secondaryBtn}`}
                >
                  <span className={`font-mono text-sm font-bold tabular-nums ${theme.headingText}`}>
                    {formatReadableDate(alt.date)}
                  </span>
                  <span className={`text-xs ${theme.accentText}`}>
                    {alt.reason}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Tailored 3-Part "How to Handle the Event" Playbook */}
      <div className="mt-5 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className={`font-display text-base font-bold ${theme.headingText}`}>
            How to Handle This Event
          </h3>
          <p className={`text-xs font-medium ${theme.accentText}`}>
            Tailored to {primaryStyleOpt.label}
            {secondaryStyleOpt ? ` + ${secondaryStyleOpt.label}` : ''}
            {assessment.matchedLikes.length > 0 || assessment.matchedDislikes.length > 0
              ? ' & saved Likes/Dislikes'
              : ''}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div className={`rounded-lg border p-4 ${theme.subCardClass}`}>
            <div className="flex items-center gap-2">
              <Compass className={`h-4 w-4 shrink-0 ${theme.accentText}`} aria-hidden="true" />
              <p className={`text-sm font-bold ${theme.headingText}`}>
                Pacing &amp; Venue Tip
              </p>
            </div>
            <p className={`mt-2 text-sm leading-relaxed ${theme.bodyText}`}>
              {assessment.playbook.pacingAndVenueTip}
            </p>
          </div>

          <div className={`rounded-lg border p-4 ${theme.subCardClass}`}>
            <div className="flex items-center gap-2">
              <HeartHandshake className={`h-4 w-4 shrink-0 ${theme.accentText}`} aria-hidden="true" />
              <p className={`text-sm font-bold ${theme.headingText}`}>
                How to Show Up Best
              </p>
            </div>
            <p className={`mt-2 text-sm leading-relaxed ${theme.bodyText}`}>
              {assessment.playbook.howToShowUpBest}
            </p>
          </div>

          <div className={`rounded-lg border p-4 ${theme.subCardClass}`}>
            <div className="flex items-center gap-2">
              <MessageSquareQuote className={`h-4 w-4 shrink-0 ${theme.accentText}`} aria-hidden="true" />
              <p className={`text-sm font-bold ${theme.headingText}`}>
                What to Say Beforehand
              </p>
            </div>
            <p className={`mt-2 text-sm italic leading-relaxed ${theme.headingText}`}>
              {assessment.playbook.whatToSayBeforehand}
            </p>
          </div>
        </div>
      </div>

      {/* Footer: Disclaimer + Save as Milestone */}
      <div
        className={`mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between ${theme.dividerClass}`}
      >
        <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
          {assessment.disclaimer}
        </p>

        <button
          type="button"
          onClick={handleSaveMilestone}
          className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
            isRecentlySaved ? theme.secondaryBtn : theme.primaryBtn
          }`}
        >
          {isRecentlySaved ? (
            <>
              <Check className={`h-4 w-4 ${theme.accentText}`} aria-hidden="true" />
              <span>Saved to Milestones</span>
            </>
          ) : (
            <>
              <CalendarHeart className="h-4 w-4" aria-hidden="true" />
              <span>Save as Milestone</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}
