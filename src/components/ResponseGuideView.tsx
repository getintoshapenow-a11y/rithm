import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Gift,
  HeartHandshake,
  MessageCircle,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  CONNECTION_STYLE_OPTIONS,
  getConnectionStyleOption,
  isOffTrackResponse,
  isPositiveCue,
  isPositiveMood,
  isSensitiveMood,
} from '../data/options';
import {
  MOOD_CUE_GUIDANCE,
  PERIMENOPAUSE_PLAYBOOK,
  PHASE_PLAYBOOKS,
  POSITIVE_CONNECTION_STYLE_PLAYS,
  POSTMENOPAUSE_PLAYBOOK,
  SENSITIVE_CONNECTION_STYLE_PLAYS,
  buildRepairGuidance,
  evaluateCueEnergyMode,
  getConnectionStylePlays,
  hasTouchSensitivityCues,
} from '../data/playbook';
import type {
  AppVibe,
  CheckInEntry,
  CheckInSlot,
  ConnectionStyleId,
  ConnectionStylePreferences,
  CyclePhase,
  CycleSummary,
  DailyLog,
  PartnerLifeStage,
  PartnerPreferencesProfile,
} from '../types/cycle';
import {
  CHECK_IN_SLOTS,
  getDefaultCheckInSlot,
  getLatestCheckInForDay,
} from '../utils/cycleEngine';
import { getPhaseVisuals } from '../utils/phaseStyle';
import {
  buildPersonalizedScript,
  formatListNaturally,
  pickContextualPreferences,
} from '../utils/preferencesMatcher';
import type { VibeTheme } from '../utils/vibeTheme';
import { getConnectionStyleIcon } from './ConnectionStyleSelector';

interface ResponseGuideViewProps {
  summary: CycleSummary;
  todayLog: DailyLog | undefined;
  lifeStage: PartnerLifeStage;
  connectionStyles: ConnectionStylePreferences;
  preferencesProfile: PartnerPreferencesProfile;
  vibe: AppVibe;
  theme: VibeTheme;
}

const SELECTABLE_PHASES: CyclePhase[] = [
  'Menstrual',
  'Follicular',
  'Ovulation',
  'Late Luteal',
  'Uncertain',
];

function slotDisplayName(slot: CheckInSlot): string {
  return CHECK_IN_SLOTS.find((s) => s.slot === slot)?.label ?? slot;
}

function buildCarryoverBridge(
  latest: CheckInEntry,
  earlier: CheckInEntry[],
  currentTimeSlot: CheckInSlot
): string | null {
  const allEarlierAndLatest = [...earlier, latest];
  const hadAfternoonStress =
    (latest.slot === 'afternoon' || earlier.some((e) => e.slot === 'afternoon')) &&
    allEarlierAndLatest.some(
      (e) =>
        e.cues.includes('High stress / Work pressure') ||
        e.moods.some((m) => isSensitiveMood(m))
    );

  const hadMorningFatigueOrPoorSleep = earlier.some(
    (e) =>
      e.slot === 'morning' &&
      (e.cues.includes('Poor sleep') ||
        e.cues.includes('Restless sleep') ||
        e.cues.includes('Night sweats / Hot flashes') ||
        e.cues.includes('Fatigue / Low energy') ||
        e.cues.includes('Sudden fatigue'))
  );

  const hadThermalOrFog = allEarlierAndLatest.some(
    (e) =>
      e.cues.includes('Night sweats / Hot flashes') ||
      e.cues.includes('Temperature sensitivity') ||
      e.cues.includes('Brain fog')
  );

  const hadLowBattery = allEarlierAndLatest.some((e) =>
    e.cues.includes('Lower social battery')
  );

  const latestPositiveSignals = [
    ...latest.moods.filter((m) => isPositiveMood(m)),
    ...latest.cues.filter((c) => isPositiveCue(c)),
  ];
  if (evaluateCueEnergyMode(latest.moods, latest.cues) === 'energized') {
    const signalLabel = latestPositiveSignals.slice(0, 2).join(' & ');
    if (currentTimeSlot === 'evening' && latest.slot !== 'evening') {
      return `${slotDisplayName(latest.slot)} mood & energy looked bright (${signalLabel})—a prime evening for playful banter, a fun date idea, or shared adventure.`;
    }
    return `Uplifting tone logged in ${slotDisplayName(latest.slot)} (${signalLabel})—match her upbeat pace with something celebratory, playful, or phone-free.`;
  }

  if (currentTimeSlot === 'evening' && latest.slot !== 'evening') {
    if (hadThermalOrFog && hadMorningFatigueOrPoorSleep) {
      return 'Broken sleep or temperature shifts earlier today can compound evening exhaustion—cool the bedroom early, take over dinner, and keep tonight calm with zero expectations.';
    }
    if (hadAfternoonStress) {
      return `Because ${slotDisplayName(latest.slot).toLowerCase()} brought high stress or tension, treat tonight as a low-demand decompression window: handle dinner decisions yourself, keep conversation easy, and skip heavy logistics.`;
    }
    if (hadLowBattery || hadMorningFatigueOrPoorSleep) {
      return `Signals from earlier today point to lower energy carrying into tonight. Offer a quiet evening at home and handle evening chores before she has to ask.`;
    }
    return `Your ${slotDisplayName(latest.slot).toLowerCase()} check-in showed a steady baseline (${latest.moods.join(', ') || 'calm'})—check in warmly when you wind down tonight.`;
  }

  if (hadThermalOrFog) {
    return 'Earlier temperature shifts or brain fog logged today—keep decisions simple, double-check shared reminders gently, and prioritize cool, restful evening comfort.';
  }

  if (hadAfternoonStress && latest.slot === 'evening') {
    return 'Earlier work stress carried into tonight: focus on physical relief (handling dinner/cleanup) and calm presence rather than problem-solving.';
  }

  if (hadMorningFatigueOrPoorSleep && latest.slot !== 'morning') {
    return 'Rough sleep or fatigue started this morning—keep tonight unhurried and protect an earlier bedtime.';
  }

  return null;
}

export function ResponseGuideView({
  summary,
  todayLog,
  lifeStage,
  connectionStyles,
  preferencesProfile,
  vibe,
  theme,
}: ResponseGuideViewProps) {
  const predictedPhase = summary.currentEstimate.phase;
  const [selectedPhase, setSelectedPhase] = useState<CyclePhase>(predictedPhase);
  const [styleFilter, setStyleFilter] = useState<'all' | ConnectionStyleId>('all');

  useEffect(() => {
    setSelectedPhase(predictedPhase);
  }, [predictedPhase]);

  const stagePlaybook =
    lifeStage === 'perimenopause'
      ? PERIMENOPAUSE_PLAYBOOK
      : lifeStage === 'postmenopause'
        ? POSTMENOPAUSE_PLAYBOOK
        : null;
  const phasePlaybook = PHASE_PLAYBOOKS[selectedPhase];
  const playbook = stagePlaybook ?? phasePlaybook;
  const visuals = getPhaseVisuals(vibe, selectedPhase);
  const currentTimeSlot = getDefaultCheckInSlot();

  const { latest, earlier } = useMemo(
    () => getLatestCheckInForDay(todayLog),
    [todayLog]
  );

  const carryoverBridge = useMemo(
    () => (latest ? buildCarryoverBridge(latest, earlier, currentTimeSlot) : null),
    [latest, earlier, currentTimeSlot]
  );

  const todayTailoredCues = useMemo(() => {
    if (!latest) return [];
    const seen = new Set<string>();
    const results: Array<{
      triggerLabel: string;
      suggestion: string;
      sourceSlot: string;
    }> = [];

    // Prioritize most recent check-in first, then earlier slots
    const orderedEntries = [latest, ...[...earlier].reverse()];
    for (const entry of orderedEntries) {
      const sourceSlot = slotDisplayName(entry.slot);
      for (const mood of entry.moods) {
        const hit = MOOD_CUE_GUIDANCE[mood];
        if (hit && !seen.has(hit.triggerLabel)) {
          seen.add(hit.triggerLabel);
          results.push({ ...hit, sourceSlot });
        }
      }
      for (const cue of entry.cues) {
        const hit = MOOD_CUE_GUIDANCE[cue];
        if (hit && !seen.has(hit.triggerLabel)) {
          seen.add(hit.triggerLabel);
          results.push({ ...hit, sourceSlot });
        }
      }
    }
    return results;
  }, [latest, earlier]);

  const todayEnergyMode = useMemo(() => {
    if (!latest) return 'balanced';
    if (lifeStage === 'standard' && selectedPhase !== predictedPhase) {
      return 'balanced';
    }
    return evaluateCueEnergyMode(latest.moods, latest.cues);
  }, [latest, lifeStage, selectedPhase, predictedPhase]);

  const isEnergizedToday = todayEnergyMode === 'energized';
  const isSensitiveToday = todayEnergyMode === 'sensitive';

  const stylePlays = useMemo(
    () =>
      isEnergizedToday
        ? POSITIVE_CONNECTION_STYLE_PLAYS
        : isSensitiveToday
          ? SENSITIVE_CONNECTION_STYLE_PLAYS
          : getConnectionStylePlays(lifeStage, selectedPhase),
    [isEnergizedToday, isSensitiveToday, lifeStage, selectedPhase]
  );

  const touchSensitivityToday = useMemo(() => {
    const entries = [...earlier, ...(latest ? [latest] : [])];
    const allMoods = entries.flatMap((e) => e.moods);
    const allCues = entries.flatMap((e) => e.cues);
    return hasTouchSensitivityCues(allMoods, allCues);
  }, [latest, earlier]);

  const orderedStyleOptions = useMemo(() => {
    const filtered =
      styleFilter === 'all'
        ? CONNECTION_STYLE_OPTIONS
        : CONNECTION_STYLE_OPTIONS.filter((opt) => opt.id === styleFilter);

    return [...filtered].sort((a, b) => {
      const rank = (id: ConnectionStyleId) =>
        id === connectionStyles.primary
          ? 0
          : id === connectionStyles.secondary
            ? 1
            : 2;
      return rank(a.id) - rank(b.id);
    });
  }, [styleFilter, connectionStyles]);

  const primaryLabel = getConnectionStyleOption(connectionStyles.primary).label;
  const secondaryLabel = connectionStyles.secondary
    ? getConnectionStyleOption(connectionStyles.secondary).label
    : null;

  const contextualPrefs = useMemo(
    () =>
      pickContextualPreferences(preferencesProfile, {
        phase: selectedPhase,
        lifeStage,
        connectionStyles,
        todayLikes: todayLog?.likes ?? [],
        todayDislikes: todayLog?.dislikes ?? [],
        maxLikes: 3,
        maxDislikes: 3,
      }),
    [preferencesProfile, selectedPhase, lifeStage, connectionStyles, todayLog]
  );

  const todayRepairPlan = useMemo(() => {
    if (!latest) return null;
    const latestOffTrack = latest.partnerResponses.filter((r) =>
      isOffTrackResponse(r)
    );
    const earlierOffTrack = earlier.flatMap((e) =>
      e.partnerResponses.filter((r) => isOffTrackResponse(r))
    );
    const target =
      latestOffTrack.length > 0
        ? latestOffTrack
        : latest.partnerResponses.some((r) => !isOffTrackResponse(r))
          ? []
          : earlierOffTrack;
    if (target.length === 0) return null;
    return buildRepairGuidance({
      partnerResponses: target,
      connectionStyles,
      lifeStage,
      phase: selectedPhase,
      matchedLikes: contextualPrefs.matchedLikes,
      matchedDislikes: contextualPrefs.matchedDislikes,
      touchSensitive: touchSensitivityToday,
    });
  }, [
    latest,
    earlier,
    connectionStyles,
    lifeStage,
    selectedPhase,
    contextualPrefs.matchedLikes,
    contextualPrefs.matchedDislikes,
    touchSensitivityToday,
  ]);

  return (
    <div className="space-y-8">
      <section className={`rounded-xl border p-5 sm:p-7 ${theme.cardClass}`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className={`text-sm font-medium ${theme.mutedText}`}>
              {theme.copy.guideKicker}
            </p>
            <h1 className={`mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl text-balance ${theme.headingText}`}>
              {theme.copy.guideTitle}
            </h1>
            <p className={`mt-2 max-w-2xl text-base leading-relaxed ${theme.bodyText}`}>
              {lifeStage === 'postmenopause'
                ? 'Use daily energy, sleep quality, and mood observations to lower household friction and show up with well-timed care.'
                : lifeStage === 'perimenopause'
                  ? 'Prioritize sleep recovery, bedroom cooling, and calm patience when irregular hormonal shifts create sudden fatigue or brain fog.'
                  : 'Use cycle context to lower household friction and show up with well-timed care—never to dismiss her feelings or assume every mood comes from hormones.'}
            </p>
          </div>

          {lifeStage === 'standard' && (
            <div className="flex flex-wrap gap-2">
              {SELECTABLE_PHASES.map((phase) => {
                const isSelected = selectedPhase === phase;
                const isCurrent = predictedPhase === phase;
                return (
                  <button
                    key={phase}
                    type="button"
                    onClick={() => setSelectedPhase(phase)}
                    className={`min-h-[42px] rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
                      isSelected ? theme.activeChoice : theme.inactiveChoice
                    }`}
                  >
                    {phase === 'Uncertain' ? 'Baseline' : phase}
                    {isCurrent ? ' · Now' : ''}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className={`mt-6 border-t pt-5 ${theme.dividerClass}`}>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2
              className={`font-display text-2xl font-bold ${
                lifeStage === 'standard' ? visuals.textClass : theme.accentText
              }`}
            >
              {stagePlaybook
                ? stagePlaybook.title
                : phasePlaybook.phase === 'Uncertain'
                  ? 'Baseline Day-to-Day Playbook'
                  : `${phasePlaybook.phase} Window`}
            </h2>
            <span className={`text-sm font-medium ${theme.mutedText}`}>
              {playbook.windowSummary}
            </span>
          </div>
          <p className={`mt-2 max-w-3xl text-base leading-relaxed ${theme.bodyText}`}>
            {playbook.overview}
          </p>
        </div>
      </section>

      {latest && (
        <section className={`rounded-xl border p-5 sm:p-6 ${theme.accentBorderSoft} ${theme.accentBgSoft}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className={`h-5 w-5 shrink-0 ${theme.accentText}`} aria-hidden="true" />
              <h2 className={`font-display text-lg font-bold ${theme.headingText}`}>
                Real-Time Playbook · Latest Check-In: {slotDisplayName(latest.slot)}
              </h2>
            </div>
            <span className={`text-xs font-semibold ${theme.accentText}`}>
              Now: {slotDisplayName(currentTimeSlot)}
              {earlier.length > 0
                ? ` · Earlier logged: ${earlier.map((e) => slotDisplayName(e.slot)).join(', ')}`
                : ''}
            </span>
          </div>

          {carryoverBridge && (
            <p className={`mt-3 text-base font-medium leading-relaxed ${theme.headingText}`}>
              {carryoverBridge}
            </p>
          )}

          {todayRepairPlan && (
            <div className={`mt-4 rounded-lg border p-4 space-y-2 ${theme.cardClass}`}>
              <p
                className={`text-xs font-bold ${
                  theme.isDark ? 'text-amber-300' : 'text-rose-800'
                }`}
              >
                Practical Repair Step · Off-track logged today
              </p>
              <p className={`text-base font-bold ${theme.headingText}`}>
                {todayRepairPlan.headline}
              </p>
              <p className={`text-sm leading-relaxed ${theme.bodyText}`}>
                {todayRepairPlan.primaryStep}
              </p>
              <p className={`text-sm italic leading-relaxed ${theme.bodyText}`}>
                Try saying: {todayRepairPlan.trySaying}
              </p>
            </div>
          )}

          {todayTailoredCues.length > 0 && (
            <div className={`mt-4 grid grid-cols-1 gap-5 border-t pt-4 md:grid-cols-2 ${theme.dividerClass}`}>
              {todayTailoredCues.map((item) => (
                <div key={item.triggerLabel} className="space-y-1">
                  <p className={`text-sm font-bold ${theme.headingText}`}>
                    {item.triggerLabel}{' '}
                    <span className={`font-normal ${theme.mutedText}`}>
                      · from {item.sourceSlot}
                    </span>
                  </p>
                  <p className={`text-base leading-relaxed ${theme.bodyText}`}>
                    {item.suggestion}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className={`rounded-xl border p-5 sm:p-7 ${theme.cardClass}`}>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className={`flex items-center gap-2.5 ${theme.accentText}`}>
              <Sparkles className="h-5 w-5 shrink-0" aria-hidden="true" />
              <h3 className={`font-display text-lg font-bold ${theme.headingText}`}>
                Action Prompts by Connection Style
              </h3>
            </div>
            <p className={`mt-1 text-sm ${theme.mutedText}`}>
              {isEnergizedToday
                ? `Shifted to fun date ideas, playful banter & shared adventures based on today’s uplifting tone · Prioritizing ${primaryLabel}${secondaryLabel ? ` + ${secondaryLabel}` : ''}.`
                : isSensitiveToday
                  ? `Shifted to gentle reassurance & low-pressure support based on today’s sensitive cues · Prioritizing ${primaryLabel}${secondaryLabel ? ` + ${secondaryLabel}` : ''}.`
                  : `Best matches prioritized for ${primaryLabel}${secondaryLabel ? ` + ${secondaryLabel}` : ''} in this ${lifeStage === 'standard' ? 'window' : 'stage'}.`}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter suggestions by connection style"
            className="flex flex-wrap gap-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={styleFilter === 'all'}
              onClick={() => setStyleFilter('all')}
              className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
                styleFilter === 'all' ? theme.activeChoice : theme.inactiveChoice
              }`}
            >
              All Styles
            </button>
            {CONNECTION_STYLE_OPTIONS.map((opt) => {
              const active = styleFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStyleFilter(opt.id)}
                  className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
                    active ? theme.activeChoice : theme.inactiveChoice
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {(contextualPrefs.matchedLikes.length > 0 ||
          contextualPrefs.matchedDislikes.length > 0) && (
          <div className={`mt-4 rounded-lg border p-3.5 space-y-2 ${theme.subCardClass}`}>
            <p className={`text-xs font-bold ${theme.accentText}`}>
              Tailored to Her Likes &amp; Dislikes
              {contextualPrefs.hasPhaseMatch
                ? ` · Matched for ${selectedPhase}`
                : ''}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {contextualPrefs.matchedLikes.map((item) => (
                <span
                  key={item.id}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                    theme.isDark
                      ? 'border-emerald-700/80 bg-emerald-950/60 text-emerald-100'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-950'
                  }`}
                >
                  <span>Like: {item.text}</span>
                </span>
              ))}
              {contextualPrefs.matchedDislikes.map((item) => (
                <span
                  key={item.id}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                    theme.isDark
                      ? 'border-amber-700/70 bg-rose-950/50 text-amber-100'
                      : 'border-rose-300 bg-amber-50/90 text-rose-950'
                  }`}
                >
                  <span>Avoid: {item.text}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        <div
          className={`mt-5 grid grid-cols-1 gap-4 border-t pt-5 ${theme.dividerClass} ${
            orderedStyleOptions.length === 1 ? '' : 'md:grid-cols-2'
          }`}
        >
          {orderedStyleOptions.map((opt) => {
            const Icon = getConnectionStyleIcon(opt.id);
            const play = stylePlays[opt.id];
            const isPrimary = connectionStyles.primary === opt.id;
            const isSecondary = connectionStyles.secondary === opt.id;
            const isMatch = isPrimary || isSecondary;
            const showTouchSensitivity =
              opt.id === 'touch' &&
              (Boolean(play.sensitivityNote) || touchSensitivityToday);
            const scriptToShow = isMatch
              ? buildPersonalizedScript({
                  baseScript: play.trySaying,
                  styleId: opt.id,
                  matchedLikes: contextualPrefs.matchedLikes.slice(0, 2),
                  matchedDislikes: contextualPrefs.matchedDislikes.slice(0, 2),
                  tone: isEnergizedToday ? 'energized' : 'supportive',
                })
              : play.trySaying;

            return (
              <article
                key={opt.id}
                className={`rounded-lg border p-4 space-y-2 ${
                  isMatch
                    ? `${theme.accentBorderSoft} ${theme.accentBgSoft}`
                    : theme.subCardClass
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isMatch ? theme.accentText : theme.mutedText
                      }`}
                      aria-hidden="true"
                    />
                    <span className={`text-sm font-bold ${theme.headingText}`}>
                      {opt.label}
                    </span>
                  </div>

                  {isMatch && (
                    <span
                      className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${theme.cardClass} ${theme.accentText}`}
                    >
                      {isPrimary ? 'Best Match · Primary' : 'Best Match · Secondary'}
                    </span>
                  )}
                </div>

                <h4 className={`text-base font-semibold ${theme.headingText}`}>
                  {play.actionTitle}
                </h4>
                <p className={`text-sm leading-relaxed ${theme.bodyText}`}>
                  {play.actionDetail}
                </p>
                {isPrimary && contextualPrefs.matchedLikes.length > 0 && (
                  <p className={`text-xs font-medium leading-relaxed ${theme.accentText}`}>
                    Tailored to her likes:{' '}
                    {formatListNaturally(
                      contextualPrefs.matchedLikes.slice(0, 2).map((l) => l.text)
                    )}
                    {contextualPrefs.matchedDislikes.length > 0
                      ? ` · Avoid ${formatListNaturally(
                          contextualPrefs.matchedDislikes
                            .slice(0, 2)
                            .map((d) => d.text)
                        )}`
                      : ''}
                    .
                  </p>
                )}
                <p className={`text-sm italic leading-relaxed ${theme.bodyText}`}>
                  Try saying: {scriptToShow}
                </p>

                {showTouchSensitivity && (
                  <p className={`pt-1 text-xs leading-relaxed ${theme.mutedText}`}>
                    Sensitivity cue:{' '}
                    {touchSensitivityToday
                      ? 'Low-energy, warm, or overstimulated cues are logged today—check in softly first and keep touch light and zero-pressure.'
                      : play.sensitivityNote}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className={`rounded-xl border p-5 sm:p-7 ${theme.cardClass}`}>
        <div className={`flex items-center gap-2.5 ${theme.accentText}`}>
          <Gift className="h-5 w-5 shrink-0" aria-hidden="true" />
          <h3 className={`font-display text-lg font-bold ${theme.headingText}`}>
            {theme.copy.gesturesTitle}
          </h3>
        </div>
        <p className={`mt-1 text-sm ${theme.mutedText}`}>
          Simple, tangible ways to show care during this window—tailor to what she actually enjoys.
        </p>

        <div className={`mt-5 grid grid-cols-1 gap-x-8 gap-y-5 border-t pt-5 sm:grid-cols-2 ${theme.dividerClass}`}>
          {playbook.thoughtfulGestures.map((gesture) => (
            <div key={gesture.title} className="space-y-1">
              <h4 className={`text-base font-bold ${theme.headingText}`}>
                {gesture.title}
              </h4>
              <p className={`text-[15px] leading-relaxed ${theme.bodyText}`}>
                {gesture.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className={`rounded-xl border p-5 sm:p-6 ${theme.cardClass}`}>
          <div className={`flex items-center gap-2.5 ${theme.accentText}`}>
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h3 className={`font-display text-lg font-bold ${theme.headingText}`}>
              {theme.copy.practicalTitle}
            </h3>
          </div>
          <ul className={`mt-4 divide-y text-[15px] ${theme.divideListClass} ${theme.bodyText}`}>
            {playbook.practicalSupport.map((item) => (
              <li key={item} className="py-3.5 first:pt-0 last:pb-0 leading-relaxed">
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className={`rounded-xl border p-5 sm:p-6 ${theme.cardClass}`}>
          <div className={`flex items-center gap-2.5 ${theme.accentText}`}>
            <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h3 className={`font-display text-lg font-bold ${theme.headingText}`}>
              {theme.copy.promptsTitle}
            </h3>
          </div>
          <ul className={`mt-4 divide-y text-[15px] ${theme.divideListClass} ${theme.bodyText}`}>
            {playbook.checkInPrompts.map((prompt) => (
              <li key={prompt} className="py-3.5 first:pt-0 last:pb-0 leading-relaxed">
                {prompt}
              </li>
            ))}
          </ul>
        </section>

        <section className={`rounded-xl border p-5 sm:p-6 ${theme.cardClass}`}>
          <div className={`flex items-center gap-2.5 ${vibe === 'tactical' ? 'text-rose-400' : 'text-rose-700'}`}>
            <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h3 className={`font-display text-lg font-bold ${theme.headingText}`}>
              {theme.copy.avoidTitle}
            </h3>
          </div>
          <ul className={`mt-4 divide-y text-[15px] ${theme.divideListClass} ${theme.bodyText}`}>
            {contextualPrefs.matchedDislikes.length > 0 && (
              <li className="py-3.5 first:pt-0 last:pb-0 leading-relaxed font-medium">
                Saved dislikes to skip:{' '}
                {formatListNaturally(
                  contextualPrefs.matchedDislikes.map((d) => d.text)
                )}
                .
              </li>
            )}
            {playbook.whatToAvoid.map((item) => (
              <li key={item} className="py-3.5 first:pt-0 last:pb-0 leading-relaxed">
                {item}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className={`rounded-xl border p-5 sm:p-7 ${theme.cardClass}`}>
        <div className="flex items-start gap-3">
          <HeartHandshake className={`mt-0.5 h-5 w-5 shrink-0 ${theme.accentText}`} aria-hidden="true" />
          <div className={`space-y-2 text-[15px] leading-relaxed ${theme.bodyText}`}>
            <h3 className={`font-display text-lg font-bold ${theme.headingText}`}>
              Open Communication &amp; When to Seek Medical Support
            </h3>
            <p>
              Observations are most helpful when paired with direct, respectful conversation. When energy is steady, ask her what kinds of support actually feel helpful rather than guessing in silence.
            </p>
            <p className={theme.mutedText}>
              {stagePlaybook
                ? stagePlaybook.medicalNote
                : 'If you notice severe pre-menstrual mood distress (such as overwhelming hopelessness, panic, or rage), heavy bleeding, or pain that regularly disrupts work, sleep, or daily life, gently encourage a conversation with a physician or OB-GYN—conditions like PMDD, endometriosis, or anemia are treatable and deserve proper medical care.'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
