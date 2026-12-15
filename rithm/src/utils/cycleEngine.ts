import type {
  CheckInEntry,
  CheckInSlot,
  ConfidenceAssessment,
  CyclePhase,
  CycleSettings,
  CycleStartInfo,
  CycleSummary,
  DailyLog,
  DayCycleEstimate,
  HabitStats,
  MilestoneBadge,
  MoodTone,
  PartnerLifeStage,
  PartnerResponseTag,
  PhysicalCue,
  RecurringPatternItem,
  SlotBreakdown,
  SymptomClusterItem,
  TimeOfDayInsight,
} from '../types/cycle';
import {
  isOffTrackResponse,
  isPositiveCue,
  isPositiveMood,
  isSensitiveMood,
} from '../data/options';

export const CHECK_IN_SLOTS: Array<{
  slot: CheckInSlot;
  label: string;
  shortLabel: string;
  timeHint: string;
}> = [
  { slot: 'morning', label: 'Morning', shortLabel: 'AM', timeHint: 'Before noon' },
  { slot: 'afternoon', label: 'Afternoon', shortLabel: 'PM', timeHint: '12–5 PM' },
  { slot: 'evening', label: 'Evening', shortLabel: 'Eve', timeHint: '5 PM+' },
];

export function getDefaultCheckInSlot(now = new Date()): CheckInSlot {
  const hour = now.getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

function inferSlotFromIso(iso: string): CheckInSlot {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return 'afternoon';
  return getDefaultCheckInSlot(dt);
}

export function getDayCheckIns(
  log: DailyLog | undefined
): Partial<Record<CheckInSlot, CheckInEntry>> {
  if (!log) return {};
  if (log.checkIns && Object.keys(log.checkIns).length > 0) {
    return log.checkIns;
  }
  const hasLegacyContent =
    log.moods.length > 0 ||
    log.cues.length > 0 ||
    log.partnerResponses.length > 0 ||
    log.note.trim().length > 0 ||
    (Array.isArray(log.likes) && log.likes.length > 0) ||
    (Array.isArray(log.dislikes) && log.dislikes.length > 0);
  if (!hasLegacyContent) return {};
  const fallbackSlot = inferSlotFromIso(log.updatedAt);
  return {
    [fallbackSlot]: {
      slot: fallbackSlot,
      moods: log.moods,
      cues: log.cues,
      partnerResponses: log.partnerResponses,
      note: log.note,
      likes: Array.isArray(log.likes) ? log.likes : [],
      dislikes: Array.isArray(log.dislikes) ? log.dislikes : [],
      updatedAt: log.updatedAt,
    },
  };
}

export function getOrderedLoggedSlots(log: DailyLog | undefined): CheckInSlot[] {
  const map = getDayCheckIns(log);
  const order: CheckInSlot[] = ['morning', 'afternoon', 'evening'];
  return order.filter((slot) => Boolean(map[slot]));
}

export function getLatestCheckInForDay(log: DailyLog | undefined): {
  latest: CheckInEntry | null;
  earlier: CheckInEntry[];
} {
  const map = getDayCheckIns(log);
  const ordered = getOrderedLoggedSlots(log)
    .map((slot) => map[slot])
    .filter((entry): entry is CheckInEntry => Boolean(entry));
  if (ordered.length === 0) {
    return { latest: null, earlier: [] };
  }
  return {
    latest: ordered[ordered.length - 1],
    earlier: ordered.slice(0, -1),
  };
}

export function buildAggregatedDayLog(params: {
  date: string;
  periodStatus: DailyLog['periodStatus'];
  manualCycleDay?: number;
  checkIns: Partial<Record<CheckInSlot, CheckInEntry>>;
}): DailyLog {
  const order: CheckInSlot[] = ['morning', 'afternoon', 'evening'];
  const moodSet = new Set<MoodTone>();
  const cueSet = new Set<PhysicalCue>();
  const responseSet = new Set<PartnerResponseTag>();
  const likeMap = new Map<string, string>();
  const dislikeMap = new Map<string, string>();
  const noteParts: string[] = [];
  let latestUpdated = new Date().toISOString();

  const entries = order
    .map((slot) => params.checkIns[slot])
    .filter((e): e is CheckInEntry => Boolean(e));

  for (const entry of entries) {
    for (const m of entry.moods) moodSet.add(m);
    for (const c of entry.cues) cueSet.add(c);
    for (const r of entry.partnerResponses) responseSet.add(r);
    for (const l of entry.likes ?? []) {
      const trimmed = l.trim();
      if (trimmed && !likeMap.has(trimmed.toLowerCase())) {
        likeMap.set(trimmed.toLowerCase(), trimmed);
      }
    }
    for (const d of entry.dislikes ?? []) {
      const trimmed = d.trim();
      if (trimmed && !dislikeMap.has(trimmed.toLowerCase())) {
        dislikeMap.set(trimmed.toLowerCase(), trimmed);
      }
    }
    if (entry.note.trim()) {
      const label =
        entry.slot === 'morning'
          ? 'Morning'
          : entry.slot === 'afternoon'
            ? 'Afternoon'
            : 'Evening';
      noteParts.push(entries.length > 1 ? `${label}: ${entry.note.trim()}` : entry.note.trim());
    }
    if (entry.updatedAt > latestUpdated || entries.length === 1) {
      latestUpdated = entry.updatedAt;
    }
  }

  return {
    date: params.date,
    periodStatus: params.periodStatus,
    manualCycleDay: params.manualCycleDay,
    checkIns: params.checkIns,
    moods: Array.from(moodSet),
    cues: Array.from(cueSet),
    partnerResponses: Array.from(responseSet),
    note: noteParts.join(' · '),
    likes: Array.from(likeMap.values()),
    dislikes: Array.from(dislikeMap.values()),
    updatedAt: latestUpdated,
  };
}

export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(dateStr: string, delta: number): string {
  const dt = parseLocalDate(dateStr);
  dt.setDate(dt.getDate() + delta);
  return toLocalDateString(dt);
}

export function diffDays(fromDateStr: string, toDateStr: string): number {
  const a = parseLocalDate(fromDateStr).getTime();
  const b = parseLocalDate(toDateStr).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function formatReadableDate(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1, 12, 0, 0).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Extracts distinct cycle start dates from logs where periodStatus === 'yes'.
 * Consecutive period days (within 10 days of the cycle start) belong to the same bleed.
 */
export function extractCycleStarts(logs: DailyLog[]): CycleStartInfo[] {
  const periodDates = logs
    .filter((l) => l.periodStatus === 'yes')
    .map((l) => l.date)
    .sort((a, b) => a.localeCompare(b));

  if (periodDates.length === 0) return [];

  const starts: string[] = [periodDates[0]];
  for (let i = 1; i < periodDates.length; i++) {
    const prevStart = starts[starts.length - 1];
    const gapFromStart = diffDays(prevStart, periodDates[i]);
    const gapFromPrevDay = diffDays(periodDates[i - 1], periodDates[i]);
    // A new cycle starts if at least 14 days have passed since previous start AND > 4 days since last bleeding day
    if (gapFromStart >= 14 && gapFromPrevDay >= 5) {
      starts.push(periodDates[i]);
    }
  }

  return starts.map((startDate, idx) => ({
    startDate,
    lengthFromPrevious:
      idx > 0 ? diffDays(starts[idx - 1], startDate) : null,
  }));
}

export function computeEffectiveCycleLength(
  cycleStarts: CycleStartInfo[],
  settings: CycleSettings
): { observedAverage: number | null; effectiveLength: number } {
  const validIntervals = cycleStarts
    .map((c) => c.lengthFromPrevious)
    .filter((len): len is number => len !== null && len >= 18 && len <= 45);

  if (validIntervals.length === 0) {
    return {
      observedAverage: null,
      effectiveLength: settings.averageCycleLength,
    };
  }

  const avg = Math.round(
    validIntervals.reduce((acc, v) => acc + v, 0) / validIntervals.length
  );
  return {
    observedAverage: avg,
    effectiveLength: avg,
  };
}

export function assessConfidence(
  logs: DailyLog[],
  cycleStarts: CycleStartInfo[],
  settings: CycleSettings
): ConfidenceAssessment {
  const { observedAverage, effectiveLength } = computeEffectiveCycleLength(
    cycleStarts,
    settings
  );
  // Complete cycles = number of intervals between logged period starts
  const completeCycles = Math.max(0, cycleStarts.length - 1);
  const daysLogged = logs.length;

  if (cycleStarts.length === 0 && !settings.manualAnchorDate) {
    return {
      level: 'Low',
      cyclesLogged: 0,
      daysLogged,
      observedAverageLength: null,
      effectiveCycleLength: effectiveLength,
      summary:
        'No period start dates logged yet. Log when bleeding starts to establish a baseline.',
    };
  }

  if (completeCycles === 0) {
    return {
      level: 'Building',
      cyclesLogged: 0,
      daysLogged,
      observedAverageLength: null,
      effectiveCycleLength: effectiveLength,
      summary: `1 bleed start logged · Using ${effectiveLength}-day baseline until a second cycle start confirms her typical length.`,
    };
  }

  if (completeCycles === 1) {
    return {
      level: 'Moderate',
      cyclesLogged: 1,
      daysLogged,
      observedAverageLength: observedAverage,
      effectiveCycleLength: effectiveLength,
      summary: `1 full cycle interval observed (${effectiveLength} days) · Predictions improve once 2–3 cycles are recorded.`,
    };
  }

  return {
    level: 'Higher',
    cyclesLogged: completeCycles,
    daysLogged,
    observedAverageLength: observedAverage,
    effectiveCycleLength: effectiveLength,
    summary: `${completeCycles} completed cycles observed · Averaging ${effectiveLength} days (natural variation of 2–4 days is still normal).`,
  };
}

export function phaseForCycleDay(
  cycleDay: number,
  cycleLength: number,
  periodLength: number
): CyclePhase {
  if (cycleDay <= periodLength) return 'Menstrual';
  const ovulationCenter = Math.max(periodLength + 4, cycleLength - 14);
  const ovulationStart = ovulationCenter - 2;
  const ovulationEnd = ovulationCenter + 1;
  const lateLutealStart = Math.max(ovulationEnd + 2, cycleLength - 6);

  if (cycleDay < ovulationStart) return 'Follicular';
  if (cycleDay <= ovulationEnd) return 'Ovulation';
  if (cycleDay >= lateLutealStart) return 'Late Luteal';
  // Early luteal (between ovulation and late luteal) — group gently with Follicular/Baseline transition or Late Luteal?
  // For clarity across the 4 named phases requested (Menstrual, Follicular, Ovulation, Late Luteal), days right after ovulation stay Follicular/Mid-cycle until Late Luteal window starts, or if cycleDay > ovulationEnd we can treat up to lateLutealStart - 1 as Follicular/Mid-cycle.
  return 'Follicular';
}

export function estimateDayCycle(
  targetDate: string,
  logsByDate: Map<string, DailyLog>,
  cycleStarts: CycleStartInfo[],
  effectiveCycleLength: number,
  settings: CycleSettings
): DayCycleEstimate {
  const existingLog = logsByDate.get(targetDate);
  const isLoggedPeriod = existingLog?.periodStatus === 'yes';

  // If user explicitly set manualCycleDay on this log, respect it immediately
  if (existingLog?.manualCycleDay && existingLog.manualCycleDay > 0) {
    const cycleDay = existingLog.manualCycleDay;
    const phase = isLoggedPeriod
      ? 'Menstrual'
      : phaseForCycleDay(cycleDay, effectiveCycleLength, settings.typicalPeriodLength);
    const remaining = Math.max(0, effectiveCycleLength - cycleDay + 1);
    return {
      date: targetDate,
      cycleDay,
      phase,
      isPredictedPeriod: !isLoggedPeriod && cycleDay <= settings.typicalPeriodLength,
      isLoggedPeriod,
      daysUntilNextPeriod: remaining,
    };
  }

  // Find latest cycle start on or before targetDate, or fall back to earliest start / manual anchor
  const anchorStarts = [...cycleStarts.map((c) => c.startDate)];
  if (anchorStarts.length === 0 && settings.manualAnchorDate && settings.manualAnchorCycleDay) {
    const inferredStart = addDays(
      settings.manualAnchorDate,
      -(settings.manualAnchorCycleDay - 1)
    );
    anchorStarts.push(inferredStart);
  }

  if (anchorStarts.length === 0) {
    return {
      date: targetDate,
      cycleDay: null,
      phase: isLoggedPeriod ? 'Menstrual' : 'Uncertain',
      isPredictedPeriod: false,
      isLoggedPeriod,
      daysUntilNextPeriod: null,
    };
  }

  // Find the closest cycle start <= targetDate
  let refStart: string | null = null;
  for (let i = anchorStarts.length - 1; i >= 0; i--) {
    if (anchorStarts[i] <= targetDate) {
      refStart = anchorStarts[i];
      break;
    }
  }

  if (!refStart) {
    // targetDate is earlier than our earliest logged start
    const earliest = anchorStarts[0];
    const daysBefore = diffDays(targetDate, earliest);
    if (daysBefore <= effectiveCycleLength * 2) {
      const mod = ((effectiveCycleLength - (daysBefore % effectiveCycleLength)) % effectiveCycleLength) + 1;
      return {
        date: targetDate,
        cycleDay: mod,
        phase: isLoggedPeriod
          ? 'Menstrual'
          : phaseForCycleDay(mod, effectiveCycleLength, settings.typicalPeriodLength),
        isPredictedPeriod: mod <= settings.typicalPeriodLength,
        isLoggedPeriod,
        daysUntilNextPeriod: effectiveCycleLength - mod + 1,
      };
    }
    return {
      date: targetDate,
      cycleDay: null,
      phase: isLoggedPeriod ? 'Menstrual' : 'Uncertain',
      isPredictedPeriod: false,
      isLoggedPeriod,
      daysUntilNextPeriod: null,
    };
  }

  const rawDiff = diffDays(refStart, targetDate); // 0 on startDate
  // Wrap forward for future predictions using effectiveCycleLength
  const cycleIndex = Math.floor(rawDiff / effectiveCycleLength);
  const cycleDay = (rawDiff % effectiveCycleLength) + 1;
  const isFutureProjection = cycleIndex >= 1;
  const isPredictedPeriod =
    !isLoggedPeriod && cycleDay <= settings.typicalPeriodLength && rawDiff >= 0;

  // If current ongoing cycle is running past effectiveCycleLength (e.g. Day 30 when avg is 28) without a new bleed logged yet,
  // avoid wrapping into "Predicted Menstrual" if targetDate is today or past; only project forward cycles into the future.
  const todayStr = toLocalDateString(new Date());
  if (cycleIndex === 1 && targetDate <= todayStr && rawDiff < effectiveCycleLength + 7) {
    // Late cycle still in Late Luteal waiting for bleed
    const extendedDay = rawDiff + 1;
    return {
      date: targetDate,
      cycleDay: extendedDay,
      phase: isLoggedPeriod ? 'Menstrual' : 'Late Luteal',
      isPredictedPeriod: false,
      isLoggedPeriod,
      daysUntilNextPeriod: 0,
    };
  }

  const phase = isLoggedPeriod
    ? 'Menstrual'
    : phaseForCycleDay(
        cycleDay,
        effectiveCycleLength,
        settings.typicalPeriodLength
      );

  const daysUntilNextPeriod = isFutureProjection
    ? effectiveCycleLength - cycleDay + 1
    : Math.max(0, effectiveCycleLength - rawDiff);

  return {
    date: targetDate,
    cycleDay,
    phase,
    isPredictedPeriod,
    isLoggedPeriod,
    daysUntilNextPeriod,
  };
}

export function analyzeCycleSummary(
  logs: DailyLog[],
  settings: CycleSettings,
  referenceDate: string
): CycleSummary {
  const logsByDate = new Map<string, DailyLog>();
  for (const log of logs) {
    logsByDate.set(log.date, log);
  }

  const cycleStarts = extractCycleStarts(logs);
  const confidence = assessConfidence(logs, cycleStarts, settings);
  const currentEstimate = estimateDayCycle(
    referenceDate,
    logsByDate,
    cycleStarts,
    confidence.effectiveCycleLength,
    settings
  );

  // Next period start projection from latest anchor
  let nextPeriodStart: string | null = null;
  let nextPeriodWindowEnd: string | null = null;
  if (cycleStarts.length > 0) {
    const latestStart = cycleStarts[cycleStarts.length - 1].startDate;
    let projected = addDays(latestStart, confidence.effectiveCycleLength);
    // If projected is already in the past relative to referenceDate by > 7 days, advance
    while (diffDays(referenceDate, projected) < -7) {
      projected = addDays(projected, confidence.effectiveCycleLength);
    }
    nextPeriodStart = projected;
    nextPeriodWindowEnd = addDays(
      projected,
      Math.max(1, settings.typicalPeriodLength - 1)
    );
  } else if (settings.manualAnchorDate && settings.manualAnchorCycleDay) {
    const inferredStart = addDays(
      settings.manualAnchorDate,
      -(settings.manualAnchorCycleDay - 1)
    );
    const projected = addDays(inferredStart, confidence.effectiveCycleLength);
    nextPeriodStart = projected;
    nextPeriodWindowEnd = addDays(
      projected,
      Math.max(1, settings.typicalPeriodLength - 1)
    );
  }

  // Analyze pre-period window (2 to 5 days before each logged cycle start, plus day -1)
  const prePeriodLogs: DailyLog[] = [];
  const windowsWithLogs = new Set<string>();
  const labelWindows = new Map<string, Set<string>>();

  for (const cs of cycleStarts) {
    for (let offset = 1; offset <= 5; offset++) {
      const d = addDays(cs.startDate, -offset);
      const l = logsByDate.get(d);
      if (l) {
        prePeriodLogs.push(l);
        windowsWithLogs.add(cs.startDate);
        for (const m of l.moods) {
          if (!labelWindows.has(m)) labelWindows.set(m, new Set());
          labelWindows.get(m)!.add(cs.startDate);
        }
        for (const c of l.cues) {
          if (!labelWindows.has(c)) labelWindows.set(c, new Set());
          labelWindows.get(c)!.add(cs.startDate);
        }
      }
    }
  }

  const moodTotalCounts = new Map<MoodTone, number>();
  const cueTotalCounts = new Map<PhysicalCue, number>();
  for (const log of logs) {
    for (const m of log.moods) {
      moodTotalCounts.set(m, (moodTotalCounts.get(m) ?? 0) + 1);
    }
    for (const c of log.cues) {
      cueTotalCounts.set(c, (cueTotalCounts.get(c) ?? 0) + 1);
    }
  }

  const preMoodCounts = new Map<string, number>();
  const preCueCounts = new Map<string, number>();
  const responseCountsInPre = new Map<PartnerResponseTag, number>();

  for (const log of prePeriodLogs) {
    for (const m of log.moods) {
      preMoodCounts.set(m, (preMoodCounts.get(m) ?? 0) + 1);
    }
    for (const c of log.cues) {
      preCueCounts.set(c, (preCueCounts.get(c) ?? 0) + 1);
    }
    for (const r of log.partnerResponses) {
      if (!isOffTrackResponse(r)) {
        responseCountsInPre.set(r, (responseCountsInPre.get(r) ?? 0) + 1);
      }
    }
  }

  const prePeriodPatterns: RecurringPatternItem[] = [];
  const totalPreDays = prePeriodLogs.length;
  const totalLogs = Math.max(1, logs.length);

  if (totalPreDays > 0) {
    for (const [label, count] of preMoodCounts.entries()) {
      const overall = moodTotalCounts.get(label as MoodTone) ?? count;
      prePeriodPatterns.push({
        label,
        category: 'mood',
        prePeriodCount: count,
        prePeriodTotalDays: totalPreDays,
        prePeriodRate: count / totalPreDays,
        overallRate: overall / totalLogs,
        windowsAppeared: labelWindows.get(label)?.size ?? 0,
        totalPrePeriodWindows: windowsWithLogs.size,
      });
    }
    for (const [label, count] of preCueCounts.entries()) {
      const overall = cueTotalCounts.get(label as PhysicalCue) ?? count;
      prePeriodPatterns.push({
        label,
        category: 'cue',
        prePeriodCount: count,
        prePeriodTotalDays: totalPreDays,
        prePeriodRate: count / totalPreDays,
        overallRate: overall / totalLogs,
        windowsAppeared: labelWindows.get(label)?.size ?? 0,
        totalPrePeriodWindows: windowsWithLogs.size,
      });
    }
  }

  prePeriodPatterns.sort((a, b) => {
    if (b.prePeriodRate !== a.prePeriodRate) {
      return b.prePeriodRate - a.prePeriodRate;
    }
    return b.prePeriodCount - a.prePeriodCount;
  });

  const overallMoodCounts = Array.from(moodTotalCounts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);

  const overallCueCounts = Array.from(cueTotalCounts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);

  const topUpliftingMoods = overallMoodCounts.filter((m) =>
    isPositiveMood(m.label)
  );
  const topSensitiveMoods = overallMoodCounts.filter((m) =>
    isSensitiveMood(m.label)
  );
  const upliftingMoodDaysCount = logs.filter((l) =>
    l.moods.some((m) => isPositiveMood(m))
  ).length;
  const sensitiveMoodDaysCount = logs.filter((l) =>
    l.moods.some((m) => isSensitiveMood(m))
  ).length;

  const topPositiveCues = overallCueCounts.filter((c) => isPositiveCue(c.label));
  const topSensitiveCues = overallCueCounts.filter((c) => !isPositiveCue(c.label));
  const positiveDaysCount = logs.filter((l) =>
    l.cues.some((c) => isPositiveCue(c))
  ).length;
  const sensitiveDaysCount = logs.filter((l) =>
    l.cues.some((c) => !isPositiveCue(c))
  ).length;

  const helpfulResponsesInLateLuteal = Array.from(
    responseCountsInPre.entries()
  )
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);

  const overallResponseCounts = new Map<PartnerResponseTag, number>();
  const overallOffTrackCounts = new Map<PartnerResponseTag, number>();
  let offTrackDaysCount = 0;
  let repairRecoveryCount = 0;

  for (const log of logs) {
    let dayHasOffTrack = false;
    for (const r of log.partnerResponses) {
      if (isOffTrackResponse(r)) {
        dayHasOffTrack = true;
        overallOffTrackCounts.set(r, (overallOffTrackCounts.get(r) ?? 0) + 1);
      } else {
        overallResponseCounts.set(r, (overallResponseCounts.get(r) ?? 0) + 1);
      }
    }
    if (dayHasOffTrack) {
      offTrackDaysCount += 1;
      const recoveredSameOrNext = [0, 1, 2].some((offset) => {
        const candidate = logsByDate.get(addDays(log.date, offset));
        return Boolean(
          candidate && candidate.partnerResponses.some((r) => !isOffTrackResponse(r))
        );
      });
      if (recoveredSameOrNext) {
        repairRecoveryCount += 1;
      }
    }
  }
  const overallHelpfulResponses = Array.from(overallResponseCounts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
  const overallOffTrackResponses = Array.from(overallOffTrackCounts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);

  const symptomClusters = computeSymptomClusters(logs);

  const { timeOfDayInsights, slotBreakdowns, multiSlotDaysCount } =
    analyzeTimeOfDayPatterns(
      logs,
      logsByDate,
      cycleStarts,
      confidence.effectiveCycleLength,
      settings
    );

  return {
    cycleStarts,
    confidence,
    nextPeriodStart,
    nextPeriodWindowEnd,
    currentEstimate,
    prePeriodPatterns: prePeriodPatterns.slice(0, 6),
    symptomClusters,
    timeOfDayInsights,
    slotBreakdowns,
    multiSlotDaysCount,
    overallMoodCounts,
    overallCueCounts,
    topUpliftingMoods,
    topSensitiveMoods,
    upliftingMoodDaysCount,
    sensitiveMoodDaysCount,
    topPositiveCues,
    topSensitiveCues,
    positiveDaysCount,
    sensitiveDaysCount,
    helpfulResponsesInLateLuteal,
    overallHelpfulResponses,
    overallOffTrackResponses,
    offTrackDaysCount,
    repairRecoveryCount,
  };
}

function computeSymptomClusters(logs: DailyLog[]): SymptomClusterItem[] {
  if (logs.length === 0) return [];
  const total = logs.length;

  const isThermalSleep = (l: DailyLog) =>
    l.cues.includes('Night sweats / Hot flashes') ||
    l.cues.includes('Temperature sensitivity') ||
    l.cues.includes('Restless sleep') ||
    l.cues.includes('Poor sleep');

  const isThermalAndFog = (l: DailyLog) =>
    (l.cues.includes('Night sweats / Hot flashes') ||
      l.cues.includes('Restless sleep') ||
      l.cues.includes('Poor sleep')) &&
    (l.cues.includes('Brain fog') ||
      l.cues.includes('Sudden fatigue') ||
      l.cues.includes('Fatigue / Low energy'));

  const isEnergyBatteryDip = (l: DailyLog) =>
    (l.cues.includes('Sudden fatigue') ||
      l.cues.includes('Fatigue / Low energy') ||
      l.cues.includes('Lower social battery')) &&
    (l.moods.includes('Flat / withdrawn') ||
      l.moods.includes('Sensitive / teary') ||
      l.moods.includes('Overwhelmed') ||
      l.moods.includes('Irritable') ||
      l.moods.includes('Low / Withdrawn') ||
      l.moods.includes('Sensitive'));

  const isStressLoad = (l: DailyLog) =>
    l.cues.includes('High stress / Work pressure') &&
    (l.moods.includes('Anxious / tense') ||
      l.moods.includes('Overwhelmed') ||
      l.moods.includes('Irritable') ||
      l.moods.includes('Stressed') ||
      l.cues.includes('Restless sleep'));

  const defs: Array<{
    id: string;
    title: string;
    summary: string;
    predicate: (l: DailyLog) => boolean;
  }> = [
    {
      id: 'cluster-thermal-fog',
      title: 'Sleep Disruption + Brain Fog / Sudden Fatigue',
      summary:
        'Days where restless sleep or night sweats co-occurred with daytime brain fog or sudden energy drops.',
      predicate: isThermalAndFog,
    },
    {
      id: 'cluster-thermal-sleep',
      title: 'Temperature Shifts & Interrupted Sleep',
      summary:
        'Days featuring night sweats, hot flashes, temperature sensitivity, or fragmented sleep.',
      predicate: isThermalSleep,
    },
    {
      id: 'cluster-energy-battery',
      title: 'Low Energy + Social Battery Compression',
      summary:
        'Days combining sudden fatigue or lower social battery with quieter, sensitive, or irritable moods.',
      predicate: isEnergyBatteryDip,
    },
    {
      id: 'cluster-stress-carryover',
      title: 'Work Pressure + Tension / Restless Rest',
      summary:
        'Days where outside work stress overlapped with tension or lighter sleep.',
      predicate: isStressLoad,
    },
  ];

  return defs
    .map((def) => {
      const matchCount = logs.filter(def.predicate).length;
      return {
        id: def.id,
        title: def.title,
        summary: def.summary,
        matchCount,
        totalDaysConsidered: total,
        rate: matchCount / total,
      };
    })
    .filter((item) => item.matchCount >= 2)
    .sort((a, b) => b.matchCount - a.matchCount);
}

function analyzeTimeOfDayPatterns(
  logs: DailyLog[],
  logsByDate: Map<string, DailyLog>,
  cycleStarts: CycleStartInfo[],
  effectiveCycleLength: number,
  settings: CycleSettings
): {
  timeOfDayInsights: TimeOfDayInsight[];
  slotBreakdowns: SlotBreakdown[];
  multiSlotDaysCount: number;
} {
  const slotsOrder: CheckInSlot[] = ['morning', 'afternoon', 'evening'];
  const slotLabels: Record<CheckInSlot, string> = {
    morning: 'Morning',
    afternoon: 'Afternoon',
    evening: 'Evening',
  };

  const slotMoodCounts: Record<CheckInSlot, Map<MoodTone, number>> = {
    morning: new Map(),
    afternoon: new Map(),
    evening: new Map(),
  };
  const slotCueCounts: Record<CheckInSlot, Map<PhysicalCue, number>> = {
    morning: new Map(),
    afternoon: new Map(),
    evening: new Map(),
  };
  const slotTotals: Record<CheckInSlot, number> = {
    morning: 0,
    afternoon: 0,
    evening: 0,
  };

  interface AnnotatedEntry {
    date: string;
    phase: CyclePhase;
    entry: CheckInEntry;
  }
  const allEntries: AnnotatedEntry[] = [];
  let multiSlotDaysCount = 0;

  for (const log of logs) {
    const daySlots = getDayCheckIns(log);
    const loggedKeys = slotsOrder.filter((s) => Boolean(daySlots[s]));
    if (loggedKeys.length >= 2) {
      multiSlotDaysCount += 1;
    }
    const dayEstimate = estimateDayCycle(
      log.date,
      logsByDate,
      cycleStarts,
      effectiveCycleLength,
      settings
    );
    for (const s of loggedKeys) {
      const entry = daySlots[s]!;
      slotTotals[s] += 1;
      for (const m of entry.moods) {
        slotMoodCounts[s].set(m, (slotMoodCounts[s].get(m) ?? 0) + 1);
      }
      for (const c of entry.cues) {
        slotCueCounts[s].set(c, (slotCueCounts[s].get(c) ?? 0) + 1);
      }
      allEntries.push({
        date: log.date,
        phase: dayEstimate.phase,
        entry,
      });
    }
  }

  const slotBreakdowns: SlotBreakdown[] = slotsOrder.map((slot) => ({
    slot,
    label: slotLabels[slot],
    totalCheckIns: slotTotals[slot],
    topMoods: Array.from(slotMoodCounts[slot].entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3),
    topCues: Array.from(slotCueCounts[slot].entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3),
  }));

  const insights: TimeOfDayInsight[] = [];

  // 1. Late Luteal Evening energy & social battery dip vs Morning
  const lateLutealEvenings = allEntries.filter(
    (e) => e.phase === 'Late Luteal' && e.entry.slot === 'evening'
  );
  const lateLutealMornings = allEntries.filter(
    (e) => e.phase === 'Late Luteal' && e.entry.slot === 'morning'
  );
  const isEveningDip = (entry: CheckInEntry) =>
    entry.cues.includes('Fatigue / Low energy') ||
    entry.cues.includes('Lower social battery') ||
    entry.moods.includes('Flat / withdrawn') ||
    entry.moods.includes('Overwhelmed') ||
    entry.moods.includes('Low / Withdrawn');

  const lateLutealEveningDips = lateLutealEvenings.filter((e) =>
    isEveningDip(e.entry)
  );
  const lateLutealMorningDips = lateLutealMornings.filter((e) =>
    isEveningDip(e.entry)
  );
  if (lateLutealEvenings.length >= 2 && lateLutealEveningDips.length >= 2) {
    const evePct = Math.round(
      (lateLutealEveningDips.length / lateLutealEvenings.length) * 100
    );
    const mornPct =
      lateLutealMornings.length > 0
        ? Math.round(
            (lateLutealMorningDips.length / lateLutealMornings.length) * 100
          )
        : null;
    insights.push({
      id: 'luteal-evening-dip',
      headline:
        'Energy and social battery often dip in the Evening during the Late Luteal window',
      detail:
        mornPct !== null
          ? `Observed in ${lateLutealEveningDips.length} of ${lateLutealEvenings.length} Late Luteal evening check-ins (${evePct}%) compared to ${mornPct}% of Late Luteal mornings—keep weeknight expectations low-key.`
          : `Observed in ${lateLutealEveningDips.length} of ${lateLutealEvenings.length} Late Luteal evening check-ins (${evePct}%)—favor calm nights in.`,
      focusSlot: 'evening',
      phaseContext: 'Late Luteal',
      sampleCount: lateLutealEveningDips.length,
    });
  }

  // 2. High work stress earlier in day correlating with Afternoon/Evening irritability or withdrawal
  let highStressDays = 0;
  let stressCarryoverCount = 0;
  for (const log of logs) {
    const daySlots = getDayCheckIns(log);
    const am = daySlots.morning;
    const pm = daySlots.afternoon;
    const eve = daySlots.evening;
    const hadWorkStress =
      am?.cues.includes('High stress / Work pressure') ||
      pm?.cues.includes('High stress / Work pressure');
    if (hadWorkStress) {
      highStressDays += 1;
      const laterTension =
        pm?.moods.includes('Irritable') ||
        pm?.moods.includes('Anxious / tense') ||
        pm?.moods.includes('Overwhelmed') ||
        pm?.moods.includes('Stressed') ||
        eve?.moods.includes('Irritable') ||
        eve?.moods.includes('Flat / withdrawn') ||
        eve?.moods.includes('Low / Withdrawn') ||
        eve?.cues.includes('Lower social battery');
      if (laterTension) {
        stressCarryoverCount += 1;
      }
    }
  }
  if (highStressDays >= 2 && stressCarryoverCount >= 2) {
    insights.push({
      id: 'stress-afternoon-carryover',
      headline:
        'Afternoon irritability or low social battery frequently follows high work stress',
      detail: `On ${stressCarryoverCount} of ${highStressDays} days tagged with High stress / Work pressure, Afternoon or Evening tension followed—often external workload rather than cycle phase alone.`,
      focusSlot: 'afternoon',
      phaseContext: 'All Windows',
      sampleCount: stressCarryoverCount,
    });
  }

  // 3. Menstrual Morning comfort / physical symptoms
  const menstrualMornings = allEntries.filter(
    (e) => e.phase === 'Menstrual' && e.entry.slot === 'morning'
  );
  const menstrualMornPhysical = menstrualMornings.filter(
    (e) =>
      e.entry.cues.includes('Cramps / Headache / Bloating') ||
      e.entry.cues.includes('Fatigue / Low energy') ||
      e.entry.cues.includes('Poor sleep')
  );
  if (menstrualMornings.length >= 2 && menstrualMornPhysical.length >= 2) {
    const pct = Math.round(
      (menstrualMornPhysical.length / menstrualMornings.length) * 100
    );
    insights.push({
      id: 'menstrual-morning-cues',
      headline:
        'Physical discomfort and fatigue show up early in Menstrual mornings',
      detail: `Logged in ${menstrualMornPhysical.length} of ${menstrualMornings.length} Menstrual morning check-ins (${pct}%)—handling morning coffee, breakfast, or early errands relieves pressure fast.`,
      focusSlot: 'morning',
      phaseContext: 'Menstrual',
      sampleCount: menstrualMornPhysical.length,
    });
  }

  // 4. Follicular & Ovulation positive momentum across slots (or overall uplifting check-ins)
  const highEnergyEntries = allEntries.filter(
    (e) =>
      (e.phase === 'Follicular' || e.phase === 'Ovulation') &&
      !e.entry.moods.some((m) => isSensitiveMood(m)) &&
      (e.entry.moods.some((m) => isPositiveMood(m)) ||
        e.entry.cues.some((c) => isPositiveCue(c)))
  );
  const allPositiveEntries = allEntries.filter(
    (e) =>
      (e.entry.moods.some((m) => isPositiveMood(m)) ||
        e.entry.cues.some((c) => isPositiveCue(c))) &&
      !e.entry.moods.some((m) => isSensitiveMood(m)) &&
      !e.entry.cues.some((c) => !isPositiveCue(c))
  );
  if (highEnergyEntries.length >= 2) {
    const bySlot: Record<CheckInSlot, number> = {
      morning: 0,
      afternoon: 0,
      evening: 0,
    };
    for (const item of highEnergyEntries) {
      bySlot[item.entry.slot] += 1;
    }
    const peakSlot = slotsOrder.reduce((best, cur) =>
      bySlot[cur] > bySlot[best] ? cur : best
    );
    insights.push({
      id: 'follicular-peak-slot',
      headline: `Uplifting moods and high energy peak in the ${slotLabels[peakSlot]} during Follicular & Ovulation`,
      detail: `${bySlot[peakSlot]} of ${highEnergyEntries.length} thriving Follicular/Ovulation check-ins appeared in the ${slotLabels[peakSlot]}—a prime window for fun dates, playful banter, and deeper connection.`,
      focusSlot: peakSlot,
      phaseContext: 'Follicular',
      sampleCount: highEnergyEntries.length,
    });
  } else if (allPositiveEntries.length >= 3) {
    const bySlot: Record<CheckInSlot, number> = {
      morning: 0,
      afternoon: 0,
      evening: 0,
    };
    for (const item of allPositiveEntries) {
      bySlot[item.entry.slot] += 1;
    }
    const peakSlot = slotsOrder.reduce((best, cur) =>
      bySlot[cur] > bySlot[best] ? cur : best
    );
    insights.push({
      id: 'positive-peak-slot',
      headline: `Warm, uplifting check-ins show up most often in the ${slotLabels[peakSlot]}`,
      detail: `${bySlot[peakSlot]} of ${allPositiveEntries.length} uplifting check-ins were logged in the ${slotLabels[peakSlot]}—great timing for spontaneous plans, walks, or meaningful conversation.`,
      focusSlot: peakSlot,
      phaseContext: 'All Windows',
      sampleCount: allPositiveEntries.length,
    });
  }

  // 5. Morning Night Sweats / Restless Sleep -> Afternoon Brain Fog / Sudden Fatigue carryover
  let sleepDisruptedDays = 0;
  let fogFatigueCarryover = 0;
  for (const log of logs) {
    const daySlots = getDayCheckIns(log);
    const am = daySlots.morning;
    const pm = daySlots.afternoon;
    const eve = daySlots.evening;
    const morningDisrupted =
      am?.cues.includes('Night sweats / Hot flashes') ||
      am?.cues.includes('Restless sleep') ||
      am?.cues.includes('Poor sleep');
    if (morningDisrupted) {
      sleepDisruptedDays += 1;
      const laterImpact =
        pm?.cues.includes('Brain fog') ||
        pm?.cues.includes('Sudden fatigue') ||
        eve?.cues.includes('Sudden fatigue') ||
        eve?.cues.includes('Lower social battery');
      if (laterImpact) {
        fogFatigueCarryover += 1;
      }
    }
  }
  if (sleepDisruptedDays >= 2 && fogFatigueCarryover >= 2) {
    insights.push({
      id: 'sleep-fog-carryover',
      headline:
        'Restless nights or night sweats frequently carry into Afternoon brain fog and sudden fatigue',
      detail: `Observed on ${fogFatigueCarryover} of ${sleepDisruptedDays} days starting with disrupted sleep—keeping afternoon logistics light and offering zero-guilt rest evenings helps most.`,
      focusSlot: 'afternoon',
      phaseContext: 'All Windows',
      sampleCount: fogFatigueCarryover,
    });
  }

  return {
    timeOfDayInsights: insights.slice(0, 4),
    slotBreakdowns,
    multiSlotDaysCount,
  };
}

const LEVEL_TITLES = [
  'Getting Started',
  'Attentive Observer',
  'Steady Partner',
  'Thoughtful Co-Pilot',
  'Reliable Anchor',
  'Seasoned Ally',
];

export function computeHabitStats(
  logs: DailyLog[],
  cycleStarts: CycleStartInfo[],
  referenceDate: string,
  plannedMilestonesCount = 0,
  lifeStage: PartnerLifeStage = 'standard'
): HabitStats {
  const loggedDates = new Set(logs.map((l) => l.date));
  const totalDaysLogged = loggedDates.size;

  // Forgiving streak:
  // If today isn't logged yet, start from yesterday so the streak doesn't look broken mid-day.
  // Allows 1 missed day ("grace day") inside a contiguous check-in run without resetting the streak.
  let cursor = loggedDates.has(referenceDate)
    ? referenceDate
    : addDays(referenceDate, -1);

  let forgivingStreakDays = 0;
  let graceUsedInStreak = false;
  let consecutiveMisses = 0;

  if (loggedDates.has(cursor)) {
    for (let i = 0; i < 365; i++) {
      if (loggedDates.has(cursor)) {
        forgivingStreakDays += 1;
        consecutiveMisses = 0;
      } else {
        consecutiveMisses += 1;
        if (!graceUsedInStreak && consecutiveMisses === 1) {
          // Check if the day before this missed day was logged (grace bridge)
          const dayBefore = addDays(cursor, -1);
          if (loggedDates.has(dayBefore)) {
            graceUsedInStreak = true;
          } else {
            break;
          }
        } else {
          break;
        }
      }
      cursor = addDays(cursor, -1);
    }
  }

  let totalSupportActions = 0;
  let notesCount = 0;
  let multiSlotDaysCount = 0;

  for (const log of logs) {
    const daySlots = getDayCheckIns(log);
    const slotEntries = Object.values(daySlots).filter((e): e is CheckInEntry =>
      Boolean(e)
    );
    if (slotEntries.length >= 2) {
      multiSlotDaysCount += 1;
    }
    if (slotEntries.length > 0) {
      for (const entry of slotEntries) {
        totalSupportActions += entry.partnerResponses.filter(
          (r) => !isOffTrackResponse(r)
        ).length;
        if (entry.note.trim().length > 0) notesCount += 1;
      }
    } else {
      totalSupportActions += log.partnerResponses.filter(
        (r) => !isOffTrackResponse(r)
      ).length;
      if (log.note.trim().length > 0) notesCount += 1;
    }
  }

  // XP rewards the user's own consistency, multi-slot awareness, helpful actions, and planning ahead—never her emotions
  const supportXp =
    totalDaysLogged * 15 +
    multiSlotDaysCount * 10 +
    totalSupportActions * 10 +
    notesCount * 10 +
    plannedMilestonesCount * 35;
  const xpPerLevel = 120;
  const level = Math.floor(supportXp / xpPerLevel) + 1;
  const xpInCurrentLevel = supportXp % xpPerLevel;
  const levelTitle =
    LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];

  const completeCycles = Math.max(0, cycleStarts.length - 1);

  const milestones: MilestoneBadge[] =
    lifeStage === 'standard'
      ? [
          {
            id: 'cycle-1',
            title: '1 Full Cycle Logged',
            description: 'Observed a complete cycle from one start date to the next.',
            unlocked: completeCycles >= 1,
            progressLabel:
              completeCycles >= 1
                ? 'Unlocked'
                : `${cycleStarts.length > 0 ? '1 start logged' : '0 starts logged'} · Need 2 starts`,
          },
          {
            id: 'cycle-2',
            title: '2 Full Cycles Logged',
            description: 'Confirmed average length across two full cycles.',
            unlocked: completeCycles >= 2,
            progressLabel:
              completeCycles >= 2 ? 'Unlocked' : `${completeCycles}/2 cycles`,
          },
          {
            id: 'cycle-3',
            title: '3 Full Cycles Logged',
            description: 'Strong multi-cycle baseline for pre-period patterns.',
            unlocked: completeCycles >= 3,
            progressLabel:
              completeCycles >= 3 ? 'Unlocked' : `${completeCycles}/3 cycles`,
          },
          {
            id: 'actions-10',
            title: '10 Supportive Actions',
            description: 'Logged ten concrete ways you showed up for her.',
            unlocked: totalSupportActions >= 10,
            progressLabel:
              totalSupportActions >= 10
                ? 'Unlocked'
                : `${totalSupportActions}/10 actions`,
          },
        ]
      : [
          {
            id: 'days-7',
            title: '7 Days Logged',
            description: 'Built an initial weekly rhythm of attentive check-ins.',
            unlocked: totalDaysLogged >= 7,
            progressLabel:
              totalDaysLogged >= 7 ? 'Unlocked' : `${totalDaysLogged}/7 days`,
          },
          {
            id: 'days-14',
            title: '14 Days Logged',
            description: 'Two weeks of steady observation and pattern clarity.',
            unlocked: totalDaysLogged >= 14,
            progressLabel:
              totalDaysLogged >= 14 ? 'Unlocked' : `${totalDaysLogged}/14 days`,
          },
          {
            id: 'pulse-5',
            title: '5 Full-Day Pulses',
            description: 'Logged multiple time-of-day slots across five days.',
            unlocked: multiSlotDaysCount >= 5,
            progressLabel:
              multiSlotDaysCount >= 5
                ? 'Unlocked'
                : `${multiSlotDaysCount}/5 full-day pulses`,
          },
          {
            id: 'actions-10',
            title: '10 Supportive Actions',
            description: 'Logged ten concrete ways you showed up for her.',
            unlocked: totalSupportActions >= 10,
            progressLabel:
              totalSupportActions >= 10
                ? 'Unlocked'
                : `${totalSupportActions}/10 actions`,
          },
        ];

  return {
    forgivingStreakDays,
    graceUsedInStreak,
    totalDaysLogged,
    multiSlotDaysCount,
    totalSupportActions,
    plannedMilestonesCount,
    supportXp,
    level,
    levelTitle,
    xpInCurrentLevel,
    xpPerLevel,
    milestones,
  };
}
