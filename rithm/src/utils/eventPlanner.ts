import type {
  AlternativeDateSuggestion,
  ConnectionStyleId,
  ConnectionStylePreferences,
  CyclePhase,
  CycleSettings,
  CycleSummary,
  DailyLog,
  EventDateAssessment,
  EventPlanType,
  EventTimeWindow,
  FavoriteCategory,
  PartnerLifeStage,
  PartnerPreferencesProfile,
  TimingFitTier,
} from '../types/cycle';
import { getConnectionStyleOption, isPositiveCue, isPositiveMood } from '../data/options';
import {
  addDays,
  computeEffectiveCycleLength,
  estimateDayCycle,
  extractCycleStarts,
  parseLocalDate,
  toLocalDateString,
} from './cycleEngine';
import {
  formatListNaturally,
  pickByCategories,
  pickContextualPreferences,
} from './preferencesMatcher';

export const EVENT_TIME_WINDOWS: Array<{
  id: EventTimeWindow;
  label: string;
  shortHint: string;
}> = [
  { id: 'morning', label: 'Morning / Brunch', shortHint: 'Before noon' },
  { id: 'afternoon', label: 'Afternoon', shortHint: '12–5 PM' },
  { id: 'evening', label: 'Evening / Date Night', shortHint: '5 PM+' },
  { id: 'fullday', label: 'Full Day / Overnight', shortHint: 'All day' },
];

export const EVENT_PLAN_TYPES: Array<{
  id: EventPlanType;
  label: string;
  energyHint: string;
}> = [
  { id: 'cozy_in', label: 'Cozy Night In', energyHint: 'Low-pressure, home or quiet setup' },
  { id: 'dinner_out', label: 'Dinner / Drinks Out', energyHint: 'Reserved table, moderate pace' },
  { id: 'social_group', label: 'Social / Group Event', energyHint: 'Higher social battery' },
  { id: 'active_outdoors', label: 'Active / Outdoors', energyHint: 'Movement, hike, or outing' },
  { id: 'milestone_surprise', label: 'Big Milestone / Surprise', energyHint: 'High coordination & occasion' },
];

export function getTimeWindowLabel(id: EventTimeWindow): string {
  return EVENT_TIME_WINDOWS.find((item) => item.id === id)?.label ?? 'Evening / Date Night';
}

export function getPlanTypeLabel(id: EventPlanType): string {
  return EVENT_PLAN_TYPES.find((item) => item.id === id)?.label ?? 'Dinner / Drinks Out';
}

/**
 * Defaults to the upcoming Friday or Saturday relative to todayStr.
 */
export function getDefaultEventDate(todayStr: string): string {
  const dt = parseLocalDate(todayStr);
  const dow = dt.getDay(); // 0=Sun .. 5=Fri, 6=Sat
  if (dow === 5) return addDays(todayStr, 1); // Fri -> upcoming Sat
  if (dow === 6) return addDays(todayStr, 6); // Sat -> next Fri
  if (dow === 0) return addDays(todayStr, 5); // Sun -> upcoming Fri
  const daysUntilFri = 5 - dow;
  return addDays(todayStr, daysUntilFri);
}

interface PatternSignals {
  hasEveningDip: boolean;
  hasSleepCarryover: boolean;
  prePeriodFatigueRate: number;
  recentSensitiveRatio: number;
  recentPositiveRatio: number;
  recentLogCount: number;
}

function extractPatternSignals(
  logs: DailyLog[],
  summary: CycleSummary,
  todayStr: string
): PatternSignals {
  const hasEveningDip = summary.timeOfDayInsights.some(
    (item) =>
      item.id === 'luteal-evening-dip' ||
      item.focusSlot === 'evening' ||
      item.headline.toLowerCase().includes('evening')
  );
  const hasSleepCarryover = summary.timeOfDayInsights.some(
    (item) =>
      item.id === 'sleep-fog-carryover' ||
      item.headline.toLowerCase().includes('sleep') ||
      item.headline.toLowerCase().includes('fog')
  );

  const prePeriodFatigueRate = summary.prePeriodPatterns.reduce((max, p) => {
    if (
      p.label === 'Low energy / fatigue' ||
      p.label === 'Poor / restless sleep' ||
      p.label === 'Needs quiet / space' ||
      p.label === 'Irritability'
    ) {
      return Math.max(max, p.prePeriodRate);
    }
    return max;
  }, 0);

  const cutoff = addDays(todayStr, -14);
  const recentLogs = logs.filter((l) => l.date >= cutoff && l.date <= todayStr);
  let sensitiveCount = 0;
  let positiveCount = 0;

  for (const log of recentLogs) {
    const hasSensitiveCue = log.cues.some((c) => !isPositiveCue(c));
    const hasSensitiveMood = log.moods.some((m) => !isPositiveMood(m));
    const hasPositiveCue = log.cues.some((c) => isPositiveCue(c));
    const hasPositiveMood = log.moods.some((m) => isPositiveMood(m));

    if (hasSensitiveCue || hasSensitiveMood) sensitiveCount += 1;
    if (hasPositiveCue || hasPositiveMood) positiveCount += 1;
  }

  return {
    hasEveningDip,
    hasSleepCarryover,
    prePeriodFatigueRate,
    recentSensitiveRatio: recentLogs.length > 0 ? sensitiveCount / recentLogs.length : 0,
    recentPositiveRatio: recentLogs.length > 0 ? positiveCount / recentLogs.length : 0,
    recentLogCount: recentLogs.length,
  };
}

function getFitBadgeLabel(tier: TimingFitTier): string {
  switch (tier) {
    case 'prime':
      return 'Prime Window (Great Fit)';
    case 'adjustments':
      return 'Good With Adjustments';
    case 'low_bandwidth':
      return 'Low-Bandwidth Window (Keep It Cozy or Shift)';
  }
}

interface ScoredCandidate {
  fitTier: TimingFitTier;
  score: number;
  projectedPhase: CyclePhase;
  projectedCycleDay: number | null;
  verdictSummary: string;
  patternContextNote: string;
}

function evaluateCandidateDate(params: {
  targetDate: string;
  timeWindow: EventTimeWindow;
  planType: EventPlanType;
  lifeStage: PartnerLifeStage;
  logsByDate: Map<string, DailyLog>;
  cycleStarts: ReturnType<typeof extractCycleStarts>;
  effectiveLength: number;
  settings: CycleSettings;
  signals: PatternSignals;
}): ScoredCandidate {
  const {
    targetDate,
    timeWindow,
    planType,
    lifeStage,
    logsByDate,
    cycleStarts,
    effectiveLength,
    settings,
    signals,
  } = params;

  const estimate = estimateDayCycle(
    targetDate,
    logsByDate,
    cycleStarts,
    effectiveLength,
    settings
  );
  const phase = estimate.phase;
  const cycleDay = estimate.cycleDay;

  const isCozy = planType === 'cozy_in';
  const isSocialOrBig =
    planType === 'social_group' ||
    planType === 'milestone_surprise' ||
    planType === 'active_outdoors';
  const isFullDay = timeWindow === 'fullday';
  const isEvening = timeWindow === 'evening';
  const isMorningOrAfternoon = timeWindow === 'morning' || timeWindow === 'afternoon';

  if (lifeStage === 'standard') {
    if (phase === 'Follicular' || phase === 'Ovulation') {
      const phaseQualityBoost = phase === 'Ovulation' ? 0.45 : 0.3;
      if (isFullDay && planType === 'social_group' && signals.hasSleepCarryover) {
        return {
          fitTier: 'adjustments',
          score: 2.3 + phaseQualityBoost,
          projectedPhase: phase,
          projectedCycleDay: cycleDay,
          verdictSummary: `${phase} energy usually pairs well with plans, though your recent logs show sleep-sensitive days can still tire her out during marathon group schedules.`,
          patternContextNote: `Pattern note: Recent sleep-fog carryover suggests keeping an afternoon breather or early exit open.`,
        };
      }
      if (isEvening && signals.hasEveningDip && planType === 'social_group') {
        return {
          fitTier: 'adjustments',
          score: 2.35 + phaseQualityBoost,
          projectedPhase: phase,
          projectedCycleDay: cycleDay,
          verdictSummary: `Strong baseline ${phase.toLowerCase()} window for connection, though her evening bandwidth can dip after long social stretches—aim for an earlier start.`,
          patternContextNote: `Pattern note: Logged evening fatigue patterns suggest wrapping social plans before late night.`,
        };
      }

      const planDescriptor = isCozy
        ? 'a warm, deeply connected night in'
        : planType === 'active_outdoors'
          ? 'getting outdoors or doing something active together'
          : planType === 'social_group'
            ? 'social plans and higher-energy time with friends'
            : planType === 'milestone_surprise'
              ? 'a memorable milestone or thoughtful surprise'
              : 'a lively dinner or drinks out';

      return {
        fitTier: 'prime',
        score: 3.1 + phaseQualityBoost,
        projectedPhase: phase,
        projectedCycleDay: cycleDay,
        verdictSummary: `Her projected ${phase} window${cycleDay ? ` (Est. Day ${cycleDay})` : ''} typically brings steadier energy, upbeat mood, and social stamina—ideal for ${planDescriptor}.`,
        patternContextNote:
          signals.recentPositiveRatio >= 0.4
            ? 'Pattern note: Recent check-ins confirm positive momentum during similar higher-energy windows.'
            : 'Pattern note: Historically a forgiving window for spontaneous plans and fuller schedules.',
      };
    }

    if (phase === 'Late Luteal') {
      if (isCozy && !isFullDay) {
        return {
          fitTier: 'adjustments',
          score: 2.25,
          projectedPhase: phase,
          projectedCycleDay: cycleDay,
          verdictSummary: `Late Luteal${cycleDay ? ` (Est. Day ${cycleDay})` : ''} often brings lower social battery and evening sensitivity, so a Cozy Night In is a smart call—just take prep and cleanup completely off her plate.`,
          patternContextNote:
            signals.hasEveningDip || signals.prePeriodFatigueRate >= 0.4
              ? 'Pattern note: Your logs point to noticeable pre-period evening dips, making low-stimulation comfort at home much better than going out.'
              : 'Pattern note: Keeping expectations light and home-based matches this pre-period stretch well.',
        };
      }

      return {
        fitTier: 'low_bandwidth',
        score: isCozy ? 1.5 : 1.0,
        projectedPhase: phase,
        projectedCycleDay: cycleDay,
        verdictSummary: `Projected Late Luteal window${cycleDay ? ` (Est. Day ${cycleDay})` : ''}—her energy, sensory tolerance, and social bandwidth often run thinner right before her period. ${
          isFullDay || isSocialOrBig
            ? 'A heavy schedule, crowd, or big surprise may feel draining rather than fun.'
            : 'Going out can feel rushed or overstimulating if she is already running on empty.'
        }`,
        patternContextNote:
          signals.hasEveningDip
            ? 'Pattern note: Logged evening dips in Late Luteal make earlier or lower-key plans noticeably smoother.'
            : signals.prePeriodFatigueRate >= 0.4
              ? 'Pattern note: Pre-period fatigue/space cues show up frequently in your history around these days.'
              : 'Pattern note: Shifting a few days forward or scaling down to comfort-first usually lands much better.',
      };
    }

    if (phase === 'Menstrual') {
      if (isCozy && !isFullDay) {
        return {
          fitTier: 'adjustments',
          score: 2.15,
          projectedPhase: phase,
          projectedCycleDay: cycleDay,
          verdictSummary: `Projected Menstrual window${cycleDay ? ` (Est. Day ${cycleDay})` : ''}—keeping plans as a relaxed Cozy Night In works well as long as physical effort is near zero and she can rest anytime.`,
          patternContextNote:
            'Pattern note: Day 1–4 usually favors warmth, zero chores, and zero hosting or travel pressure.',
        };
      }

      return {
        fitTier: 'low_bandwidth',
        score: 0.9,
        projectedPhase: phase,
        projectedCycleDay: cycleDay,
        verdictSummary: `Projected Menstrual window${cycleDay ? ` (Est. Day ${cycleDay})` : ''}—cramps, lower stamina, and physical recovery often make ${
          planType === 'active_outdoors'
            ? 'active outdoor plans'
            : planType === 'social_group'
              ? 'group socializing'
              : isFullDay
                ? 'full-day itineraries'
                : 'dressing up and heading out'
        } tough to enjoy.`,
        patternContextNote:
          'Pattern note: Once bleeding tapers off toward Follicular days, energy and comfort typically bounce back noticeably.',
      };
    }

    // Uncertain phase (no anchor logged yet)
    return {
      fitTier: 'adjustments',
      score: 2.0,
      projectedPhase: 'Uncertain',
      projectedCycleDay: null,
      verdictSummary: `Cycle anchor not calibrated yet—no period start date is logged to project her exact window, so build in flexible pacing and an easy backup plan.`,
      patternContextNote:
        signals.recentLogCount > 0
          ? `Pattern note: Based on ${signals.recentLogCount} recent check-in days, keep evening demands balanced until a cycle start is logged.`
          : 'Pattern note: Logging her next period start will unlock phase-specific timing projections here.',
    };
  }

  if (lifeStage === 'perimenopause') {
    const elevatedSleepOrThermal =
      signals.hasSleepCarryover || signals.recentSensitiveRatio >= 0.35;

    if (isCozy || (isMorningOrAfternoon && !isSocialOrBig)) {
      const fitTier: TimingFitTier = elevatedSleepOrThermal ? 'adjustments' : 'prime';
      return {
        fitTier,
        score: fitTier === 'prime' ? 3.1 : 2.35,
        projectedPhase: phase,
        projectedCycleDay: null,
        verdictSummary:
          fitTier === 'prime'
            ? `${getTimeWindowLabel(timeWindow)} pacing with ${getPlanTypeLabel(planType).toLowerCase()} fits Perimenopause rhythm nicely—daytime clarity and low-pressure comfort leave room for fluctuating sleep.`
            : `Good choice for Perimenopause—${getTimeWindowLabel(timeWindow).toLowerCase()} and ${getPlanTypeLabel(planType).toLowerCase()} keep sensory load manageable alongside recent sleep or thermal shifts.`,
        patternContextNote: signals.hasSleepCarryover
          ? 'Pattern note: Recent logs show restless sleep carrying into the day—keep temperature comfort and flexibility first.'
          : 'Pattern note: Perimenopause energy varies week to week; low-friction comfort plans consistently feel safest.',
      };
    }

    if (
      elevatedSleepOrThermal &&
      (isSocialOrBig || isFullDay || (isEvening && planType === 'dinner_out'))
    ) {
      return {
        fitTier: 'low_bandwidth',
        score: 1.35,
        projectedPhase: phase,
        projectedCycleDay: null,
        verdictSummary: `Recent logs show recurring sleep, thermal, or fatigue signals—high-output ${getPlanTypeLabel(planType).toLowerCase()} during ${getTimeWindowLabel(timeWindow).toLowerCase()} may stretch her bandwidth.`,
        patternContextNote:
          'Pattern note: Shifting toward daytime hours or keeping a cozy home backup makes Perimenopause evenings feel much more relaxed.',
      };
    }

    return {
      fitTier: 'adjustments',
      score: 2.2,
      projectedPhase: phase,
      projectedCycleDay: null,
      verdictSummary: `Works well with comfort-first adjustments—since Perimenopause energy and sleep fluctuate unpredictably, choose breathable venues, earlier times, and a zero-guilt pivot option.`,
      patternContextNote:
        signals.hasEveningDip
          ? 'Pattern note: Evening dips appear in your logs, so aim for an earlier reservation or shorter social window.'
          : 'Pattern note: Build in quiet buffer time beforehand so she does not feel rushed.',
    };
  }

  // Post-Menopause wellness & pulse based
  const highFatiguePulse =
    signals.recentSensitiveRatio >= 0.45 && signals.recentLogCount >= 4;

  if (highFatiguePulse && (isSocialOrBig || isFullDay)) {
    return {
      fitTier: 'low_bandwidth',
      score: 1.4,
      projectedPhase: phase,
      projectedCycleDay: null,
      verdictSummary: `Recent check-ins show heavier fatigue or restless sleep streaks—a demanding ${getPlanTypeLabel(planType).toLowerCase()} or full-day schedule may feel like too much right now.`,
      patternContextNote:
        'Pattern note: Scaling back to a cozy evening or unhurried morning brunch matches her recent wellness pulse better.',
    };
  }

  if (
    isCozy ||
    isMorningOrAfternoon ||
    (!signals.hasEveningDip && !isFullDay)
  ) {
    return {
      fitTier: 'prime',
      score: 3.15,
      projectedPhase: phase,
      projectedCycleDay: null,
      verdictSummary: `Great fit for her current wellness rhythm—${getPlanTypeLabel(planType).toLowerCase()} in the ${getTimeWindowLabel(timeWindow).toLowerCase()} slot aligns cleanly with steady connection and shared time.`,
      patternContextNote:
        signals.recentPositiveRatio >= 0.4
          ? 'Pattern note: Recent logs show warm, steady momentum for unhurried dates together.'
          : 'Pattern note: Focused presence and thoughtful comfort will make this feel effortless.',
    };
  }

  return {
    fitTier: 'adjustments',
    score: 2.3,
    projectedPhase: phase,
    projectedCycleDay: null,
    verdictSummary: `Solid timing with gentle pacing—your recent logs hint at evening wind-down or multi-day fatigue, so protect rest earlier in the day and skip tight schedules.`,
    patternContextNote:
      'Pattern note: Keeping travel simple and finishing at a relaxed hour preserves energy.',
  };
}

function findBetterDates(params: {
  selectedDate: string;
  todayStr: string;
  selectedResult: ScoredCandidate;
  timeWindow: EventTimeWindow;
  planType: EventPlanType;
  lifeStage: PartnerLifeStage;
  logsByDate: Map<string, DailyLog>;
  cycleStarts: ReturnType<typeof extractCycleStarts>;
  effectiveLength: number;
  settings: CycleSettings;
  signals: PatternSignals;
}): AlternativeDateSuggestion[] {
  const {
    selectedDate,
    todayStr,
    selectedResult,
    timeWindow,
    planType,
    lifeStage,
    logsByDate,
    cycleStarts,
    effectiveLength,
    settings,
    signals,
  } = params;

  const candidates: Array<
    AlternativeDateSuggestion & { rankScore: number }
  > = [];

  for (let delta = -7; delta <= 7; delta++) {
    if (delta === 0) continue;
    const candidateDate = addDays(selectedDate, delta);
    if (candidateDate < todayStr) continue;

    const evalRes = evaluateCandidateDate({
      targetDate: candidateDate,
      timeWindow,
      planType,
      lifeStage,
      logsByDate,
      cycleStarts,
      effectiveLength,
      settings,
      signals,
    });

    // Only suggest strictly better tiers when current is not prime,
    // or within standard cycle, surface Prime / better phase windows within ±7 days.
    const tierOrder: Record<TimingFitTier, number> = {
      low_bandwidth: 0,
      adjustments: 1,
      prime: 2,
    };

    const isStrictlyBetter =
      tierOrder[evalRes.fitTier] > tierOrder[selectedResult.fitTier] ||
      (evalRes.fitTier === 'prime' && evalRes.score > selectedResult.score + 0.05);

    if (!isStrictlyBetter) continue;

    const dow = parseLocalDate(candidateDate).getDay();
    const isWeekend = dow === 0 || dow === 5 || dow === 6;
    const distancePenalty = Math.abs(delta) * 0.015;
    const rankScore = evalRes.score + (isWeekend ? 0.12 : 0) - distancePenalty;

    let reason = '';
    if (lifeStage === 'standard' && evalRes.projectedPhase !== 'Uncertain') {
      reason = `${evalRes.projectedPhase}${evalRes.projectedCycleDay ? ` · Est. Day ${evalRes.projectedCycleDay}` : ''}`;
    } else if (isWeekend) {
      reason = 'Weekend breathing room + better energy fit';
    } else {
      reason = 'Higher-fit pacing window';
    }

    candidates.push({
      date: candidateDate,
      phase: evalRes.projectedPhase,
      cycleDay: evalRes.projectedCycleDay,
      fitTier: evalRes.fitTier,
      fitBadge: getFitBadgeLabel(evalRes.fitTier),
      reason,
      rankScore,
    });
  }

  candidates.sort((a, b) => b.rankScore - a.rankScore);

  // Pick up to 3 well-spaced top dates (avoiding 3 identical adjacent weekdays when another peak day exists)
  const picked: AlternativeDateSuggestion[] = [];
  for (const cand of candidates) {
    if (picked.length >= 3) break;
    picked.push({
      date: cand.date,
      phase: cand.phase,
      cycleDay: cand.cycleDay,
      fitTier: cand.fitTier,
      fitBadge: cand.fitBadge,
      reason: cand.reason,
    });
  }

  return picked.sort((a, b) => a.date.localeCompare(b.date));
}

function buildStyleAction(params: {
  styleId: ConnectionStyleId;
  fitTier: TimingFitTier;
  planType: EventPlanType;
  matchedLikes: string[];
  byCategory: Record<FavoriteCategory, string[]>;
}): string {
  const { styleId, fitTier, planType, matchedLikes, byCategory } = params;
  const treatOrDrink = byCategory.treats[0] ?? byCategory.drinks[0] ?? matchedLikes[0];
  const foodOrSpot =
    fitTier === 'low_bandwidth' || planType === 'cozy_in'
      ? byCategory.foods[0] ?? byCategory.restaurants[0]
      : byCategory.restaurants[0] ?? byCategory.foods[0];
  const activityHint = byCategory.activities[0];

  switch (styleId) {
    case 'words':
      return fitTier === 'low_bandwidth'
        ? `Take pressure off beforehand with reassuring words, and share a short two-line note telling her you just want an easy, restorative ${planType === 'cozy_in' ? 'night' : 'time'} together.`
        : `Tell her directly earlier in the day why you’re excited for this time with her—and drop a specific compliment before you leave or sit down.`;
    case 'acts':
      if (fitTier === 'low_bandwidth' || planType === 'cozy_in') {
        const takeoutPart = foodOrSpot ? `order ${foodOrSpot}` : 'arrange dinner/delivery';
        const activityPart = activityHint ? ` and prep for ${activityHint}` : '';
        return `Handle every single logistic before it starts: ${takeoutPart}, clear the kitchen${activityPart}, and leave zero decisions on her plate.`;
      }
      return foodOrSpot
        ? `Reserve ${foodOrSpot}, confirm parking or rides, and handle evening chores beforehand so she simply steps into a ready-made plan.`
        : `Book reservations, confirm parking/rides, and handle evening chores beforehand so she simply steps into a ready-made plan.`;
    case 'time':
      return fitTier === 'low_bandwidth'
        ? `Keep phones out of sight and give her calm, unhurried presence${activityHint ? ` over ${activityHint}` : ''} without forcing big conversation.`
        : `Silence notifications and protect a dedicated distraction-free window${activityHint ? ` with ${activityHint}` : ''} so she gets your full attention from start to finish.`;
    case 'touch':
      return fitTier === 'low_bandwidth'
        ? `Lead with gentle warmth—offer a slow shoulder or foot rub, warm blanket, or quiet cuddle without assuming anything extra if she feels overstimulated or sore.`
        : `Reach for her hand while walking or heading out, greet her with a real unhurried hug, and stay physically close through the evening.`;
    case 'gifts':
      return treatOrDrink
        ? `Surprise her with ${treatOrDrink} ready at the start or waiting afterward—pulling directly from her Favorites Cheatsheet makes the plan feel personal.`
        : `Bring one small, specific token (a favorite drink, pastry, or handwritten card) that proves you remembered her taste ahead of time.`;
  }
}

function buildEventPlaybook(params: {
  timeWindow: EventTimeWindow;
  planType: EventPlanType;
  fitTier: TimingFitTier;
  projectedPhase: CyclePhase;
  lifeStage: PartnerLifeStage;
  connectionStyles: ConnectionStylePreferences;
  matchedLikes: string[];
  matchedDislikes: string[];
  byCategory: Record<FavoriteCategory, string[]>;
}): {
  pacingAndVenueTip: string;
  howToShowUpBest: string;
  whatToSayBeforehand: string;
} {
  const {
    timeWindow,
    planType,
    fitTier,
    lifeStage,
    connectionStyles,
    matchedLikes,
    matchedDislikes,
    byCategory,
  } = params;

  const likesText = formatListNaturally(matchedLikes);
  const dislikesText = formatListNaturally(matchedDislikes);
  const favRestaurant = byCategory.restaurants[0];
  const favDrink = byCategory.drinks[0];
  const favFood = byCategory.foods[0];
  const favActivity = byCategory.activities[0];
  const favTreat = byCategory.treats[0];

  // 1. Pacing & Venue Tip explicitly matched to planType, fitTier & Her Favorites categories
  let basePacing = '';
  let categoryCue = '';

  if (fitTier === 'low_bandwidth' || planType === 'cozy_in') {
    basePacing =
      planType === 'cozy_in'
        ? 'Keep lights warm, transition to pajamas early, and finish any kitchen or setup chores before she sits down.'
        : `With lower energy or social bandwidth projected, keep this extra low-key—either shift earlier in ${getTimeWindowLabel(timeWindow).toLowerCase()} or pivot smoothly into a cozy night in.`;

    const cozyOrder = formatListNaturally(
      [favFood, favDrink].filter((v): v is string => Boolean(v))
    );
    if (cozyOrder && favActivity) {
      categoryCue = ` From Her Favorites: order ${cozyOrder} and pair it with ${favActivity}.`;
    } else if (cozyOrder) {
      categoryCue = ` From Her Favorites: keep it cozy by ordering ${cozyOrder}.`;
    } else if (favActivity) {
      categoryCue = ` From Her Favorites: pair a relaxed meal with ${favActivity}.`;
    }
  } else if (planType === 'dinner_out') {
    basePacing =
      fitTier === 'adjustments'
        ? lifeStage === 'perimenopause'
          ? 'Pick a temperature-comfortable table (patio breeze or quieter booth) and avoid packing errands right beforehand.'
          : 'Choose a comfortable, quieter table over a crowded bar, book an unhurried slot, and keep buffer time before heading out.'
        : 'Great timing for an unhurried night out—lock in the reservation early and leave time for a stroll afterward.';

    if (favRestaurant && favDrink) {
      categoryCue = ` From Her Favorites: book ${favRestaurant} and start the evening with ${favDrink}.`;
    } else if (favRestaurant) {
      categoryCue = ` From Her Favorites: reserve a table at ${favRestaurant}.`;
    } else if (favDrink) {
      categoryCue = ` From Her Favorites: pick a spot where she can order ${favDrink}.`;
    }
  } else if (planType === 'active_outdoors' || timeWindow === 'morning') {
    basePacing =
      fitTier === 'adjustments'
        ? 'Keep the pace unhurried with an easy coffee stop and a built-in rest window.'
        : 'Lean into fresh air and relaxed movement while energy is steady.';
    const dayCombo = formatListNaturally(
      [favActivity, favRestaurant, favDrink].filter((v): v is string => Boolean(v)).slice(0, 2)
    );
    if (dayCombo) {
      categoryCue = ` From Her Favorites: build around ${dayCombo}.`;
    }
  } else if (planType === 'milestone_surprise') {
    basePacing =
      fitTier === 'adjustments'
        ? 'Keep the celebration personal rather than overly scheduled—leave breathing room before and after.'
        : 'Strong window for an intentional milestone—handle every detail in advance so she feels celebrated effortlessly.';
    const milestoneCombo = formatListNaturally(
      [favRestaurant, favTreat, favActivity].filter((v): v is string => Boolean(v)).slice(0, 2)
    );
    if (milestoneCombo) {
      categoryCue = ` From Her Favorites: center the celebration on ${milestoneCombo}.`;
    }
  } else {
    basePacing =
      fitTier === 'adjustments'
        ? 'Drive separately or set a relaxed 90-minute cap so you can slip out smoothly before energy dips.'
        : 'Great timing to lean into social plans with friends or try somewhere lively together.';
    if (favDrink || favActivity) {
      categoryCue = ` From Her Favorites: anchor the plan around ${formatListNaturally(
        [favDrink, favActivity].filter((v): v is string => Boolean(v))
      )}.`;
    }
  }

  let preferenceSentence = '';
  if (!categoryCue && likesText) {
    preferenceSentence = ` Build around her saved favorites (${likesText}).`;
  }
  if (dislikesText) {
    preferenceSentence += ` Intentionally steer clear of ${dislikesText}.`;
  }

  const pacingAndVenueTip = `${basePacing}${categoryCue}${preferenceSentence}`;

  // 2. How to Show Up Best (Primary + optional Secondary Connection Style)
  const primaryAction = buildStyleAction({
    styleId: connectionStyles.primary,
    fitTier,
    planType,
    matchedLikes,
    byCategory,
  });
  let howToShowUpBest = primaryAction;
  if (connectionStyles.secondary && connectionStyles.secondary !== connectionStyles.primary) {
    const secOption = getConnectionStyleOption(connectionStyles.secondary);
    const secondaryAction = buildStyleAction({
      styleId: connectionStyles.secondary,
      fitTier,
      planType,
      matchedLikes,
      byCategory,
    });
    howToShowUpBest = `${primaryAction} Bonus (${secOption.shortLabel}): ${secondaryAction}`;
  }

  // 3. What to Say Beforehand
  const primaryStyle = connectionStyles.primary;
  let whatToSayBeforehand = '';
  if (fitTier === 'low_bandwidth') {
    const cozyIdea = favFood
      ? `${favFood}${favActivity ? ` and ${favActivity}` : ''}`
      : 'takeout and a cozy night in';
    if (primaryStyle === 'acts') {
      whatToSayBeforehand = `“I’ve got dinner and everything else covered—if heading out feels like too much that day, say the word and we’ll do ${cozyIdea} in sweats with zero effort.”`;
    } else if (primaryStyle === 'words') {
      whatToSayBeforehand = `“Really looking forward to spending time with you—just know there’s zero pressure to keep up a big plan if you’d rather stay home with ${cozyIdea}.”`;
    } else {
      whatToSayBeforehand = `“We’ve got plans on the calendar, and if your energy feels lower that day, we can effortlessly swap to ${cozyIdea}—your call completely.”`;
    }
  } else if (fitTier === 'prime') {
    if (planType === 'dinner_out' && (favRestaurant || favDrink)) {
      const spotMention = favRestaurant
        ? favRestaurant
        : 'our favorite spot';
      const drinkMention = favDrink ? ` and a ${favDrink}` : '';
      whatToSayBeforehand = `“Looking forward to ${getTimeWindowLabel(timeWindow).toLowerCase()} with you—thinking we head to ${spotMention}${drinkMention} and leave the phones tucked away.”`;
    } else if (planType === 'cozy_in' && (favFood || favActivity)) {
      const cozyLine = formatListNaturally(
        [favFood, favActivity].filter((v): v is string => Boolean(v))
      );
      whatToSayBeforehand = `“How about we skip crowds and do ${cozyLine} at home? I’ll handle everything beforehand.”`;
    } else if (likesText) {
      whatToSayBeforehand = `“Looking forward to ${getTimeWindowLabel(timeWindow).toLowerCase()} with you—thinking we line up ${likesText} and leave the phones tucked away.”`;
    } else if (primaryStyle === 'gifts') {
      whatToSayBeforehand =
        '“Got a small surprise lined up for our plans—all you have to do is show up and enjoy yourself.”';
    } else {
      whatToSayBeforehand =
        '“Cannot wait for some real uninterrupted time together—I’ve handled the details so we can just relax and have fun.”';
    }
  } else {
    if (planType === 'cozy_in' && (favFood || favActivity)) {
      const cozyLine = formatListNaturally(
        [favFood, favActivity].filter((v): v is string => Boolean(v))
      );
      whatToSayBeforehand = `“Kept tonight super relaxed—thinking ${cozyLine} at home with zero rush.”`;
    } else if (dislikesText) {
      whatToSayBeforehand = `“Kept our plans super easy—no ${dislikesText}, plenty of breathing room, and we can go totally at your pace.”`;
    } else {
      whatToSayBeforehand =
        '“Everything’s set up so it feels relaxed and unhurried—if we want to wrap early or take a quiet detour, we’re completely flexible.”';
    }
  }

  return {
    pacingAndVenueTip,
    howToShowUpBest,
    whatToSayBeforehand,
  };
}

export function evaluateEventDate(params: {
  targetDate: string;
  timeWindow: EventTimeWindow;
  planType: EventPlanType;
  logs: DailyLog[];
  settings: CycleSettings;
  summary: CycleSummary;
  lifeStage: PartnerLifeStage;
  connectionStyles: ConnectionStylePreferences;
  preferencesProfile: PartnerPreferencesProfile;
  todayStr?: string;
}): EventDateAssessment {
  const todayStr = params.todayStr ?? toLocalDateString(new Date());
  const logsByDate = new Map(params.logs.map((l) => [l.date, l]));
  const cycleStarts = extractCycleStarts(params.logs);
  const { effectiveLength } = computeEffectiveCycleLength(cycleStarts, params.settings);
  const signals = extractPatternSignals(params.logs, params.summary, todayStr);

  const selectedResult = evaluateCandidateDate({
    targetDate: params.targetDate,
    timeWindow: params.timeWindow,
    planType: params.planType,
    lifeStage: params.lifeStage,
    logsByDate,
    cycleStarts,
    effectiveLength,
    settings: params.settings,
    signals,
  });

  const betterDates = findBetterDates({
    selectedDate: params.targetDate,
    todayStr,
    selectedResult,
    timeWindow: params.timeWindow,
    planType: params.planType,
    lifeStage: params.lifeStage,
    logsByDate,
    cycleStarts,
    effectiveLength,
    settings: params.settings,
    signals,
  });

  const preferredCategories: FavoriteCategory[] =
    selectedResult.fitTier === 'low_bandwidth' || params.planType === 'cozy_in'
      ? ['foods', 'activities', 'drinks', 'treats']
      : params.planType === 'dinner_out'
        ? ['restaurants', 'drinks', 'activities']
        : params.planType === 'milestone_surprise'
          ? ['treats', 'restaurants', 'activities']
          : ['activities', 'restaurants', 'drinks', 'foods'];

  const byCategory = pickByCategories(
    params.preferencesProfile,
    ['foods', 'drinks', 'restaurants', 'activities', 'treats'],
    2
  );

  const { matchedLikes, matchedDislikes } = pickContextualPreferences(
    params.preferencesProfile,
    {
      phase: selectedResult.projectedPhase,
      lifeStage: params.lifeStage,
      connectionStyles: params.connectionStyles,
      preferredCategories,
      maxLikes: 3,
      maxDislikes: 2,
    }
  );

  const likedStrings = matchedLikes.map((item) => item.text);
  const dislikedStrings = matchedDislikes.map((item) => item.text);

  const playbook = buildEventPlaybook({
    timeWindow: params.timeWindow,
    planType: params.planType,
    fitTier: selectedResult.fitTier,
    projectedPhase: selectedResult.projectedPhase,
    lifeStage: params.lifeStage,
    connectionStyles: params.connectionStyles,
    matchedLikes: likedStrings,
    matchedDislikes: dislikedStrings,
    byCategory,
  });

  const disclaimer =
    params.lifeStage === 'standard'
      ? 'Cycle projections are directional estimates—sleep, stress, travel, or natural variation can shift a window by a few days.'
      : params.lifeStage === 'perimenopause'
        ? 'Perimenopause sleep and energy patterns can shift rapidly—treat this as a flexible planning guide rather than a rigid forecast.'
        : 'Pattern cues are directional guides based on logged check-ins—always follow how she is feeling that day.';

  return {
    date: params.targetDate,
    timeWindow: params.timeWindow,
    planType: params.planType,
    projectedPhase: selectedResult.projectedPhase,
    projectedCycleDay: selectedResult.projectedCycleDay,
    fitTier: selectedResult.fitTier,
    fitBadge: getFitBadgeLabel(selectedResult.fitTier),
    verdictSummary: selectedResult.verdictSummary,
    patternContextNote: selectedResult.patternContextNote,
    betterDates,
    playbook,
    matchedLikes: likedStrings,
    matchedDislikes: dislikedStrings,
    disclaimer,
  };
}
