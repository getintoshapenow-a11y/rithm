import {
  getConnectionStyleOption,
  isOffTrackResponse,
  isPositiveCue,
  isPositiveMood,
  isSensitiveMood,
} from '../data/options';
import type {
  ConnectionStyleId,
  ConnectionStylePreferences,
  CyclePhase,
  DailyLog,
  LoveNoteState,
  LoveNoteSuggestion,
  PartnerLifeStage,
  PartnerPreferencesProfile,
  PartnerResponseTag,
} from '../types/cycle';
import { addDays, diffDays, formatReadableDate } from './cycleEngine';
import {
  formatListNaturally,
  pickByCategories,
  pickContextualPreferences,
} from './preferencesMatcher';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateStr(value: unknown): value is string {
  return typeof value === 'string' && DATE_RE.test(value);
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Picks a spontaneous offset roughly once per week (6, 8, or 9 days out) so
 * consecutive prompts land on varied, non-predictable days of the week.
 */
export function scheduleNextLoveNoteDate(
  fromDateStr: string,
  seedCount = 0
): string {
  const variedOffsets = [6, 8, 6, 9, 8, 6, 9, 8];
  const idx =
    hashSeed(`${fromDateStr}:${seedCount}`) % variedOffsets.length;
  return addDays(fromDateStr, variedOffsets[idx]);
}

export function createInitialLoveNoteState(todayStr: string): LoveNoteState {
  const initialOffsets = [2, 3, 4];
  const idx = hashSeed(`init:${todayStr}`) % initialOffsets.length;
  return {
    lastLoveNoteDate: null,
    nextLoveNoteTargetDate: addDays(todayStr, initialOffsets[idx]),
    givenCount: 0,
    recentDates: [],
  };
}

export function normalizeLoveNoteState(
  raw: unknown,
  todayStr: string
): LoveNoteState {
  if (!raw || typeof raw !== 'object') {
    return createInitialLoveNoteState(todayStr);
  }
  const candidate = raw as Partial<LoveNoteState>;
  const lastLoveNoteDate = isValidDateStr(candidate.lastLoveNoteDate)
    ? candidate.lastLoveNoteDate
    : null;
  const givenCount =
    typeof candidate.givenCount === 'number' &&
    Number.isFinite(candidate.givenCount) &&
    candidate.givenCount >= 0
      ? Math.floor(candidate.givenCount)
      : 0;
  const recentDates = Array.isArray(candidate.recentDates)
    ? candidate.recentDates.filter((d): d is string => isValidDateStr(d)).slice(-20)
    : [];

  let nextLoveNoteTargetDate = isValidDateStr(candidate.nextLoveNoteTargetDate)
    ? candidate.nextLoveNoteTargetDate
    : lastLoveNoteDate
      ? scheduleNextLoveNoteDate(lastLoveNoteDate, givenCount)
      : createInitialLoveNoteState(todayStr).nextLoveNoteTargetDate;

  // If the user marked a note given today but target date wasn't moved forward yet, shift cleanly
  if (lastLoveNoteDate === todayStr && nextLoveNoteTargetDate <= todayStr) {
    nextLoveNoteTargetDate = scheduleNextLoveNoteDate(todayStr, givenCount);
  }

  return {
    lastLoveNoteDate,
    nextLoveNoteTargetDate,
    givenCount,
    recentDates,
  };
}

export function isLoveNoteDue(
  state: LoveNoteState,
  todayStr: string
): boolean {
  if (state.lastLoveNoteDate === todayStr) return false;
  return todayStr >= state.nextLoveNoteTargetDate;
}

export function markLoveNoteGiven(
  state: LoveNoteState,
  todayStr: string
): LoveNoteState {
  const alreadyGivenToday = state.lastLoveNoteDate === todayStr;
  const nextCount = alreadyGivenToday ? state.givenCount : state.givenCount + 1;
  const nextDates = state.recentDates.includes(todayStr)
    ? state.recentDates
    : [...state.recentDates, todayStr].slice(-20);

  return {
    lastLoveNoteDate: todayStr,
    nextLoveNoteTargetDate: scheduleNextLoveNoteDate(todayStr, nextCount),
    givenCount: nextCount,
    recentDates: nextDates,
  };
}

export function describeLoveNoteSchedule(
  state: LoveNoteState,
  todayStr: string
): {
  dueNow: boolean;
  givenToday: boolean;
  lastGivenLabel: string;
  nextTargetLabel: string;
} {
  const givenToday = state.lastLoveNoteDate === todayStr;
  const dueNow = isLoveNoteDue(state, todayStr);

  let lastGivenLabel = 'None logged yet';
  if (givenToday) {
    lastGivenLabel = 'Given today';
  } else if (state.lastLoveNoteDate) {
    const gap = diffDays(state.lastLoveNoteDate, todayStr);
    lastGivenLabel =
      gap === 1
        ? 'Yesterday'
        : gap > 1 && gap <= 21
          ? `${gap} days ago (${formatReadableDate(state.lastLoveNoteDate)})`
          : formatReadableDate(state.lastLoveNoteDate);
  }

  const nextDiff = diffDays(todayStr, state.nextLoveNoteTargetDate);
  const nextTargetLabel =
    nextDiff <= 0
      ? 'Ready today'
      : nextDiff === 1
        ? `Tomorrow (${formatReadableDate(state.nextLoveNoteTargetDate)})`
        : formatReadableDate(state.nextLoveNoteTargetDate);

  return {
    dueNow,
    givenToday,
    lastGivenLabel,
    nextTargetLabel,
  };
}

interface SignalSnapshot {
  recentPositiveCount: number;
  recentSensitiveCount: number;
  hasSleepOrThermalStrain: boolean;
  hasWorkStress: boolean;
  hasPlayfulWarmth: boolean;
  isLowKeyPhase: boolean;
  isEnergeticPhase: boolean;
  recentOffTrackTags: PartnerResponseTag[];
}

function buildSignalSnapshot(
  logs: DailyLog[],
  todayStr: string,
  lifeStage: PartnerLifeStage,
  phase: CyclePhase
): SignalSnapshot {
  const cutoff = addDays(todayStr, -6);
  const recentLogs = logs.filter(
    (l) => l.date >= cutoff && l.date <= todayStr
  );

  let recentPositiveCount = 0;
  let recentSensitiveCount = 0;
  let hasSleepOrThermalStrain = false;
  let hasWorkStress = false;
  let hasPlayfulWarmth = false;
  const offTrackSet = new Set<PartnerResponseTag>();

  for (const log of recentLogs) {
    for (const r of log.partnerResponses) {
      if (isOffTrackResponse(r)) {
        offTrackSet.add(r);
      }
    }
    for (const m of log.moods) {
      if (isPositiveMood(m)) recentPositiveCount += 1;
      if (isSensitiveMood(m)) recentSensitiveCount += 1;
      if (m === 'Playful & lighthearted' || m === 'Warm & connected') {
        hasPlayfulWarmth = true;
      }
    }
    for (const c of log.cues) {
      if (isPositiveCue(c)) recentPositiveCount += 1;
      else recentSensitiveCount += 1;

      if (
        c === 'Night sweats / Hot flashes' ||
        c === 'Restless sleep' ||
        c === 'Poor sleep' ||
        c === 'Temperature sensitivity'
      ) {
        hasSleepOrThermalStrain = true;
      }
      if (c === 'High stress / Work pressure') {
        hasWorkStress = true;
      }
      if (c === 'Upbeat / playful' || c === 'Affectionate / chatty') {
        hasPlayfulWarmth = true;
      }
    }
  }

  const isLowKeyPhase =
    lifeStage === 'standard' &&
    (phase === 'Menstrual' || phase === 'Late Luteal');
  const isEnergeticPhase =
    lifeStage === 'standard' &&
    (phase === 'Follicular' || phase === 'Ovulation');

  return {
    recentPositiveCount,
    recentSensitiveCount,
    hasSleepOrThermalStrain,
    hasWorkStress,
    hasPlayfulWarmth,
    isLowKeyPhase,
    isEnergeticPhase,
    recentOffTrackTags: Array.from(offTrackSet),
  };
}

function pickDeliveryTip(params: {
  likes: string[];
  dislikes: string[];
  favoriteDrink?: string;
  favoriteTreat?: string;
  favoriteActivity?: string;
  favoriteFood?: string;
  primaryStyle: ConnectionStyleId;
  lifeStage: PartnerLifeStage;
  hasSleepOrThermalStrain: boolean;
  variantIndex: number;
}): string {
  const {
    likes,
    dislikes,
    favoriteDrink,
    favoriteTreat,
    favoriteActivity,
    favoriteFood,
    primaryStyle,
    lifeStage,
    hasSleepOrThermalStrain,
    variantIndex,
  } = params;

  const lowerDislikes = dislikes.map((d) => d.toLowerCase());
  const avoidsRushedMorning = lowerDislikes.some(
    (d) => d.includes('rush') || d.includes('morning')
  );
  const avoidsBrightLights = lowerDislikes.some((d) => d.includes('light'));
  const avoidsPhones = lowerDislikes.some((d) => d.includes('phone'));

  const drinkOrTreatLike =
    favoriteDrink ??
    likes.find((l) =>
      /matcha|coffee|tea|chocolate|cake|pastry|latte|snack|treat|berries|pistachio|wine/i.test(
        l
      )
    );
  const flowerOrItemLike =
    favoriteTreat ??
    likes.find((l) => /peon|flower|candle|robe|book|blanket|pad|sock/i.test(l));
  const routineLike =
    favoriteActivity ??
    likes.find((l) =>
      /walk|bedtime|airflow|fan|rub|massage|quiet|bookstore/i.test(l)
    );

  const avoidClause =
    dislikes.length > 0
      ? ` Keep it simple and skip ${formatListNaturally(dislikes.slice(0, 2))}.`
      : '';

  if (variantIndex === 0 && drinkOrTreatLike) {
    if (avoidsRushedMorning) {
      return `Leave a short folded card beside her ${drinkOrTreatLike} during an unhurried afternoon or evening pause—no rushed morning handoff.${avoidClause}`;
    }
    return `Tuck a folded sticky note right next to her morning or afternoon ${drinkOrTreatLike} so she finds it casually on her own.${avoidClause}`;
  }

  if (variantIndex === 1 && routineLike) {
    return `Leave this on the kitchen counter or slip it into her bag before a ${routineLike} together.${avoidClause}`;
  }

  if (variantIndex === 2 && flowerOrItemLike) {
    return `Set it alongside ${flowerOrItemLike} where she unwinds at the end of the day.${avoidClause}`;
  }

  if (variantIndex === 3 && (favoriteFood || likes.length > 0)) {
    return `Pair a two-line handwritten note with ${favoriteFood ?? likes[0]} on her nightstand or kitchen counter.${avoidClause}`;
  }

  if (hasSleepOrThermalStrain || lifeStage === 'perimenopause') {
    const lightTip = avoidsBrightLights
      ? 'Keep bedroom lighting soft and'
      : 'Set it neatly on her nightstand next to cold water—';
    return `${lightTip} let her read it at her own pace with zero pressure to respond right away.${avoidClause}`;
  }

  if (primaryStyle === 'gifts') {
    return `Fold it in half with a small favorite treat or morning coffee on the counter.${avoidClause}`;
  }
  if (primaryStyle === 'acts') {
    return `Leave it on a clean kitchen counter after taking one recurring chore off her evening plate.${avoidClause}`;
  }
  if (primaryStyle === 'time') {
    const screenTip = avoidsPhones
      ? 'Handwritten on paper with phones tucked away—'
      : 'Write it on real paper and ';
    return `${screenTip}slip it beside her keys or morning cup before you reconnect later.${avoidClause}`;
  }
  if (primaryStyle === 'touch') {
    return `Tuck it on her pillow or bathroom mirror, and follow up later with an unhurried hug if she seems open.${avoidClause}`;
  }
  return `Place a short handwritten card on the bathroom mirror, inside her bag, or beside her coffee.${avoidClause}`;
}

export function generateLoveNoteIdeas(params: {
  todayStr: string;
  logs: DailyLog[];
  lifeStage: PartnerLifeStage;
  phase: CyclePhase;
  connectionStyles: ConnectionStylePreferences;
  preferencesProfile: PartnerPreferencesProfile;
  todayLikes?: string[];
  todayDislikes?: string[];
}): LoveNoteSuggestion[] {
  const {
    todayStr,
    logs,
    lifeStage,
    phase,
    connectionStyles,
    preferencesProfile,
    todayLikes = [],
    todayDislikes = [],
  } = params;

  const snapshot = buildSignalSnapshot(logs, todayStr, lifeStage, phase);
  const byCat = pickByCategories(
    preferencesProfile,
    ['drinks', 'foods', 'activities', 'treats', 'restaurants'],
    2
  );
  const { matchedLikes, matchedDislikes } = pickContextualPreferences(
    preferencesProfile,
    {
      phase,
      lifeStage,
      connectionStyles,
      todayLikes,
      todayDislikes,
      preferredCategories: ['drinks', 'foods', 'activities', 'treats'],
      maxLikes: 3,
      maxDislikes: 2,
    }
  );

  const likeTexts = matchedLikes.map((l) => l.text);
  const dislikeTexts = matchedDislikes.map((d) => d.text);
  const primaryOpt = getConnectionStyleOption(connectionStyles.primary);

  const favDrink = byCat.drinks[0];
  const favFood = byCat.foods[0];
  const favActivity = byCat.activities[0];
  const favTreat = byCat.treats[0];
  const favSpot = byCat.restaurants[0];

  const primaryLike = favDrink ?? favFood ?? likeTexts[0];
  const secondaryLike = favActivity ?? favTreat ?? likeTexts[1];

  const contextParts: string[] = [primaryOpt.shortLabel];
  if (lifeStage === 'perimenopause') {
    contextParts.push(
      snapshot.hasSleepOrThermalStrain ? 'Rest & thermal care' : 'Perimenopause'
    );
  } else if (lifeStage === 'postmenopause') {
    contextParts.push('Wellness & Milestones');
  } else if (phase !== 'Uncertain') {
    contextParts.push(`${phase} window`);
  }
  if (primaryLike) {
    contextParts.push(`Fav: ${primaryLike}`);
  }
  const baseContext = contextParts.join(' · ');

  // Idea A: Quiet Appreciation for Something She Carried
  const appreciationWording = (() => {
    if (snapshot.hasSleepOrThermalStrain || lifeStage === 'perimenopause') {
      const treatLine = favDrink || favFood || primaryLike
        ? ` Tonight is totally yours to unwind—I lined up ${favDrink ?? favFood ?? primaryLike} and kept the evening wide open.`
        : ' Tonight asks nothing from you—just rest whenever you want it.';
      return `I noticed how much you powered through this week even after rough nights of sleep. You never make a fuss about it, and I admire your steadiness more than I say out loud.${treatLine}`;
    }
    if (snapshot.hasWorkStress || snapshot.recentSensitiveCount > snapshot.recentPositiveCount) {
      const comfortPair = favFood && favDrink ? `${favFood} and ${favDrink}` : favFood ?? favDrink ?? primaryLike;
      const choreLine =
        connectionStyles.primary === 'acts'
          ? ' I already handled tonight’s cleanup and logistics so your evening is yours.'
          : comfortPair
            ? ` No plans, no pressure tonight—just ${comfortPair} waiting whenever you’re ready.`
            : ' No expectations tonight—you don’t have to carry everything solo.';
      return `You’ve had a lot on your shoulders this week, and I just wanted you to know I see how hard you’ve been working. Thank you for everything you hold together every day.${choreLine}`;
    }
    const warmExtra = favTreat || favDrink || primaryLike
      ? ` Grabbed ${favTreat ?? favDrink ?? primaryLike} because you deserve small good things on an ordinary day.`
      : ' Just wanted a quiet moment to tell you how glad I am to be on your team.';
    return `Even on busy weeks, you make our home feel steady and good to come back to. I notice all the small thoughtful things you do without being asked, and I don’t take any of it for granted.${warmExtra}`;
  })();

  const appreciationIdea: LoveNoteSuggestion = {
    id: 'note-carried',
    topic: 'Quiet Appreciation for Something She Carried',
    angleLabel: 'Grounded gratitude',
    wording: appreciationWording,
    deliveryTip: pickDeliveryTip({
      likes: likeTexts,
      dislikes: dislikeTexts,
      favoriteDrink: favDrink,
      favoriteTreat: favTreat,
      favoriteActivity: favActivity,
      favoriteFood: favFood,
      primaryStyle: connectionStyles.primary,
      lifeStage,
      hasSleepOrThermalStrain: snapshot.hasSleepOrThermalStrain,
      variantIndex: 0,
    }),
    contextReason: baseContext,
  };

  // Idea B: Playful Midweek Spark
  const playfulWording = (() => {
    const sparkChoice = favActivity && favSpot
      ? `${favActivity} or a table at ${favSpot}`
      : favActivity ?? favSpot ?? primaryLike;
    const activityBit = sparkChoice
      ? secondaryLike && secondaryLike !== sparkChoice
        ? ` How about ${sparkChoice} and ${secondaryLike} together soon—my treat?`
        : ` Let’s do ${sparkChoice} together this week—phones tucked away.`
      : connectionStyles.primary === 'time'
        ? ' Clear an evening with me soon—just us, no phones, and nowhere to rush.'
        : ' Still my favorite person to laugh with at the end of a long day.';
    if (snapshot.hasPlayfulWarmth || snapshot.recentPositiveCount >= snapshot.recentSensitiveCount) {
      return `Your laugh and energy this week genuinely made my whole day better. Life moves fast, and I still get a kick out of being around you.${activityBit}`;
    }
    return `Random midweek reminder: you’re still my favorite company, even on low-key weeks when we’re just moving through the routine.${activityBit}`;
  })();

  const playfulIdea: LoveNoteSuggestion = {
    id: 'note-spark',
    topic: 'Playful Midweek Spark',
    angleLabel: 'Warm & lighthearted',
    wording: playfulWording,
    deliveryTip: pickDeliveryTip({
      likes: likeTexts,
      dislikes: dislikeTexts,
      favoriteDrink: favDrink,
      favoriteTreat: favTreat,
      favoriteActivity: favActivity,
      favoriteFood: favFood,
      primaryStyle: connectionStyles.primary,
      lifeStage,
      hasSleepOrThermalStrain: snapshot.hasSleepOrThermalStrain,
      variantIndex: 1,
    }),
    contextReason: baseContext,
  };

  // Idea C: Specific Thing You Admire About Her
  const admireWording = (() => {
    const styleLine =
      connectionStyles.primary === 'touch'
        ? ' Give me a real hug later when you have a minute—you deserve one.'
        : connectionStyles.primary === 'words'
          ? ' Just wanted to put that on paper so you can keep it in your pocket today.'
          : favDrink || favTreat || primaryLike
            ? ` Hope today gives you a breath of fresh air—and maybe a little ${favDrink ?? favTreat ?? primaryLike} later.`
            : ' Hope today goes smoothly for you—I’m always rooting for you.';
    return `Something I really admire about you is how thoughtfully you show up for the people you care about without making a show of it. Being with you makes me want to be steadier and kinder too.${styleLine}`;
  })();

  const admireIdea: LoveNoteSuggestion = {
    id: 'note-admire',
    topic: 'Specific Thing You Admire About Her',
    angleLabel: 'Genuine affirmation',
    wording: admireWording,
    deliveryTip: pickDeliveryTip({
      likes: likeTexts,
      dislikes: dislikeTexts,
      favoriteDrink: favDrink,
      favoriteTreat: favTreat,
      favoriteActivity: favActivity,
      favoriteFood: favFood,
      primaryStyle: connectionStyles.primary,
      lifeStage,
      hasSleepOrThermalStrain: snapshot.hasSleepOrThermalStrain,
      variantIndex: 2,
    }),
    contextReason: baseContext,
  };

  // Idea D: Low-Pressure Comfort & Presence OR Favorite Memory
  const comfortWording = (() => {
    if (
      snapshot.hasSleepOrThermalStrain ||
      snapshot.isLowKeyPhase ||
      snapshot.recentSensitiveCount > snapshot.recentPositiveCount
    ) {
      const comfortExtra = primaryLike
        ? ` Put ${primaryLike} on standby for tonight—nothing on the calendar unless you want it.`
        : ' Nothing you need to fix, explain, or host tonight—just take tonight at your pace.';
      return `Quick note with zero strings attached: if today feels heavy or tiring, you don’t owe anyone extra energy tonight. I’m right here in your corner.${comfortExtra}`;
    }
    const memoryExtra = primaryLike
      ? ` Plus, I haven’t forgotten how much you love ${primaryLike}—more of that soon.`
      : ' Looking forward to making plenty more unhurried memories together this season.';
    return `Was thinking earlier about how much quieter and better my life feels because we share it. Even the ordinary errands and coffee mornings with you turn into my favorite parts of the week.${memoryExtra}`;
  })();

  const fourthIdea: LoveNoteSuggestion = {
    id: 'note-comfort-memory',
    topic:
      snapshot.hasSleepOrThermalStrain ||
      snapshot.isLowKeyPhase ||
      snapshot.recentSensitiveCount > snapshot.recentPositiveCount
        ? 'Low-Pressure Comfort & Presence'
        : 'Favorite Memory & Everyday Ritual',
    angleLabel:
      snapshot.hasSleepOrThermalStrain ||
      snapshot.isLowKeyPhase ||
      snapshot.recentSensitiveCount > snapshot.recentPositiveCount
        ? 'Zero-pressure care'
        : 'Shared connection',
    wording: comfortWording,
    deliveryTip: pickDeliveryTip({
      likes: likeTexts,
      dislikes: dislikeTexts,
      favoriteDrink: favDrink,
      favoriteTreat: favTreat,
      favoriteActivity: favActivity,
      favoriteFood: favFood,
      primaryStyle: connectionStyles.primary,
      lifeStage,
      hasSleepOrThermalStrain: snapshot.hasSleepOrThermalStrain,
      variantIndex: 3,
    }),
    contextReason: baseContext,
  };

  const resetReconnectIdea: LoveNoteSuggestion | null =
    snapshot.recentOffTrackTags.length > 0
      ? (() => {
          const firstTag = snapshot.recentOffTrackTags[0];
          const openingLine =
            firstTag === 'Got impatient / snapped'
              ? 'Thinking back on this week, I hated letting my impatience slip into how I talked to you earlier.'
              : firstTag === 'Distracted / on phone'
                ? 'I caught myself being too glued to my phone earlier this week when you deserved my full attention.'
                : firstTag === 'Tried to fix instead of listen'
                  ? 'I realized earlier this week I jumped into fixing instead of just listening to you.'
                  : firstTag === 'Got defensive / shut down'
                    ? 'I hate that I got defensive and pulled back earlier this week instead of staying open with you.'
                    : firstTag === 'Forgot / dropped the ball'
                      ? 'Sorry again for dropping the ball earlier this week—you shouldn’t have had to pick up my slack.'
                      : 'I let outside stress eat into my bandwidth earlier this week, and you deserved steadier presence from me.';
          const resetBridge = primaryLike
            ? ` Tonight, I’d love a quiet reset with ${primaryLike}—no rush, no scorekeeping, just glad to be in your corner.`
            : connectionStyles.primary === 'time'
              ? ' I want a quiet, phone-free reset with you soon—just us taking a breath together.'
              : ' Thank you for giving us grace when weeks get messy; I’m resetting and showing up steadier for you.';
          return {
            id: 'note-reset-reconnect',
            topic: 'Reset & Reconnect',
            angleLabel: 'Repair & warmth',
            wording: `${openingLine} You mean way too much to me to let a rough moment linger.${resetBridge}`,
            deliveryTip: pickDeliveryTip({
              likes: likeTexts,
              dislikes: dislikeTexts,
              favoriteDrink: favDrink,
              favoriteTreat: favTreat,
              favoriteActivity: favActivity,
              favoriteFood: favFood,
              primaryStyle: connectionStyles.primary,
              lifeStage,
              hasSleepOrThermalStrain: snapshot.hasSleepOrThermalStrain,
              variantIndex: 0,
            }),
            contextReason: `${baseContext} · Recent: ${firstTag}`,
          };
        })()
      : null;

  // Prioritize the #1 note based on current week signals + style
  let ordered: LoveNoteSuggestion[];
  if (
    snapshot.hasSleepOrThermalStrain ||
    snapshot.hasWorkStress ||
    snapshot.isLowKeyPhase ||
    snapshot.recentSensitiveCount > snapshot.recentPositiveCount
  ) {
    ordered = [appreciationIdea, fourthIdea, admireIdea, playfulIdea];
  } else if (snapshot.hasPlayfulWarmth || snapshot.isEnergeticPhase) {
    ordered = [playfulIdea, admireIdea, fourthIdea, appreciationIdea];
  } else if (connectionStyles.primary === 'words') {
    ordered = [admireIdea, appreciationIdea, playfulIdea, fourthIdea];
  } else {
    ordered = [appreciationIdea, playfulIdea, admireIdea, fourthIdea];
  }

  if (resetReconnectIdea) {
    return [ordered[0], resetReconnectIdea, ...ordered.slice(1)];
  }
  return ordered;
}
