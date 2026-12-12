import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Gift,
  HeartHandshake,
  MessageCircle,
  ShieldAlert,
} from 'lucide-react';
import {
  MOOD_CUE_GUIDANCE,
  PERIMENOPAUSE_PLAYBOOK,
  PHASE_PLAYBOOKS,
  POSTMENOPAUSE_PLAYBOOK,
} from '../data/playbook';
import type {
  AppVibe,
  CheckInEntry,
  CheckInSlot,
  CyclePhase,
  CycleSummary,
  DailyLog,
  PartnerLifeStage,
} from '../types/cycle';
import {
  CHECK_IN_SLOTS,
  getDefaultCheckInSlot,
  getLatestCheckInForDay,
} from '../utils/cycleEngine';
import { getPhaseVisuals } from '../utils/phaseStyle';
import type { VibeTheme } from '../utils/vibeTheme';

interface ResponseGuideViewProps {
  summary: CycleSummary;
  todayLog: DailyLog | undefined;
  lifeStage: PartnerLifeStage;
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
        e.moods.includes('Stressed') ||
        e.moods.includes('Irritable')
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
  vibe,
  theme,
}: ResponseGuideViewProps) {
  const predictedPhase = summary.currentEstimate.phase;
  const [selectedPhase, setSelectedPhase] = useState<CyclePhase>(predictedPhase);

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
