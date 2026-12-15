import type {
  AppVibe,
  ConnectionStyleId,
  ConnectionStylePreferences,
  CyclePhase,
  CycleSettings,
  CycleStartInfo,
  DailyLog,
  EnrichedMilestone,
  MilestonePreset,
  PartnerLifeStage,
  PartnerPreferencesProfile,
  RelationshipMilestone,
} from '../types/cycle';
import {
  DEFAULT_CONNECTION_STYLES,
  getConnectionStyleOption,
} from '../data/options';
import {
  diffDays,
  estimateDayCycle,
  parseLocalDate,
  toLocalDateString,
} from './cycleEngine';
import {
  buildMilestonePreferenceIdeas,
  EMPTY_PREFERENCES_PROFILE,
} from './preferencesMatcher';

export const MILESTONE_PRESETS: MilestonePreset[] = [
  'Birthday',
  'Anniversary',
  'Day We Met',
  'First Date',
  'First Kiss',
  'Engagement / Wedding',
  'Custom',
];

function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function buildSafeYearDate(year: number, monthIndex: number, day: number): string {
  // Handle Feb 29 on non-leap years gracefully
  const candidate = new Date(year, monthIndex, day, 12, 0, 0, 0);
  if (candidate.getMonth() !== monthIndex) {
    return toLocalDateString(new Date(year, monthIndex, 28, 12, 0, 0, 0));
  }
  return toLocalDateString(candidate);
}

export function computeNextOccurrence(
  dateStr: string,
  repeatsAnnually: boolean,
  referenceDateStr: string,
  preset?: MilestonePreset
): {
  nextOccurrenceDate: string;
  nextOccurrenceYear: number;
  daysUntil: number;
  celebratingLabel: string;
} {
  const orig = parseLocalDate(dateStr);
  const ref = parseLocalDate(referenceDateStr);
  const origYear = orig.getFullYear();
  const origMonth = orig.getMonth();
  const origDay = orig.getDate();

  if (!repeatsAnnually || dateStr >= referenceDateStr) {
    const daysUntil = diffDays(referenceDateStr, dateStr);
    return {
      nextOccurrenceDate: dateStr,
      nextOccurrenceYear: origYear,
      daysUntil,
      celebratingLabel:
        origYear > ref.getFullYear() || dateStr >= referenceDateStr
          ? 'Upcoming milestone'
          : 'Past date',
    };
  }

  // Annual recurrence from an original past date
  let targetYear = ref.getFullYear();
  let candidateStr = buildSafeYearDate(targetYear, origMonth, origDay);
  if (candidateStr < referenceDateStr) {
    targetYear += 1;
    candidateStr = buildSafeYearDate(targetYear, origMonth, origDay);
  }

  const daysUntil = diffDays(referenceDateStr, candidateStr);
  const yearsCount = targetYear - origYear;

  let celebratingLabel = '1 year';
  if (preset === 'Birthday') {
    celebratingLabel =
      yearsCount >= 2 ? `${formatOrdinal(yearsCount)} birthday` : 'Upcoming milestone';
  } else if (yearsCount > 1) {
    celebratingLabel = `${yearsCount} years`;
  } else if (yearsCount === 1) {
    celebratingLabel = '1 year';
  } else {
    // Same year fallback
    const monthsDiff = Math.max(
      1,
      (targetYear - origYear) * 12 + (origMonth - ref.getMonth())
    );
    celebratingLabel = monthsDiff === 1 ? '1 month' : `${monthsDiff} months`;
  }

  return {
    nextOccurrenceDate: candidateStr,
    nextOccurrenceYear: targetYear,
    daysUntil,
    celebratingLabel,
  };
}

export function getPlanningNudge(
  daysUntil: number,
  vibe: AppVibe
): {
  label: string;
  urgencyTier: EnrichedMilestone['urgencyTier'];
} {
  if (daysUntil === 0) {
    return {
      label: vibe === 'tactical' ? 'T-0 · Today — Execute Plan' : 'Today — Celebrate & Be Present',
      urgencyTier: 'today',
    };
  }
  if (daysUntil > 0 && daysUntil <= 4) {
    const prefix =
      vibe === 'tactical'
        ? `T-${daysUntil} ${daysUntil === 1 ? 'Day' : 'Days'}`
        : daysUntil === 1
          ? 'Tomorrow'
          : `${daysUntil} Days Out`;
    return {
      label: `${prefix} — Finalize`,
      urgencyTier: 'soon',
    };
  }
  if (daysUntil > 4 && daysUntil <= 14) {
    const prefix =
      vibe === 'tactical'
        ? `T-${daysUntil} Days`
        : daysUntil >= 10
          ? '2 Weeks Out'
          : `${daysUntil} Days Out`;
    return {
      label: `${prefix} — Book & Plan`,
      urgencyTier: 'upcoming',
    };
  }
  if (daysUntil > 14 && daysUntil <= 30) {
    return {
      label:
        vibe === 'tactical'
          ? `T-${daysUntil} Days — Early Prep`
          : `${daysUntil} Days Out — Early Prep`,
      urgencyTier: 'early',
    };
  }
  return {
    label: vibe === 'tactical' ? `T-${daysUntil} Days` : `${daysUntil} days away`,
    urgencyTier: 'later',
  };
}

function getStyleMilestoneIdea(
  style: ConnectionStyleId,
  isBirthday: boolean,
  phase: CyclePhase,
  lifeStage: PartnerLifeStage
): string {
  const lowEnergyWindow =
    lifeStage === 'perimenopause' ||
    (lifeStage === 'standard' &&
      (phase === 'Late Luteal' || phase === 'Menstrual'));
  const eventWord = isBirthday ? 'birthday' : 'celebration';

  switch (style) {
    case 'words':
      return lowEnergyWindow
        ? `Words of Affirmation: Write a heartfelt, unhurried ${eventWord} letter sharing specific things you appreciate about her—meaningful without loud party pressure.`
        : `Words of Affirmation: Pair your ${eventWord} plan with a genuine handwritten letter or specific spoken toast celebrating her.`;
    case 'acts':
      return lowEnergyWindow
        ? `Acts of Service: Take 100% of ${eventWord} prep, meals, errands, and cleanup off her plate so she feels completely off-duty.`
        : `Acts of Service: Handle every booking, route, and household chore ahead of time so her ${eventWord} feels effortless.`;
    case 'time':
      return lowEnergyWindow
        ? `Quality Time: Keep the ${eventWord} cozy, unhurried, and completely phone-free at home or at a quiet spot with zero rush.`
        : `Quality Time: Carve out dedicated, phone-free time together—like a scenic walk before dinner or an unhurried experience just for the two of you.`;
    case 'touch':
      return lowEnergyWindow
        ? `Physical Touch: Offer a slow shoulder or foot rub and warm, zero-pressure closeness (checking in gently if she prefers cooler air or rest first).`
        : `Physical Touch: Include affectionate closeness throughout the ${eventWord}—holding hands, dancing, or an unhurried shoulder rub afterward.`;
    case 'gifts':
      return lowEnergyWindow
        ? `Thoughtful Gifts: Surprise her with one personal gift she mentioned plus comfort favorites (flowers, dark chocolate, or cozy loungewear) wrapped with a note.`
        : `Thoughtful Gifts: Choose a meaningful gift tied to something she mentioned earlier this year, paired with fresh flowers or her favorite treat.`;
  }
}

export function getCycleAwarePlanningTip(
  phase: CyclePhase,
  vibe: AppVibe,
  lifeStage: PartnerLifeStage = 'standard',
  preset?: MilestonePreset,
  connectionStyles?: ConnectionStylePreferences,
  preferencesProfile: PartnerPreferencesProfile = EMPTY_PREFERENCES_PROFILE
): {
  title: string;
  detail: string;
  ideas: string[];
  styleMatchLabel?: string;
  preferenceNote?: string;
} {
  const isBirthday = preset === 'Birthday';
  const baseTip = getBaseCycleAwarePlanningTip(phase, vibe, lifeStage, isBirthday);
  const resolvedStyles = connectionStyles ?? DEFAULT_CONNECTION_STYLES;
  const prefResult = buildMilestonePreferenceIdeas({
    profile: preferencesProfile,
    isBirthday,
    phase,
    lifeStage,
    connectionStyles: resolvedStyles,
  });

  if (!connectionStyles) {
    const fallbackIdeas = prefResult.idea
      ? [prefResult.idea, ...baseTip.ideas].slice(0, 4)
      : baseTip.ideas;
    return {
      ...baseTip,
      ideas: fallbackIdeas,
      preferenceNote: prefResult.preferenceNote,
    };
  }

  const primaryOpt = getConnectionStyleOption(connectionStyles.primary);
  const secondaryOpt = connectionStyles.secondary
    ? getConnectionStyleOption(connectionStyles.secondary)
    : null;

  const prioritizedIdeas: string[] = [
    getStyleMilestoneIdea(connectionStyles.primary, isBirthday, phase, lifeStage),
  ];

  if (prefResult.idea) {
    prioritizedIdeas.push(prefResult.idea);
  }

  if (connectionStyles.secondary) {
    prioritizedIdeas.push(
      getStyleMilestoneIdea(
        connectionStyles.secondary,
        isBirthday,
        phase,
        lifeStage
      )
    );
  }

  for (const baseIdea of baseTip.ideas) {
    if (prioritizedIdeas.length >= 4) break;
    prioritizedIdeas.push(baseIdea);
  }

  return {
    title: baseTip.title,
    detail: baseTip.detail,
    ideas: prioritizedIdeas,
    styleMatchLabel: secondaryOpt
      ? `Prioritizing ${primaryOpt.label} + ${secondaryOpt.label}`
      : `Prioritizing ${primaryOpt.label}`,
    preferenceNote: prefResult.preferenceNote,
  };
}

function getBaseCycleAwarePlanningTip(
  phase: CyclePhase,
  vibe: AppVibe,
  lifeStage: PartnerLifeStage,
  isBirthday: boolean
): {
  title: string;
  detail: string;
  ideas: string[];
} {

  if (lifeStage === 'postmenopause') {
    if (isBirthday) {
      return {
        title:
          vibe === 'tactical'
            ? 'Birthday Ops · Personal & Restorative Celebration'
            : 'Thoughtful Birthday Plan · Focused on What She Enjoys Most',
        detail:
          'Keep her birthday effortless on her end: handle all bookings, gifts, and errands ahead of time, and balance a favorite outing with relaxed breathing room.',
        ideas: [
          'Order her favorite flowers and wrap gifts ahead of time alongside a genuine handwritten birthday card.',
          'Book her favorite brunch or dinner spot early so the day moves at an unhurried pace.',
          'Take over household chores for the day so she can spend her birthday completely off-duty.',
        ],
      };
    }
    return {
      title:
        vibe === 'tactical'
          ? 'Wellness & Milestones · Flexible Quality Time'
          : 'Thoughtful Celebration · Adapted to Energy & Sleep',
      detail:
        'Plan around what feels restorative and meaningful for both of you right now—combine a booked favorite spot with an effortless backup if the week gets busy.',
      ideas: [
        'Reserve her favorite restaurant or quiet experience early so the evening feels effortless.',
        'Pair a handwritten letter or flowers with unhurried time together.',
        'If sleep or stress ran high earlier that week, swap tight schedules for a relaxed night at home.',
      ],
    };
  }

  if (lifeStage === 'perimenopause') {
    if (isBirthday) {
      return {
        title:
          vibe === 'tactical'
            ? 'Perimenopause Mode · Comfort-First Birthday Plan'
            : 'Flexible Birthday Planning · Keep Comfort & Energy Front and Center',
        detail:
          'Because sleep and energy can swing unpredictably during perimenopause, plan a birthday celebration with easy pacing, comfortable venues, and zero stamina pressure.',
        ideas: [
          'Choose a relaxed afternoon outing or early dinner rather than a late, crowded venue.',
          'Keep a cozy at-home birthday option ready (favorite takeout, cake or treats, flowers, thoughtful gift) if sleep ran rough the night before.',
          'Handle every errand and detail so she wakes up to a calm, celebratory morning with coffee and a heartfelt card.',
        ],
      };
    }
    return {
      title:
        vibe === 'tactical'
          ? 'Perimenopause Mode · Comfort & Temperature Flexible'
          : 'Flexible Rhythm Planning · Keep Comfort & Energy Front and Center',
      detail:
        'Because cycles and sleep can be unpredictable during perimenopause, choose a plan with built-in flexibility—comfortable seating, good airflow, and zero guilt if energy drops.',
      ideas: [
        'Book an earlier dinner or relaxed outing rather than a late, noisy crowd.',
        'Keep a cozy at-home backup ready (favorite takeout, chocolate, flowers, relaxed movie) if restless sleep hits the night before.',
        'Write a thoughtful note celebrating this milestone with zero pressure on stamina.',
      ],
    };
  }

  switch (phase) {
    case 'Follicular':
      return isBirthday
        ? {
            title:
              vibe === 'tactical'
                ? 'Follicular Window · High-Energy Birthday Fit'
                : 'Predicted Follicular Window — Great for an Active or Outgoing Birthday',
            detail:
              'Energy and physical comfort typically lift in this window. It is a strong time for a fun birthday outing, trying somewhere new, or a celebratory dinner.',
            ideas: [
              'Plan an experience she has wanted to try—concert, weekend day trip, or a lively dinner reservation.',
              'Start her morning with fresh flowers, her favorite coffee, and a thoughtful handwritten birthday card.',
              'Handle all gift wrapping, reservations, and timing ahead of time so she just gets to enjoy.',
            ],
          }
        : {
            title:
              vibe === 'tactical'
                ? 'Follicular Window · Higher Energy Potential'
                : 'Predicted Follicular Window — Great for Active or Outgoing Plans',
            detail:
              'Physical discomfort typically eases and energy often lifts here. It is a strong window for trying somewhere new, a lively dinner, or a planned activity.',
            ideas: [
              'Book a restaurant she has wanted to try or plan a scenic evening walk beforehand.',
              'Bring fresh flowers and a short handwritten card appreciating a specific memory.',
              'Take care of reservations and logistics ahead of time so she can just enjoy.',
            ],
          };
    case 'Ovulation':
      return isBirthday
        ? {
            title:
              vibe === 'tactical'
                ? 'Ovulation Window · Peak Social Birthday Fit'
                : 'Predicted Ovulation Window — Ideal for a Celebratory Birthday Out',
            detail:
              'Mid-cycle often brings steadier energy and social warmth. Dressing up for a birthday dinner, hosting close friends, or a celebratory night out usually lands great.',
            ideas: [
              'Book a celebratory dinner or coordinate a relaxed gathering with close friends if she enjoys social birthdays.',
              'Write a sincere birthday letter highlighting specific things you appreciate about who she is.',
              'Pair a thoughtful gift she mentioned with dessert or a nightcap afterwards.',
            ],
          }
        : {
            title:
              vibe === 'tactical'
                ? 'Ovulation Window · Peak Social & Connection Fit'
                : 'Predicted Ovulation Window — Ideal for Connection & Date Night',
            detail:
              'Mid-cycle often brings steadier energy and social warmth. A celebratory evening out, dressing up, or undivided quality time usually lands very well.',
            ideas: [
              'Plan a proper date night—reservation handled, phones tucked away.',
              'Write a thoughtful note or short letter sharing what you love most about this year together.',
              'Follow dinner with dessert, live music, or a relaxed nightcap.',
            ],
          };
    case 'Late Luteal':
      return isBirthday
        ? {
            title:
              vibe === 'tactical'
                ? 'Late Luteal Window · Low-Friction Birthday Mode'
                : 'Predicted Late Luteal Window — Keep Her Birthday Cozy & Low-Stress',
            detail:
              'Social battery and energy can dip in the days before bleeding. Skip surprise crowds or overpacked itineraries—focus on warmth, comfort, and zero chores.',
            ideas: [
              'Keep plans intimate: cook or order her favorite meal, pick up a great cake or chocolate, and relax at home.',
              'Give a thoughtful gift and handwritten birthday card without pressuring her to host or dress up if she is tired.',
              'Take 100% of household errands off her plate and offer a slow shoulder or back rub.',
            ],
          }
        : {
            title:
              vibe === 'tactical'
                ? 'Late Luteal Window · Low-Friction Comfort Mode'
                : 'Predicted Late Luteal Window — Keep It Cozy & Zero-Pressure',
            detail:
              'Energy and social battery can dip in the days before bleeding. Swap crowded venues or tight schedules for a warm, relaxed celebration with zero guilt.',
            ideas: [
              'Skip noisy crowds—cook her favorite meal or order great takeout at home.',
              'Pair a thoughtful gift or handwritten note with her favorite chocolate and a relaxed movie night.',
              'Offer a slow shoulder or back rub and keep the evening completely unhurried.',
            ],
          };
    case 'Menstrual':
      return isBirthday
        ? {
            title:
              vibe === 'tactical'
                ? 'Menstrual Window · Comfort-First Birthday Ops'
                : 'Predicted Menstrual Window — Comfort-First Birthday Celebration',
            detail:
              'If bleeding overlaps with her birthday, cramps or fatigue can make long outings draining. Bring the celebration to her and keep a dinner-out rain check open.',
            ideas: [
              'Bring birthday care straight to her: breakfast or favorite coffee, flowers, thoughtful gift, and zero cleanup.',
              'Celebrate quietly on the exact birthday and offer a celebratory dinner out a few days later once she feels up for it.',
              'Keep comfort staples (her favorite treats, cozy loungewear, heating pad) ready alongside a heartfelt card.',
            ],
          }
        : {
            title:
              vibe === 'tactical'
                ? 'Menstrual Window · Comfort & Recovery Priority'
                : 'Predicted Menstrual Window — Comfort-First Celebration',
            detail:
              'If bleeding overlaps with this date, fatigue or cramps may make long outings uncomfortable. Make comfort effortless and keep plans flexible.',
            ideas: [
              'Bring the celebration to her: warm comfort food, flowers, chocolate, and zero cleanup for her.',
              'Offer to split celebrating—a cozy night in on the exact date, plus a dinner out a few days later if she prefers.',
              'Have a heating pad and cozy loungewear ready so she feels genuinely cared for.',
            ],
          };
    default:
      return isBirthday
        ? {
            title:
              vibe === 'tactical'
                ? 'Cycle Uncalibrated · Flexible Birthday Plan'
                : 'Cycle Window Pending Calibration — Plan a Flexible Birthday',
            detail:
              'Log period start dates as they happen to forecast her cycle window for her birthday. Pair a primary birthday plan with an effortless cozy backup.',
            ideas: [
              'Plan a thoughtful gift, flowers, and handwritten card well ahead of time so the day feels intentional.',
              'Keep the schedule unhurried with an easy option to pivot to cozy takeout and cake at home.',
            ],
          }
        : {
            title:
              vibe === 'tactical'
                ? 'Cycle Uncalibrated · Build Flexible Plan'
                : 'Cycle Window Pending Calibration — Plan with Flexibility',
            detail:
              'Log period start dates as they happen to forecast her cycle window for this date. Keep a cozy backup option in mind just in case energy is low.',
            ideas: [
              'Make a primary plan with an easy, low-key at-home option if her week runs tiring.',
              'Write a meaningful note or pick up flowers—thoughtfulness lands in any window.',
            ],
          };
  }
}

export function enrichMilestones(
  milestones: RelationshipMilestone[],
  logs: DailyLog[],
  cycleStarts: CycleStartInfo[],
  effectiveCycleLength: number,
  settings: CycleSettings,
  referenceDateStr: string,
  vibe: AppVibe,
  lifeStage: PartnerLifeStage = 'standard',
  connectionStyles: ConnectionStylePreferences = DEFAULT_CONNECTION_STYLES,
  preferencesProfile: PartnerPreferencesProfile = EMPTY_PREFERENCES_PROFILE
): EnrichedMilestone[] {
  const logsByDate = new Map<string, DailyLog>();
  for (const log of logs) {
    logsByDate.set(log.date, log);
  }

  return milestones
    .map((m) => {
      const occ = computeNextOccurrence(
        m.date,
        m.repeatsAnnually,
        referenceDateStr,
        m.preset
      );
      const est =
        lifeStage === 'standard'
          ? estimateDayCycle(
              occ.nextOccurrenceDate,
              logsByDate,
              cycleStarts,
              effectiveCycleLength,
              settings
            )
          : {
              date: occ.nextOccurrenceDate,
              cycleDay: null,
              phase: 'Uncertain' as CyclePhase,
              isPredictedPeriod: false,
              isLoggedPeriod: false,
              daysUntilNextPeriod: null,
            };
      const nudge = getPlanningNudge(occ.daysUntil, vibe);
      const tip = getCycleAwarePlanningTip(
        est.phase,
        vibe,
        lifeStage,
        m.preset,
        connectionStyles,
        preferencesProfile
      );
      const isPlanned = m.plannedOccurrenceYear === occ.nextOccurrenceYear;

      return {
        milestone: m,
        nextOccurrenceDate: occ.nextOccurrenceDate,
        nextOccurrenceYear: occ.nextOccurrenceYear,
        daysUntil: occ.daysUntil,
        celebratingLabel: occ.celebratingLabel,
        predictedPhase: est.phase,
        predictedCycleDay: est.cycleDay,
        planningStatusLabel: nudge.label,
        urgencyTier: nudge.urgencyTier,
        isPlanned,
        cycleTipTitle: tip.title,
        cycleTipDetail: tip.detail,
        cycleTipIdeas: tip.ideas,
        styleMatchLabel: tip.styleMatchLabel,
        preferenceNote: tip.preferenceNote,
      };
    })
    .sort((a, b) => a.daysUntil - b.daysUntil);
}
