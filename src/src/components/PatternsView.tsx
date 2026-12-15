import { useMemo, useState } from 'react';
import {
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Database,
  Edit3,
  Info,
  Moon,
  Sun,
  Sunrise,
} from 'lucide-react';
import type {
  AppVibe,
  CyclePhase,
  CycleSettings,
  CycleSummary,
  DailyLog,
  PartnerLifeStage,
} from '../types/cycle';
import {
  addDays,
  CHECK_IN_SLOTS,
  estimateDayCycle,
  formatMonthYear,
  formatReadableDate,
  getDayCheckIns,
  getOrderedLoggedSlots,
  toLocalDateString,
} from '../utils/cycleEngine';
import {
  isOffTrackResponse,
  isPositiveCue,
  isPositiveMood,
  isSensitiveMood,
} from '../data/options';
import { getPhaseVisuals } from '../utils/phaseStyle';
import type { VibeTheme } from '../utils/vibeTheme';

interface PatternsViewProps {
  logs: DailyLog[];
  settings: CycleSettings;
  summary: CycleSummary;
  lifeStage: PartnerLifeStage;
  onEditDate: (date: string) => void;
  onCheckDateInPlanner?: (date: string) => void;
  onEnableDemo: () => void;
  isDemoActive: boolean;
  vibe: AppVibe;
  theme: VibeTheme;
}

export function PatternsView({
  logs,
  settings,
  summary,
  lifeStage,
  onEditDate,
  onCheckDateInPlanner,
  onEnableDemo,
  isDemoActive,
  vibe,
  theme,
}: PatternsViewProps) {
  const todayStr = toLocalDateString(new Date());
  const todayDate = new Date(`${todayStr}T12:00:00`);

  const [viewYear, setViewYear] = useState<number>(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(todayDate.getMonth());
  const [inspectedDate, setInspectedDate] = useState<string>(todayStr);

  const logsByDate = useMemo(() => {
    const map = new Map<string, DailyLog>();
    for (const log of logs) {
      map.set(log.date, log);
    }
    return map;
  }, [logs]);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1, 12, 0, 0);
    const startWeekday = firstOfMonth.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0, 12, 0, 0).getDate();

    const cells: Array<{ dateStr: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ dateStr: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(viewYear, viewMonth, d, 12, 0, 0);
      cells.push({ dateStr: toLocalDateString(dt), dayNum: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const inspectedLog = logsByDate.get(inspectedDate);
  const inspectedEstimate = useMemo(
    () =>
      estimateDayCycle(
        inspectedDate,
        logsByDate,
        summary.cycleStarts,
        summary.confidence.effectiveCycleLength,
        settings
      ),
    [inspectedDate, logsByDate, summary, settings]
  );

  const upcomingTimeline = useMemo(() => {
    const items = [];
    for (let i = 0; i < 14; i++) {
      const dateStr = addDays(todayStr, i);
      const est = estimateDayCycle(
        dateStr,
        logsByDate,
        summary.cycleStarts,
        summary.confidence.effectiveCycleLength,
        settings
      );
      items.push(est);
    }
    return items;
  }, [todayStr, logsByDate, summary, settings]);

  const past14Pulse = useMemo(() => {
    const items = [];
    for (let i = 13; i >= 0; i--) {
      const dateStr = addDays(todayStr, -i);
      const dayLog = logsByDate.get(dateStr);
      const hasThermalSleep = Boolean(
        dayLog &&
          (dayLog.cues.includes('Night sweats / Hot flashes') ||
            dayLog.cues.includes('Restless sleep') ||
            dayLog.cues.includes('Poor sleep') ||
            dayLog.cues.includes('Temperature sensitivity'))
      );
      const hasFatigueFog = Boolean(
        dayLog &&
          (dayLog.cues.includes('Brain fog') ||
            dayLog.cues.includes('Sudden fatigue') ||
            dayLog.cues.includes('Fatigue / Low energy') ||
            dayLog.cues.includes('Lower social battery'))
      );
      const hasPositive = Boolean(
        dayLog &&
          (dayLog.cues.some((c) => isPositiveCue(c)) ||
            dayLog.moods.some((m) => isPositiveMood(m))) &&
          !dayLog.moods.some((m) => isSensitiveMood(m))
      );
      items.push({
        date: dateStr,
        logged: Boolean(dayLog),
        hasThermalSleep,
        hasFatigueFog,
        hasPositive,
      });
    }
    return items;
  }, [todayStr, logsByDate]);

  const thermalSleepDaysCount = useMemo(
    () =>
      logs.filter(
        (l) =>
          l.cues.includes('Night sweats / Hot flashes') ||
          l.cues.includes('Restless sleep') ||
          l.cues.includes('Poor sleep') ||
          l.cues.includes('Temperature sensitivity')
      ).length,
    [logs]
  );

  const currentPhaseVisual = getPhaseVisuals(vibe, summary.currentEstimate.phase);
  const inspectedPhaseVisual = getPhaseVisuals(vibe, inspectedEstimate.phase);
  const calibrationPct = Math.min(
    100,
    Math.round((summary.confidence.cyclesLogged / 3) * 100)
  );

  const patternsKickerText =
    lifeStage === 'standard'
      ? theme.copy.patternsKicker
      : lifeStage === 'perimenopause'
        ? vibe === 'tactical'
          ? 'Symptom Telemetry & Cluster Radar'
          : 'Symptom Patterns & Sleep Rhythm'
        : vibe === 'tactical'
          ? 'Wellness Telemetry & Pulse Trends'
          : 'Wellness & Pulse Patterns';

  const patternsTitleText =
    lifeStage === 'standard'
      ? theme.copy.patternsTitle
      : lifeStage === 'perimenopause'
        ? 'Symptom Clusters, Sleep & Thermal Signals'
        : 'Daily Energy, Sleep & Support Patterns';

  return (
    <div className="space-y-8">
      <section className={`rounded-xl border p-5 sm:p-7 ${theme.cardClass}`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className={`text-sm font-medium ${theme.mutedText}`}>
              {patternsKickerText}
              {isDemoActive ? ' · Sample data' : ''}
            </p>
            <h1 className={`mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl text-balance ${theme.headingText}`}>
              {patternsTitleText}
            </h1>
          </div>

          {logs.length === 0 && (
            <button
              type="button"
              onClick={onEnableDemo}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${theme.activeChoice}`}
            >
              <Database className="h-4 w-4" aria-hidden="true" />
              <span>Load Sample Data</span>
            </button>
          )}
        </div>

        {lifeStage === 'standard' ? (
          <>
            <div className={`mt-6 grid grid-cols-1 gap-6 border-t pt-6 sm:grid-cols-2 lg:grid-cols-4 ${theme.dividerClass}`}>
              <div>
                <p className={`text-sm ${theme.mutedText}`}>Estimated Current Window</p>
                <p className={`mt-1 font-display text-xl font-bold ${currentPhaseVisual.textClass}`}>
                  {summary.currentEstimate.phase === 'Uncertain'
                    ? 'Insufficient baseline'
                    : summary.currentEstimate.phase}
                </p>
                <p className={`mt-0.5 font-mono text-sm tabular-nums ${theme.bodyText}`}>
                  {summary.currentEstimate.cycleDay !== null
                    ? `Est. Cycle Day ${summary.currentEstimate.cycleDay} of ~${summary.confidence.effectiveCycleLength}`
                    : 'Log a period start to estimate'}
                </p>
              </div>

              <div>
                <p className={`text-sm ${theme.mutedText}`}>Next Estimated Period</p>
                <p className={`mt-1 font-display text-xl font-bold tabular-nums ${theme.headingText}`}>
                  {summary.nextPeriodStart
                    ? formatReadableDate(summary.nextPeriodStart)
                    : 'Not yet estimated'}
                </p>
                <p className={`mt-0.5 text-sm tabular-nums ${theme.bodyText}`}>
                  {summary.currentEstimate.daysUntilNextPeriod !== null
                    ? summary.currentEstimate.daysUntilNextPeriod === 0
                      ? 'Expected window near now'
                      : `In roughly ${summary.currentEstimate.daysUntilNextPeriod} days`
                    : 'Awaiting period start date'}
                </p>
              </div>

              <div>
                <p className={`text-sm ${theme.mutedText}`}>{theme.copy.confidenceLabel}</p>
                <p className={`mt-1 font-display text-xl font-bold ${theme.headingText}`}>
                  {summary.confidence.level}
                </p>
                {vibe === 'tactical' ? (
                  <div className="mt-1.5 space-y-1">
                    <div className={`h-2 w-full overflow-hidden rounded-full ${theme.progressTrack}`}>
                      <div
                        className={`h-full rounded-full ${theme.progressFill}`}
                        style={{ width: `${Math.max(8, calibrationPct)}%` }}
                      />
                    </div>
                    <p className={`font-mono text-xs tabular-nums ${theme.mutedText}`}>
                      {summary.confidence.cyclesLogged}/3 cycles · {summary.confidence.daysLogged}d logged
                    </p>
                  </div>
                ) : (
                  <p className={`mt-0.5 text-sm tabular-nums ${theme.bodyText}`}>
                    {summary.confidence.cyclesLogged} full cycles · {summary.confidence.daysLogged} days logged
                  </p>
                )}
              </div>

              <div>
                <p className={`text-sm ${theme.mutedText}`}>Cycle Length Baseline</p>
                <p className={`mt-1 font-display text-xl font-bold tabular-nums ${theme.headingText}`}>
                  {summary.confidence.effectiveCycleLength} days
                </p>
                <p className={`mt-0.5 text-sm ${theme.bodyText}`}>
                  {summary.confidence.observedAverageLength !== null
                    ? 'Observed from logged starts'
                    : 'Default baseline setting'}
                </p>
              </div>
            </div>

            <div className={`mt-5 flex items-start gap-2.5 border-t pt-4 text-sm leading-relaxed ${theme.dividerClass} ${theme.bodyText}`}>
              <Info className={`mt-0.5 h-4 w-4 shrink-0 ${theme.mutedText}`} aria-hidden="true" />
              <p>
                {summary.confidence.summary} External factors—including work stress, illness, poor sleep, travel, and birth control—frequently shift timing or symptoms by several days.
              </p>
            </div>
          </>
        ) : lifeStage === 'perimenopause' ? (
          <>
            <div className={`mt-6 grid grid-cols-1 gap-6 border-t pt-6 sm:grid-cols-2 lg:grid-cols-4 ${theme.dividerClass}`}>
              <div>
                <p className={`text-sm ${theme.mutedText}`}>Tracking Focus</p>
                <p className={`mt-1 font-display text-xl font-bold ${theme.accentText}`}>
                  Symptom-First
                </p>
                <p className={`mt-0.5 text-sm ${theme.bodyText}`}>
                  Irregular rhythm · No rigid day counts
                </p>
              </div>

              <div>
                <p className={`text-sm ${theme.mutedText}`}>Sleep &amp; Thermal Signals</p>
                <p className={`mt-1 font-display text-xl font-bold tabular-nums ${theme.headingText}`}>
                  {thermalSleepDaysCount} logged {thermalSleepDaysCount === 1 ? 'day' : 'days'}
                </p>
                <p className={`mt-0.5 text-sm ${theme.bodyText}`}>
                  Night sweats, restless sleep, temp sensitivity
                </p>
              </div>

              <div>
                <p className={`text-sm ${theme.mutedText}`}>Top Symptom Cluster</p>
                <p className={`mt-1 font-display text-lg font-bold leading-snug ${theme.headingText}`}>
                  {summary.symptomClusters[0]?.title ?? 'Building baseline'}
                </p>
                <p className={`mt-0.5 text-sm tabular-nums ${theme.bodyText}`}>
                  {summary.symptomClusters[0]
                    ? `${Math.round(summary.symptomClusters[0].rate * 100)}% of logged days`
                    : 'Log a few more days to surface clusters'}
                </p>
              </div>

              <div>
                <p className={`text-sm ${theme.mutedText}`}>Observation Depth</p>
                <p className={`mt-1 font-display text-xl font-bold tabular-nums ${theme.headingText}`}>
                  {summary.confidence.daysLogged} days logged
                </p>
                <p className={`mt-0.5 text-sm tabular-nums ${theme.bodyText}`}>
                  {summary.multiSlotDaysCount} multi-slot days
                </p>
              </div>
            </div>

            <div className={`mt-5 flex items-start gap-2.5 border-t pt-4 text-sm leading-relaxed ${theme.dividerClass} ${theme.bodyText}`}>
              <Info className={`mt-0.5 h-4 w-4 shrink-0 ${theme.mutedText}`} aria-hidden="true" />
              <p>
                Perimenopause shifts unpredictably from week to week, so Rithm focuses on recurring symptom clusters, sleep disruption, and temperature shifts rather than rigid calendar predictions.
              </p>
            </div>
          </>
        ) : (
          <>
            <div className={`mt-6 grid grid-cols-1 gap-6 border-t pt-6 sm:grid-cols-2 lg:grid-cols-4 ${theme.dividerClass}`}>
              <div>
                <p className={`text-sm ${theme.mutedText}`}>Days Logged</p>
                <p className={`mt-1 font-display text-xl font-bold tabular-nums ${theme.accentText}`}>
                  {summary.confidence.daysLogged} days
                </p>
                <p className={`mt-0.5 text-sm ${theme.bodyText}`}>
                  Steady everyday observations
                </p>
              </div>

              <div>
                <p className={`text-sm ${theme.mutedText}`}>Full-Day Pulses</p>
                <p className={`mt-1 font-display text-xl font-bold tabular-nums ${theme.headingText}`}>
                  {summary.multiSlotDaysCount} days
                </p>
                <p className={`mt-0.5 text-sm ${theme.bodyText}`}>
                  2+ time-of-day check-ins logged
                </p>
              </div>

              <div>
                <p className={`text-sm ${theme.mutedText}`}>Most Frequent Mood</p>
                <p className={`mt-1 font-display text-xl font-bold ${theme.headingText}`}>
                  {summary.overallMoodCounts[0]?.label ?? 'Building baseline'}
                </p>
                <p className={`mt-0.5 text-sm tabular-nums ${theme.bodyText}`}>
                  {summary.overallMoodCounts[0]
                    ? `Logged on ${summary.overallMoodCounts[0].count} days`
                    : 'Log check-ins to surface trends'}
                </p>
              </div>

              <div>
                <p className={`text-sm ${theme.mutedText}`}>Top Support Action</p>
                <p className={`mt-1 font-display text-lg font-bold leading-snug ${theme.headingText}`}>
                  {summary.overallHelpfulResponses[0]?.label ?? 'None tagged yet'}
                </p>
                <p className={`mt-0.5 text-sm tabular-nums ${theme.bodyText}`}>
                  {summary.overallHelpfulResponses[0]
                    ? `Used ${summary.overallHelpfulResponses[0].count} times`
                    : 'Tag how you showed up'}
                </p>
              </div>
            </div>

            <div className={`mt-5 flex items-start gap-2.5 border-t pt-4 text-sm leading-relaxed ${theme.dividerClass} ${theme.bodyText}`}>
              <Info className={`mt-0.5 h-4 w-4 shrink-0 ${theme.mutedText}`} aria-hidden="true" />
              <p>
                Post-Menopause Wellness mode hides cycle countdowns and highlights daily sleep quality, energy shifts, and thoughtful support across Morning, Afternoon, and Evening.
              </p>
            </div>
          </>
        )}
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <section className={`lg:col-span-7 rounded-xl border p-5 sm:p-6 ${theme.cardClass}`}>
          <div className="flex items-center justify-between gap-4">
            <h2 className={`font-display text-xl font-bold ${theme.headingText}`}>
              {formatMonthYear(viewYear, viewMonth)}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous month"
                onClick={handlePrevMonth}
                className={`flex h-10 w-10 items-center justify-center rounded-lg border ${theme.secondaryBtn}`}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewYear(todayDate.getFullYear());
                  setViewMonth(todayDate.getMonth());
                  setInspectedDate(todayStr);
                }}
                className={`h-10 rounded-lg border px-3.5 text-sm font-semibold ${theme.secondaryBtn}`}
              >
                Today
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={handleNextMonth}
                className={`flex h-10 w-10 items-center justify-center rounded-lg border ${theme.secondaryBtn}`}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className={`mt-4 grid grid-cols-7 gap-1.5 text-center text-sm font-semibold ${theme.mutedText}`}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1.5">
                {d}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell.dateStr || !cell.dayNum) {
                return <div key={`empty-${idx}`} className="h-13 sm:h-15" />;
              }

              const dateStr = cell.dateStr;
              const dayNum = cell.dayNum;

              const est = estimateDayCycle(
                dateStr,
                logsByDate,
                summary.cycleStarts,
                summary.confidence.effectiveCycleLength,
                settings
              );
              const dayLog = logsByDate.get(dateStr);
              const isSelected = dateStr === inspectedDate;
              const isToday = dateStr === todayStr;
              const visuals = getPhaseVisuals(vibe, est.phase);

              const hasSleepOrThermal = Boolean(
                dayLog &&
                  (dayLog.cues.includes('Night sweats / Hot flashes') ||
                    dayLog.cues.includes('Restless sleep') ||
                    dayLog.cues.includes('Poor sleep') ||
                    dayLog.cues.includes('Temperature sensitivity'))
              );
              const hasFatigueOrFog = Boolean(
                dayLog &&
                  (dayLog.cues.includes('Brain fog') ||
                    dayLog.cues.includes('Sudden fatigue') ||
                    dayLog.cues.includes('Fatigue / Low energy') ||
                    dayLog.cues.includes('Lower social battery'))
              );
              const hasPositive = Boolean(
                dayLog &&
                  (dayLog.cues.some((c) => isPositiveCue(c)) ||
                    dayLog.moods.some((m) => isPositiveMood(m)))
              );
              const hasSensitive = Boolean(
                dayLog &&
                  (dayLog.cues.some((c) => !isPositiveCue(c)) ||
                    dayLog.moods.some((m) => isSensitiveMood(m)))
              );

              if (lifeStage !== 'standard') {
                const nonStdCellClass = dayLog
                  ? hasSleepOrThermal
                    ? vibe === 'tactical'
                      ? 'border-amber-500/60 bg-amber-950/35 text-amber-100'
                      : 'border-amber-300 bg-amber-50/90 text-amber-950'
                    : hasFatigueOrFog
                      ? vibe === 'tactical'
                        ? 'border-violet-500/60 bg-violet-950/35 text-violet-100'
                        : 'border-violet-300 bg-violet-50/80 text-violet-950'
                      : hasPositive
                        ? vibe === 'tactical'
                          ? 'border-emerald-500/60 bg-emerald-950/35 text-emerald-100'
                          : 'border-emerald-300 bg-emerald-50/90 text-emerald-950'
                        : theme.activeChoice
                  : `${theme.subCardClass} ${theme.mutedText}`;

                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => setInspectedDate(dateStr)}
                    aria-label={`${dateStr}${dayLog ? ', logged' : ''}`}
                    className={`relative flex h-13 sm:h-15 flex-col items-center justify-between rounded-lg border p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 ${nonStdCellClass} ${
                      isSelected
                        ? `ring-2 ${vibe === 'tactical' ? 'ring-cyan-400' : 'ring-teal-700'} ring-offset-1 ${theme.ringOffset}`
                        : ''
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span
                        className={`font-mono text-sm tabular-nums ${
                          isToday ? 'font-bold underline underline-offset-2' : 'font-medium'
                        }`}
                      >
                        {dayNum}
                      </span>
                      {lifeStage === 'perimenopause' && dayLog?.periodStatus === 'yes' && (
                        <span
                          className={`h-2 w-2 rounded-full ${vibe === 'tactical' ? 'bg-rose-400' : 'bg-rose-600'}`}
                          title="Irregular bleeding / spotting logged"
                        />
                      )}
                    </div>

                    <div className="flex w-full items-center justify-end gap-1 text-xs">
                      {hasPositive && (
                        <span
                          className={`h-2 w-2 rounded-full ${vibe === 'tactical' ? 'bg-emerald-400' : 'bg-emerald-600'}`}
                          title="Positive / energized cue"
                        />
                      )}
                      {hasSleepOrThermal && (
                        <span
                          className={`h-2 w-2 rounded-full ${vibe === 'tactical' ? 'bg-amber-400' : 'bg-amber-600'}`}
                          title="Sleep or temperature cue"
                        />
                      )}
                      {dayLog && !hasPositive && !hasSleepOrThermal && (
                        <span
                          className={`h-2 w-2 rounded-full ${vibe === 'tactical' ? 'bg-cyan-400' : 'bg-teal-700'}`}
                          title="Observation logged"
                        />
                      )}
                    </div>
                  </button>
                );
              }

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => setInspectedDate(dateStr)}
                  aria-label={`${dateStr}, ${est.phase}${dayLog ? ', logged' : ''}`}
                  className={`relative flex h-13 sm:h-15 flex-col items-center justify-between rounded-lg border p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                    visuals.calendarCellClass
                  } ${
                    isSelected
                      ? `ring-2 ${vibe === 'tactical' ? 'ring-cyan-400' : 'ring-teal-700'} ring-offset-1 ${theme.ringOffset}`
                      : ''
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      className={`font-mono text-sm tabular-nums ${
                        isToday ? 'font-bold underline underline-offset-2' : 'font-medium'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {est.isLoggedPeriod ? (
                      <span
                        className={`h-2 w-2 rounded-full ${vibe === 'tactical' ? 'bg-rose-400' : 'bg-rose-600'}`}
                        title="Logged period"
                      />
                    ) : est.isPredictedPeriod ? (
                      <span
                        className={`h-2 w-2 rounded-full border-2 ${vibe === 'tactical' ? 'border-rose-400' : 'border-rose-600'}`}
                        title="Estimated period window"
                      />
                    ) : null}
                  </div>

                  <div className="flex w-full items-center justify-between text-xs">
                    <span className="font-mono font-medium opacity-85 tabular-nums">
                      {est.cycleDay ? `D${est.cycleDay}` : ''}
                    </span>
                    {dayLog && (
                      <span className="flex items-center gap-0.5">
                        {hasPositive && (
                          <span
                            className={`h-2 w-2 rounded-full ${vibe === 'tactical' ? 'bg-emerald-400' : 'bg-emerald-600'}`}
                            title="Positive / energized cues logged"
                          />
                        )}
                        {hasSensitive && (
                          <span
                            className={`h-2 w-2 rounded-full ${vibe === 'tactical' ? 'bg-amber-400' : 'bg-amber-600'}`}
                            title="Low-energy / sensitive cues logged"
                          />
                        )}
                        {!hasPositive && !hasSensitive && (
                          <span
                            className={`h-2 w-2 rounded-full ${vibe === 'tactical' ? 'bg-cyan-400' : 'bg-teal-700'}`}
                            title="Observation logged"
                          />
                        )}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {lifeStage === 'standard' ? (
            <div className={`mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-4 text-sm ${theme.dividerClass} ${theme.bodyText}`}>
              {(['Menstrual', 'Follicular', 'Ovulation', 'Late Luteal'] as CyclePhase[]).map(
                (p) => (
                  <div key={p} className="flex items-center gap-1.5">
                    <span className={`h-3 w-3 rounded-sm ${getPhaseVisuals(vibe, p).dotClass}`} />
                    <span>{p}</span>
                  </div>
                )
              )}
              <div className="flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${vibe === 'tactical' ? 'bg-emerald-400' : 'bg-emerald-600'}`} />
                <span>Positive cues &amp; moods</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${vibe === 'tactical' ? 'bg-amber-400' : 'bg-amber-600'}`} />
                <span>Sensitive cues &amp; moods</span>
              </div>
            </div>
          ) : (
            <div className={`mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-4 text-sm ${theme.dividerClass} ${theme.bodyText}`}>
              <div className="flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${vibe === 'tactical' ? 'bg-emerald-400' : 'bg-emerald-600'}`} />
                <span>Positive / uplifting</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${vibe === 'tactical' ? 'bg-amber-400' : 'bg-amber-600'}`} />
                <span>Sleep / temperature signal</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${vibe === 'tactical' ? 'bg-cyan-400' : 'bg-teal-700'}`} />
                <span>Other check-in</span>
              </div>
              {lifeStage === 'perimenopause' && (
                <div className="flex items-center gap-1.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${vibe === 'tactical' ? 'bg-rose-400' : 'bg-rose-600'}`} />
                  <span>Irregular bleeding / spotting</span>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 space-y-6">
          <div className={`rounded-xl border p-5 sm:p-6 ${theme.cardClass}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className={`text-sm ${theme.mutedText}`}>Selected Day Details</p>
                <h3 className={`mt-0.5 font-display text-xl font-bold ${theme.headingText}`}>
                  {formatReadableDate(inspectedDate)}
                </h3>
                {lifeStage === 'standard' ? (
                  <p className={`mt-1 text-sm font-medium tabular-nums ${theme.bodyText}`}>
                    <span className={inspectedPhaseVisual.textClass}>
                      {inspectedEstimate.phase === 'Uncertain'
                        ? 'No cycle anchor yet'
                        : `${inspectedEstimate.phase} window`}
                    </span>
                    {inspectedEstimate.cycleDay !== null && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>Est. Day {inspectedEstimate.cycleDay}</span>
                      </>
                    )}
                  </p>
                ) : (
                  <p className={`mt-1 text-sm font-medium ${theme.accentText}`}>
                    {lifeStage === 'perimenopause'
                      ? 'Symptom & pulse entry'
                      : 'Daily wellness entry'}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                {onCheckDateInPlanner && (
                  <button
                    type="button"
                    onClick={() => onCheckDateInPlanner(inspectedDate)}
                    className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold whitespace-nowrap ${theme.secondaryBtn}`}
                  >
                    <CalendarCheck2 className={`h-4 w-4 ${theme.accentText}`} aria-hidden="true" />
                    <span>Check Date</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onEditDate(inspectedDate)}
                  className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold whitespace-nowrap ${theme.secondaryBtn}`}
                >
                  <Edit3 className="h-4 w-4" aria-hidden="true" />
                  <span>{inspectedLog ? 'Edit log' : 'Log this day'}</span>
                </button>
              </div>
            </div>

            {inspectedLog ? (
              <div className={`mt-5 space-y-4 border-t pt-4 text-[15px] ${theme.dividerClass}`}>
                {lifeStage === 'standard' && (
                  <div className="flex items-center justify-between">
                    <span className={theme.mutedText}>Period status</span>
                    <span className={`font-semibold ${theme.headingText}`}>
                      {inspectedLog.periodStatus === 'yes'
                        ? 'On period'
                        : inspectedLog.periodStatus === 'unsure'
                          ? 'Unsure'
                          : 'Not on period'}
                    </span>
                  </div>
                )}

                {lifeStage === 'perimenopause' && inspectedLog.periodStatus !== 'no' && (
                  <div className="flex items-center justify-between">
                    <span className={theme.mutedText}>Irregular bleeding / spotting</span>
                    <span className={`font-semibold ${theme.headingText}`}>
                      {inspectedLog.periodStatus === 'yes' ? 'Logged' : 'Unsure'}
                    </span>
                  </div>
                )}

                {(() => {
                  const slotsMap = getDayCheckIns(inspectedLog);
                  const ordered = getOrderedLoggedSlots(inspectedLog);
                  if (ordered.length === 0) return null;

                  return (
                    <div className={`space-y-3 ${lifeStage === 'standard' || (lifeStage === 'perimenopause' && inspectedLog.periodStatus !== 'no') ? `border-t pt-3 ${theme.dividerClass}` : ''}`}>
                      <p className={`text-xs font-semibold ${theme.mutedText}`}>
                        Daily check-ins ({ordered.length}/3)
                      </p>
                      <div className={`divide-y ${theme.divideListClass}`}>
                        {ordered.map((slot) => {
                          const entry = slotsMap[slot]!;
                          const slotMeta = CHECK_IN_SLOTS.find((s) => s.slot === slot);
                          return (
                            <div key={slot} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                              <p className={`text-sm font-bold ${theme.accentText}`}>
                                {slotMeta?.label ?? slot}
                              </p>
                              {entry.moods.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-0.5">
                                  {entry.moods.map((mood) => {
                                    const pos = isPositiveMood(mood);
                                    return (
                                      <span
                                        key={mood}
                                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                          pos
                                            ? theme.isDark
                                              ? 'border-emerald-700/80 bg-emerald-950/60 text-emerald-100'
                                              : 'border-emerald-300 bg-emerald-50 text-emerald-950'
                                            : theme.isDark
                                              ? 'border-amber-700/70 bg-rose-950/50 text-amber-100'
                                              : 'border-rose-300 bg-amber-50 text-rose-950'
                                        }`}
                                      >
                                        {mood}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                              {entry.cues.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-0.5">
                                  {entry.cues.map((cue) => {
                                    const pos = isPositiveCue(cue);
                                    return (
                                      <span
                                        key={cue}
                                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                          pos
                                            ? theme.isDark
                                              ? 'border-emerald-700/80 bg-emerald-950/60 text-emerald-100'
                                              : 'border-emerald-300 bg-emerald-50 text-emerald-950'
                                            : theme.isDark
                                              ? 'border-amber-700/70 bg-amber-950/45 text-amber-100'
                                              : 'border-amber-300 bg-amber-50 text-amber-950'
                                        }`}
                                      >
                                        {cue}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                              {(() => {
                                const grounded = entry.partnerResponses.filter(
                                  (r) => !isOffTrackResponse(r)
                                );
                                const offTrack = entry.partnerResponses.filter(
                                  (r) => isOffTrackResponse(r)
                                );
                                if (grounded.length === 0 && offTrack.length === 0) {
                                  return null;
                                }
                                return (
                                  <div className="space-y-1 pt-0.5">
                                    {grounded.length > 0 && (
                                      <p className={`text-xs font-semibold ${theme.accentText}`}>
                                        Grounded: {grounded.join(' · ')}
                                      </p>
                                    )}
                                    {offTrack.length > 0 && (
                                      <p
                                        className={`text-xs font-semibold ${
                                          theme.isDark ? 'text-amber-300' : 'text-rose-800'
                                        }`}
                                      >
                                        Off-track / repair: {offTrack.join(' · ')}
                                      </p>
                                    )}
                                  </div>
                                );
                              })()}
                              {entry.note && (
                                <p className={`text-sm leading-relaxed ${theme.mutedText}`}>
                                  {entry.note}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className={`mt-5 border-t pt-4 ${theme.dividerClass}`}>
                <p className={`text-base leading-relaxed ${theme.bodyText}`}>
                  No observation recorded for this date.
                  {lifeStage === 'standard' && inspectedEstimate.isPredictedPeriod
                    ? ' Based on past starts, bleeding may begin around this window.'
                    : ''}
                </p>
              </div>
            )}
          </div>

          {lifeStage === 'standard' ? (
            <div className={`rounded-xl border p-5 sm:p-6 ${theme.cardClass}`}>
              <h3 className={`font-display text-lg font-bold ${theme.headingText}`}>
                Next 14 Days Outlook
              </h3>
              <p className={`mt-1 text-sm ${theme.mutedText}`}>
                Estimated windows starting today—useful for planning calmer evenings ahead of time.
              </p>
              <div className="mt-4 grid grid-cols-7 gap-1.5">
                {upcomingTimeline.map((item) => {
                  const dt = new Date(`${item.date}T12:00:00`);
                  const dayNum = dt.getDate();
                  const wk = dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1);
                  const visuals = getPhaseVisuals(vibe, item.phase);
                  return (
                    <button
                      key={item.date}
                      type="button"
                      onClick={() => setInspectedDate(item.date)}
                      className={`flex flex-col items-center rounded-md border py-2 text-center transition-colors ${visuals.calendarCellClass}`}
                    >
                      <span className="text-xs font-medium opacity-85">{wk}</span>
                      <span className="font-mono text-sm font-semibold tabular-nums">{dayNum}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className={`rounded-xl border p-5 sm:p-6 ${theme.cardClass}`}>
              <h3 className={`font-display text-lg font-bold ${theme.headingText}`}>
                {lifeStage === 'perimenopause'
                  ? 'Recent 14-Day Symptom Pulse'
                  : 'Recent 14-Day Energy & Sleep Pulse'}
              </h3>
              <p className={`mt-1 text-sm ${theme.mutedText}`}>
                {lifeStage === 'perimenopause'
                  ? 'Last 14 days at a glance—spot clusters of restless sleep, thermal shifts, or fatigue.'
                  : 'Last 14 days at a glance—spot stretches of great energy or tired evenings.'}
              </p>
              <div className="mt-4 grid grid-cols-7 gap-1.5">
                {past14Pulse.map((item) => {
                  const dt = new Date(`${item.date}T12:00:00`);
                  const dayNum = dt.getDate();
                  const wk = dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1);
                  const cellTone = !item.logged
                    ? `${theme.subCardClass} ${theme.mutedText}`
                    : item.hasThermalSleep
                      ? vibe === 'tactical'
                        ? 'border-amber-500/60 bg-amber-950/40 text-amber-100'
                        : 'border-amber-300 bg-amber-50 text-amber-950'
                      : item.hasFatigueFog
                        ? vibe === 'tactical'
                          ? 'border-violet-500/60 bg-violet-950/40 text-violet-100'
                          : 'border-violet-300 bg-violet-50 text-violet-950'
                        : item.hasPositive
                          ? vibe === 'tactical'
                            ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-100'
                            : 'border-emerald-300 bg-emerald-50 text-emerald-950'
                          : theme.activeChoice;

                  return (
                    <button
                      key={item.date}
                      type="button"
                      onClick={() => setInspectedDate(item.date)}
                      className={`flex flex-col items-center rounded-md border py-2 text-center transition-colors ${cellTone}`}
                    >
                      <span className="text-xs font-medium opacity-85">{wk}</span>
                      <span className="font-mono text-sm font-semibold tabular-nums">{dayNum}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {lifeStage === 'standard' ? (
        <section className={`rounded-xl border p-5 sm:p-7 ${theme.cardClass}`}>
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <div>
              <h2 className={`font-display text-xl font-bold ${theme.headingText}`}>
                Recurring Pre-Period Patterns (Days 2–5 Before Bleeding)
              </h2>
              <p className={`mt-1 text-base ${theme.bodyText}`}>
                Compares cues observed in the 1–5 days prior to logged period starts against your overall baseline.
              </p>
            </div>
          </div>

          {summary.prePeriodPatterns.length > 0 ? (
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className={`lg:col-span-8 divide-y ${theme.divideListClass}`}>
                {summary.prePeriodPatterns.map((pattern) => {
                  const pct = Math.round(pattern.prePeriodRate * 100);
                  const basePct = Math.round(pattern.overallRate * 100);
                  return (
                    <div
                      key={pattern.label}
                      className="py-4 first:pt-0 last:pb-0 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className={`text-base font-semibold ${theme.headingText}`}>
                          {pattern.label}
                        </p>
                        <p className={`text-sm tabular-nums ${theme.mutedText}`}>
                          Observed on {pattern.prePeriodCount} of {pattern.prePeriodTotalDays} pre-period logged days
                          {pattern.totalPrePeriodWindows > 1
                            ? ` · Across ${pattern.windowsAppeared} of ${pattern.totalPrePeriodWindows} cycles`
                            : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <div className={`w-32 h-2.5 rounded-full overflow-hidden ${theme.progressTrack}`}>
                          <div
                            className={`h-full rounded-full ${theme.progressFill}`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <div className="text-right font-mono text-sm tabular-nums w-28">
                          <span className={`font-bold ${theme.headingText}`}>{pct}%</span>
                          <span className={theme.mutedText}> vs {basePct}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className={`lg:col-span-4 border-t pt-5 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0 space-y-5 ${theme.dividerClass}`}>
                <div>
                  <h3 className={`text-base font-bold ${theme.headingText}`}>
                    How You Showed Up Before Bleeding
                  </h3>
                  {summary.helpfulResponsesInLateLuteal.length > 0 ? (
                    <ul className={`mt-3 space-y-2 text-[15px] ${theme.bodyText}`}>
                      {summary.helpfulResponsesInLateLuteal.map((r) => (
                        <li key={r.label} className="flex items-center justify-between gap-2">
                          <span>{r.label}</span>
                          <span className={`font-mono text-sm font-semibold tabular-nums ${theme.accentText}`}>
                            {r.count}x
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={`mt-2 text-sm leading-relaxed ${theme.mutedText}`}>
                      Tag how you showed up on tougher days to build a record of what lands well for her.
                    </p>
                  )}
                </div>

                {summary.overallOffTrackResponses.length > 0 && (
                  <div className={`border-t pt-4 ${theme.dividerClass}`}>
                    <h4
                      className={`text-sm font-bold ${
                        theme.isDark ? 'text-amber-300' : 'text-rose-900'
                      }`}
                    >
                      Off-Track &amp; Repair Follow-Through
                    </h4>
                    <p className={`mt-1 text-xs tabular-nums ${theme.mutedText}`}>
                      {summary.offTrackDaysCount} off-track {summary.offTrackDaysCount === 1 ? 'day' : 'days'} ·{' '}
                      {summary.repairRecoveryCount} followed by grounded repair
                    </p>
                    <ul className={`mt-2.5 space-y-1.5 text-sm ${theme.bodyText}`}>
                      {summary.overallOffTrackResponses.map((r) => (
                        <li key={r.label} className="flex items-center justify-between gap-2">
                          <span>{r.label}</span>
                          <span
                            className={`font-mono text-xs font-semibold tabular-nums ${
                              theme.isDark ? 'text-amber-300' : 'text-rose-800'
                            }`}
                          >
                            {r.count}x
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className={`mt-5 border-t pt-5 text-base ${theme.dividerClass} ${theme.bodyText}`}>
              Log at least one period start date along with observations in the days beforehand to reveal pre-period patterns here.
            </div>
          )}
        </section>
      ) : (
        <section className={`rounded-xl border p-5 sm:p-7 ${theme.cardClass}`}>
          <div>
            <h2 className={`font-display text-xl font-bold ${theme.headingText}`}>
              {lifeStage === 'perimenopause'
                ? 'Recurring Symptom Clusters & Co-Occurrences'
                : 'Recurring Wellness & Energy Patterns'}
            </h2>
            <p className={`mt-1 text-base ${theme.bodyText}`}>
              {lifeStage === 'perimenopause'
                ? 'Highlights which sleep, thermal, and daytime energy cues tend to appear together—without relying on fixed cycle day numbers.'
                : 'Summarizes your most frequently logged sleep, energy, and mood signals alongside the support actions you took.'}
            </p>
          </div>

          {logs.length > 0 && (summary.symptomClusters.length > 0 || summary.overallCueCounts.length > 0) ? (
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className={`lg:col-span-8 divide-y ${theme.divideListClass}`}>
                {summary.symptomClusters.map((cluster) => {
                  const pct = Math.round(cluster.rate * 100);
                  return (
                    <div
                      key={cluster.id}
                      className="py-4 first:pt-0 last:pb-0 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className={`text-base font-semibold ${theme.headingText}`}>
                          {cluster.title}
                        </p>
                        <p className={`text-sm leading-relaxed ${theme.mutedText}`}>
                          {cluster.summary}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <div className={`w-28 h-2.5 rounded-full overflow-hidden ${theme.progressTrack}`}>
                          <div
                            className={`h-full rounded-full ${theme.progressFill}`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <div className="text-right font-mono text-sm tabular-nums w-24">
                          <span className={`font-bold ${theme.headingText}`}>{pct}%</span>
                          <span className={theme.mutedText}> ({cluster.matchCount}d)</span>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {summary.overallCueCounts.slice(0, 4).map((cueItem) => {
                  const pct = Math.round((cueItem.count / logs.length) * 100);
                  return (
                    <div
                      key={cueItem.label}
                      className="py-3.5 first:pt-0 last:pb-0 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className={`text-base font-semibold ${theme.headingText}`}>
                          {cueItem.label}
                        </p>
                        <p className={`text-sm tabular-nums ${theme.mutedText}`}>
                          Logged on {cueItem.count} of {logs.length} days
                        </p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <div className={`w-28 h-2.5 rounded-full overflow-hidden ${theme.progressTrack}`}>
                          <div
                            className={`h-full rounded-full ${theme.progressFill}`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <div className="text-right font-mono text-sm tabular-nums w-24">
                          <span className={`font-bold ${theme.headingText}`}>{pct}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className={`lg:col-span-4 border-t pt-5 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0 space-y-5 ${theme.dividerClass}`}>
                <div>
                  <h3 className={`text-base font-bold ${theme.headingText}`}>
                    How You Showed Up
                  </h3>
                  {summary.overallHelpfulResponses.length > 0 ? (
                    <ul className={`mt-3 space-y-2 text-[15px] ${theme.bodyText}`}>
                      {summary.overallHelpfulResponses.map((r) => (
                        <li key={r.label} className="flex items-center justify-between gap-2">
                          <span>{r.label}</span>
                          <span className={`font-mono text-sm font-semibold tabular-nums ${theme.accentText}`}>
                            {r.count}x
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={`mt-2 text-sm leading-relaxed ${theme.mutedText}`}>
                      Tag how you showed up on busy or tired days to build a record of what lands well for her.
                    </p>
                  )}
                </div>

                {summary.overallOffTrackResponses.length > 0 && (
                  <div className={`border-t pt-4 ${theme.dividerClass}`}>
                    <h4
                      className={`text-sm font-bold ${
                        theme.isDark ? 'text-amber-300' : 'text-rose-900'
                      }`}
                    >
                      Off-Track &amp; Repair Follow-Through
                    </h4>
                    <p className={`mt-1 text-xs tabular-nums ${theme.mutedText}`}>
                      {summary.offTrackDaysCount} off-track {summary.offTrackDaysCount === 1 ? 'day' : 'days'} ·{' '}
                      {summary.repairRecoveryCount} followed by grounded repair
                    </p>
                    <ul className={`mt-2.5 space-y-1.5 text-sm ${theme.bodyText}`}>
                      {summary.overallOffTrackResponses.map((r) => (
                        <li key={r.label} className="flex items-center justify-between gap-2">
                          <span>{r.label}</span>
                          <span
                            className={`font-mono text-xs font-semibold tabular-nums ${
                              theme.isDark ? 'text-amber-300' : 'text-rose-800'
                            }`}
                          >
                            {r.count}x
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className={`mt-5 border-t pt-5 text-base ${theme.dividerClass} ${theme.bodyText}`}>
              Log a few days of check-ins to surface recurring symptom clusters, sleep signals, and support actions here.
            </div>
          )}
        </section>
      )}

      {(summary.topPositiveCues.length > 0 ||
        summary.topSensitiveCues.length > 0 ||
        summary.topUpliftingMoods.length > 0 ||
        summary.topSensitiveMoods.length > 0) && (
        <section className={`rounded-xl border p-5 sm:p-7 ${theme.cardClass}`}>
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <div>
              <h2 className={`font-display text-xl font-bold ${theme.headingText}`}>
                Peak vs. Sensitive Signal Contrast
              </h2>
              <p className={`mt-1 text-base ${theme.bodyText}`}>
                {lifeStage === 'standard'
                  ? 'See how uplifting moods and high-energy days balance against sensitive or low-energy windows across the cycle.'
                  : 'Compare her strongest uplifting, rested days against days with sensitive moods, sleep, or energy dips.'}
              </p>
            </div>
            <span className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap ${theme.mutedText}`}>
              {Math.max(summary.positiveDaysCount, summary.upliftingMoodDaysCount)} uplifting ·{' '}
              {Math.max(summary.sensitiveDaysCount, summary.sensitiveMoodDaysCount)} sensitive days
            </span>
          </div>

          <div className={`mt-5 grid grid-cols-1 gap-6 border-t pt-5 md:grid-cols-2 ${theme.dividerClass}`}>
            <div className="space-y-4">
              <div className="space-y-3">
                <h3
                  className={`text-sm font-bold ${
                    theme.isDark ? 'text-emerald-300' : 'text-emerald-800'
                  }`}
                >
                  Uplifting &amp; Warm Moods
                </h3>
                {summary.topUpliftingMoods.length > 0 ? (
                  <div className="space-y-2.5">
                    {summary.topUpliftingMoods.slice(0, 4).map((item) => {
                      const pct = Math.round(
                        (item.count / Math.max(1, logs.length)) * 100
                      );
                      return (
                        <div key={item.label} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <span className={`font-medium ${theme.headingText}`}>
                              {item.label}
                            </span>
                            <span className={`font-mono text-xs font-semibold tabular-nums ${theme.mutedText}`}>
                              {item.count}d ({pct}%)
                            </span>
                          </div>
                          <div className={`h-2 w-full overflow-hidden rounded-full ${theme.progressTrack}`}>
                            <div
                              className={`h-full rounded-full ${
                                theme.isDark ? 'bg-emerald-400' : 'bg-emerald-600'
                              }`}
                              style={{ width: `${Math.max(8, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className={`text-sm ${theme.mutedText}`}>
                    Tap uplifting moods on good days to track emotional highs here.
                  </p>
                )}
              </div>

              <div className={`space-y-3 border-t pt-4 ${theme.dividerClass}`}>
                <h3
                  className={`text-sm font-bold ${
                    theme.isDark ? 'text-emerald-300' : 'text-emerald-800'
                  }`}
                >
                  Positive &amp; Energized Cues
                </h3>
                {summary.topPositiveCues.length > 0 ? (
                  <div className="space-y-2.5">
                    {summary.topPositiveCues.slice(0, 4).map((item) => {
                      const pct = Math.round(
                        (item.count / Math.max(1, logs.length)) * 100
                      );
                      return (
                        <div key={item.label} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <span className={`font-medium ${theme.headingText}`}>
                              {item.label}
                            </span>
                            <span className={`font-mono text-xs font-semibold tabular-nums ${theme.mutedText}`}>
                              {item.count}d ({pct}%)
                            </span>
                          </div>
                          <div className={`h-2 w-full overflow-hidden rounded-full ${theme.progressTrack}`}>
                            <div
                              className={`h-full rounded-full ${
                                theme.isDark ? 'bg-emerald-400' : 'bg-emerald-600'
                              }`}
                              style={{ width: `${Math.max(8, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className={`text-sm ${theme.mutedText}`}>
                    Tap positive cues on energized days to see peak patterns here.
                  </p>
                )}
              </div>
            </div>

            <div className={`space-y-4 md:border-l md:pl-6 ${theme.dividerClass}`}>
              <div className="space-y-3">
                <h3
                  className={`text-sm font-bold ${
                    theme.isDark ? 'text-amber-300' : 'text-rose-900'
                  }`}
                >
                  Sensitive &amp; Heavy Moods
                </h3>
                {summary.topSensitiveMoods.length > 0 ? (
                  <div className="space-y-2.5">
                    {summary.topSensitiveMoods.slice(0, 4).map((item) => {
                      const pct = Math.round(
                        (item.count / Math.max(1, logs.length)) * 100
                      );
                      return (
                        <div key={item.label} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <span className={`font-medium ${theme.headingText}`}>
                              {item.label}
                            </span>
                            <span className={`font-mono text-xs font-semibold tabular-nums ${theme.mutedText}`}>
                              {item.count}d ({pct}%)
                            </span>
                          </div>
                          <div className={`h-2 w-full overflow-hidden rounded-full ${theme.progressTrack}`}>
                            <div
                              className={`h-full rounded-full ${
                                theme.isDark ? 'bg-rose-400' : 'bg-rose-600'
                              }`}
                              style={{ width: `${Math.max(8, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className={`text-sm ${theme.mutedText}`}>
                    No sensitive or heavy moods logged yet.
                  </p>
                )}
              </div>

              <div className={`space-y-3 border-t pt-4 ${theme.dividerClass}`}>
                <h3
                  className={`text-sm font-bold ${
                    theme.isDark ? 'text-amber-300' : 'text-amber-900'
                  }`}
                >
                  Low Energy &amp; Sensitive Cues
                </h3>
                {summary.topSensitiveCues.length > 0 ? (
                  <div className="space-y-2.5">
                    {summary.topSensitiveCues.slice(0, 4).map((item) => {
                      const pct = Math.round(
                        (item.count / Math.max(1, logs.length)) * 100
                      );
                      return (
                        <div key={item.label} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <span className={`font-medium ${theme.headingText}`}>
                              {item.label}
                            </span>
                            <span className={`font-mono text-xs font-semibold tabular-nums ${theme.mutedText}`}>
                              {item.count}d ({pct}%)
                            </span>
                          </div>
                          <div className={`h-2 w-full overflow-hidden rounded-full ${theme.progressTrack}`}>
                            <div
                              className={`h-full rounded-full ${
                                theme.isDark ? 'bg-amber-400' : 'bg-amber-600'
                              }`}
                              style={{ width: `${Math.max(8, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className={`text-sm ${theme.mutedText}`}>
                    No sensitive or low-energy cues logged yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      <section className={`rounded-xl border p-5 sm:p-7 ${theme.cardClass}`}>
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Clock className={`h-5 w-5 shrink-0 ${theme.accentText}`} aria-hidden="true" />
              <h2 className={`font-display text-xl font-bold ${theme.headingText}`}>
                {vibe === 'tactical'
                  ? 'Intraday & Time-of-Day Telemetry'
                  : 'Time-of-Day Trends (Morning / Afternoon / Evening)'}
              </h2>
            </div>
            <p className={`mt-1 text-base ${theme.bodyText}`}>
              {lifeStage === 'standard'
                ? 'Detects when energy, irritability, or work stress typically appear across the day—and how they overlap with cycle windows.'
                : 'Detects when sleep disruption, brain fog, low energy, or work stress typically show up across Morning, Afternoon, and Evening.'}
            </p>
          </div>
          {summary.multiSlotDaysCount > 0 && (
            <span className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap ${theme.accentText}`}>
              {summary.multiSlotDaysCount} multi-slot days
            </span>
          )}
        </div>

        {summary.timeOfDayInsights.length > 0 ? (
          <div className={`mt-5 divide-y border-t pt-5 ${theme.dividerClass} ${theme.divideListClass}`}>
            {summary.timeOfDayInsights.map((insight) => {
              const slotLabel =
                insight.focusSlot === 'morning'
                  ? 'Morning'
                  : insight.focusSlot === 'afternoon'
                    ? 'Afternoon'
                    : 'Evening';
              return (
                <div key={insight.id} className="py-4 first:pt-0 last:pb-0 space-y-1">
                  <p className={`text-xs font-semibold ${theme.accentText}`}>
                    <span>{slotLabel} focus</span>
                    {lifeStage === 'standard' && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{insight.phaseContext}</span>
                      </>
                    )}
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{insight.sampleCount} observations</span>
                  </p>
                  <h3 className={`text-base font-bold ${theme.headingText}`}>
                    {insight.headline}
                  </h3>
                  <p className={`text-[15px] leading-relaxed ${theme.bodyText}`}>
                    {insight.detail}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className={`mt-5 border-t pt-4 text-base ${theme.dividerClass} ${theme.bodyText}`}>
            Log check-ins across Morning, Afternoon, and Evening on a few days to surface time-of-day dips and work-stress correlations.
          </div>
        )}

        <div className={`mt-6 grid grid-cols-1 gap-4 border-t pt-6 md:grid-cols-3 ${theme.dividerClass}`}>
          {summary.slotBreakdowns.map((slotData) => {
            const Icon =
              slotData.slot === 'morning'
                ? Sunrise
                : slotData.slot === 'afternoon'
                  ? Sun
                  : Moon;
            return (
              <div
                key={slotData.slot}
                className={`rounded-lg border p-4 space-y-2.5 ${theme.subCardClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Icon className={`h-4 w-4 ${theme.accentText}`} aria-hidden="true" />
                    <h3 className={`text-base font-bold ${theme.headingText}`}>
                      {slotData.label}
                    </h3>
                  </div>
                  <span className={`font-mono text-xs font-semibold tabular-nums ${theme.mutedText}`}>
                    {slotData.totalCheckIns} logs
                  </span>
                </div>

                {slotData.totalCheckIns > 0 ? (
                  <div className="space-y-1.5 text-sm">
                    <p className={theme.bodyText}>
                      <span className={`font-medium ${theme.mutedText}`}>Moods: </span>
                      {slotData.topMoods.length > 0
                        ? slotData.topMoods.map((m) => `${m.label} (${m.count})`).join(', ')
                        : 'None tagged'}
                    </p>
                    <p className={theme.bodyText}>
                      <span className={`font-medium ${theme.mutedText}`}>Cues: </span>
                      {slotData.topCues.length > 0
                        ? slotData.topCues.map((c) => `${c.label} (${c.count})`).join(', ')
                        : 'None tagged'}
                    </p>
                  </div>
                ) : (
                  <p className={`text-sm ${theme.mutedText}`}>
                    No {slotData.label.toLowerCase()} check-ins recorded yet.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
