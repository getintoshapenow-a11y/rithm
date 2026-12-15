import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  Heart,
  Moon,
  Plus,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Sunrise,
  Trash2,
  X,
} from 'lucide-react';
import {
  LIFE_STAGE_OPTIONS,
  getConnectionStyleOption,
  getGroupedCueOptionsForStage,
  getGroupedMoodOptions,
  getGroupedPartnerResponseOptions,
  isOffTrackResponse,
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
  ConnectionStylePreferences,
  CycleSettings,
  CycleSummary,
  DailyLog,
  FavoriteCategory,
  LoveNoteState,
  MoodTone,
  PartnerLifeStage,
  PartnerPreferencesProfile,
  PartnerResponseTag,
  PeriodStatus,
  PhysicalCue,
  PreferencePolarity,
} from '../types/cycle';
import {
  addDays,
  buildAggregatedDayLog,
  CHECK_IN_SLOTS,
  formatReadableDate,
  getDayCheckIns,
  getDefaultCheckInSlot,
  getLatestCheckInForDay,
  toLocalDateString,
} from '../utils/cycleEngine';
import { getPhaseVisuals } from '../utils/phaseStyle';
import {
  buildPersonalizedScript,
  FAVORITE_CATEGORIES,
  formatListNaturally,
  getFavoriteCategoryMeta,
  inferFavoriteCategory,
  pickByCategories,
  pickContextualPreferences,
} from '../utils/preferencesMatcher';
import type { VibeTheme } from '../utils/vibeTheme';
import { LikesDislikesProfileCard } from './LikesDislikesProfileCard';
import { LoveNoteCard } from './LoveNoteCard';
import { TodaysPulseBar } from './TodaysPulseBar';

interface QuickLogViewProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  existingLog: DailyLog | undefined;
  logs: DailyLog[];
  summary: CycleSummary;
  settings: CycleSettings;
  lifeStage: PartnerLifeStage;
  connectionStyles: ConnectionStylePreferences;
  preferencesProfile: PartnerPreferencesProfile;
  onAddPreference: (
    polarity: PreferencePolarity,
    text: string,
    category?: FavoriteCategory
  ) => void;
  onRemovePreference: (id: string) => void;
  onOpenFavoritesCheatsheet: () => void;
  onSaveLog: (
    log: DailyLog,
    slotLikes?: string[],
    slotDislikes?: string[],
    likeCategories?: Record<string, FavoriteCategory>
  ) => void;
  onDeleteLog: (date: string) => void;
  onUpdateSettings: (next: CycleSettings) => void;
  onGoToPatterns: () => void;
  onGoToGuide: () => void;
  onOpenReminders: () => void;
  notificationsEnabled: boolean;
  discreetMode: boolean;
  onLoadDemoStage: (stage: PartnerLifeStage) => void;
  isDemoActive: boolean;
  totalLogsCount: number;
  loveNoteState: LoveNoteState;
  onMarkNoteGiven: () => void;
  vibe: AppVibe;
  theme: VibeTheme;
}

export function QuickLogView({
  selectedDate,
  onSelectDate,
  existingLog,
  logs,
  summary,
  settings,
  lifeStage,
  connectionStyles,
  preferencesProfile,
  onAddPreference,
  onRemovePreference,
  onOpenFavoritesCheatsheet,
  onSaveLog,
  onDeleteLog,
  onUpdateSettings,
  onGoToPatterns,
  onGoToGuide,
  onOpenReminders,
  notificationsEnabled,
  discreetMode,
  onLoadDemoStage,
  isDemoActive,
  totalLogsCount,
  loveNoteState,
  onMarkNoteGiven,
  vibe,
  theme,
}: QuickLogViewProps) {
  const todayStr = toLocalDateString(new Date());

  const [activeSlot, setActiveSlot] = useState<CheckInSlot>(() =>
    getDefaultCheckInSlot()
  );

  const dayCheckIns = useMemo(
    () => getDayCheckIns(existingLog),
    [existingLog]
  );

  const activeSlotEntry = dayCheckIns[activeSlot];

  const [periodStatus, setPeriodStatus] = useState<PeriodStatus>(
    existingLog?.periodStatus ?? 'no'
  );
  const [manualCycleDayInput, setManualCycleDayInput] = useState<string>(
    existingLog?.manualCycleDay ? String(existingLog.manualCycleDay) : ''
  );
  const [moods, setMoods] = useState<MoodTone[]>(activeSlotEntry?.moods ?? []);
  const [cues, setCues] = useState<PhysicalCue[]>(activeSlotEntry?.cues ?? []);
  const [partnerResponses, setPartnerResponses] = useState<PartnerResponseTag[]>(
    activeSlotEntry?.partnerResponses ?? []
  );
  const [note, setNote] = useState<string>(activeSlotEntry?.note ?? '');
  const [likes, setLikes] = useState<string[]>(activeSlotEntry?.likes ?? []);
  const [dislikes, setDislikes] = useState<string[]>(
    activeSlotEntry?.dislikes ?? []
  );
  const [likeInput, setLikeInput] = useState<string>('');
  const [likeCategoryChoice, setLikeCategoryChoice] = useState<'auto' | FavoriteCategory>('auto');
  const [likeCategoriesMap, setLikeCategoriesMap] = useState<Record<string, FavoriteCategory>>({});
  const [dislikeInput, setDislikeInput] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [showCycleAdjust, setShowCycleAdjust] = useState<boolean>(false);
  const [confirmDelete, setConfirmDelete] = useState<boolean>(false);

  // Sync day-level fields and reset default slot when selectedDate changes
  useEffect(() => {
    setActiveSlot(getDefaultCheckInSlot());
    setPeriodStatus(existingLog?.periodStatus ?? 'no');
    setManualCycleDayInput(
      existingLog?.manualCycleDay ? String(existingLog.manualCycleDay) : ''
    );
    setSavedNotice(null);
    setConfirmDelete(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  // Keep day-level fields synced if existingLog updates externally (e.g. demo data loaded)
  useEffect(() => {
    setPeriodStatus(existingLog?.periodStatus ?? 'no');
    setManualCycleDayInput(
      existingLog?.manualCycleDay ? String(existingLog.manualCycleDay) : ''
    );
  }, [existingLog?.date, existingLog?.periodStatus, existingLog?.manualCycleDay]);

  // Sync slot-level fields whenever activeSlot or existingLog changes
  useEffect(() => {
    const slotData = dayCheckIns[activeSlot];
    setMoods(slotData?.moods ?? []);
    setCues(slotData?.cues ?? []);
    setPartnerResponses(slotData?.partnerResponses ?? []);
    setNote(slotData?.note ?? '');
    setLikes(slotData?.likes ?? []);
    setDislikes(slotData?.dislikes ?? []);
    setLikeInput('');
    setLikeCategoryChoice('auto');
    setLikeCategoriesMap({});
    setDislikeInput('');
    setConfirmDelete(false);
  }, [activeSlot, dayCheckIns]);

  const recentDates = useMemo(() => {
    const list: string[] = [];
    for (let i = 6; i >= 0; i--) {
      list.push(addDays(todayStr, -i));
    }
    return list;
  }, [todayStr]);

  const activeSlotLabel =
    CHECK_IN_SLOTS.find((s) => s.slot === activeSlot)?.label ?? 'Daily';

  const getValidManualDay = () => {
    const parsedDay = manualCycleDayInput.trim()
      ? parseInt(manualCycleDayInput.trim(), 10)
      : undefined;
    return parsedDay && !Number.isNaN(parsedDay) && parsedDay >= 1 && parsedDay <= 60
      ? parsedDay
      : undefined;
  };

  const handleSelectSlot = (nextSlot: CheckInSlot) => {
    setSavedNotice(null);
    setConfirmDelete(false);
    setActiveSlot(nextSlot);
  };

  const handlePeriodStatusChange = (nextStatus: PeriodStatus) => {
    setSavedNotice(null);
    setPeriodStatus(nextStatus);
    // If this date already has saved check-ins, persist unified day toggle immediately
    if (existingLog) {
      const updated = buildAggregatedDayLog({
        date: selectedDate,
        periodStatus: nextStatus,
        manualCycleDay: getValidManualDay(),
        checkIns: dayCheckIns,
      });
      onSaveLog(updated);
      setSavedNotice('Cycle status updated for today');
    }
  };

  const toggleMood = (value: MoodTone) => {
    setSavedNotice(null);
    setMoods((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const toggleCue = (value: PhysicalCue) => {
    setSavedNotice(null);
    setCues((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const toggleResponse = (value: PartnerResponseTag) => {
    setSavedNotice(null);
    setPartnerResponses((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const addUniqueTag = (list: string[], candidate: string): string[] => {
    const clean = candidate.trim();
    if (!clean) return list;
    if (list.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      return list;
    }
    return [...list, clean];
  };

  const handleAddLikeTag = () => {
    const clean = likeInput.trim();
    if (!clean) return;
    setSavedNotice(null);
    const chosenCat =
      likeCategoryChoice === 'auto'
        ? inferFavoriteCategory(clean)
        : likeCategoryChoice;
    setLikes((prev) => addUniqueTag(prev, clean));
    setLikeCategoriesMap((prev) => ({
      ...prev,
      [clean.toLowerCase()]: chosenCat,
    }));
    setLikeInput('');
  };

  const handleAssignTagCategory = (tag: string, category: FavoriteCategory) => {
    setLikeCategoriesMap((prev) => ({
      ...prev,
      [tag.toLowerCase()]: category,
    }));
    // Immediately reflect in Her Favorites profile as well
    onAddPreference('like', tag, category);
  };

  const handleAddDislikeTag = () => {
    const clean = dislikeInput.trim();
    if (!clean) return;
    setSavedNotice(null);
    setDislikes((prev) => addUniqueTag(prev, clean));
    setDislikeInput('');
  };

  const handleRemoveLikeTag = (tag: string) => {
    setSavedNotice(null);
    setLikes((prev) => prev.filter((item) => item !== tag));
  };

  const handleRemoveDislikeTag = (tag: string) => {
    setSavedNotice(null);
    setDislikes((prev) => prev.filter((item) => item !== tag));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const validManualDay = getValidManualDay();
    const pendingLike = likeInput.trim();
    const finalLikes = pendingLike ? addUniqueTag(likes, pendingLike) : likes;
    const finalLikeCats = { ...likeCategoriesMap };
    if (pendingLike) {
      finalLikeCats[pendingLike.toLowerCase()] =
        likeCategoryChoice === 'auto'
          ? inferFavoriteCategory(pendingLike)
          : likeCategoryChoice;
      setLikes(finalLikes);
      setLikeCategoriesMap(finalLikeCats);
      setLikeInput('');
    }
    const finalDislikes = dislikeInput.trim()
      ? addUniqueTag(dislikes, dislikeInput)
      : dislikes;
    if (dislikeInput.trim()) {
      setDislikes(finalDislikes);
      setDislikeInput('');
    }

    const nextEntry: CheckInEntry = {
      slot: activeSlot,
      moods,
      cues,
      partnerResponses,
      note: note.trim(),
      likes: finalLikes,
      dislikes: finalDislikes,
      updatedAt: new Date().toISOString(),
    };
    const nextCheckIns: Partial<Record<CheckInSlot, CheckInEntry>> = {
      ...dayCheckIns,
      [activeSlot]: nextEntry,
    };

    onSaveLog(
      buildAggregatedDayLog({
        date: selectedDate,
        periodStatus: lifeStage === 'postmenopause' ? 'no' : periodStatus,
        manualCycleDay: lifeStage === 'standard' ? validManualDay : undefined,
        checkIns: nextCheckIns,
      }),
      finalLikes,
      finalDislikes,
      finalLikeCats
    );
    setSavedNotice(`${activeSlotLabel} check-in saved privately`);
  };

  const handleDeleteActiveSlot = () => {
    const remaining: Partial<Record<CheckInSlot, CheckInEntry>> = {
      ...dayCheckIns,
    };
    delete remaining[activeSlot];
    const remainingKeys = Object.keys(remaining);

    if (remainingKeys.length === 0) {
      onDeleteLog(selectedDate);
    } else {
      onSaveLog(
        buildAggregatedDayLog({
          date: selectedDate,
          periodStatus: lifeStage === 'postmenopause' ? 'no' : periodStatus,
          manualCycleDay: lifeStage === 'standard' ? getValidManualDay() : undefined,
          checkIns: remaining,
        })
      );
    }
    setConfirmDelete(false);
    setSavedNotice(null);
  };

  const phaseVisual = getPhaseVisuals(vibe, summary.currentEstimate.phase);
  const activePlaybook =
    lifeStage === 'perimenopause'
      ? PERIMENOPAUSE_PLAYBOOK
      : lifeStage === 'postmenopause'
        ? POSTMENOPAUSE_PLAYBOOK
        : PHASE_PLAYBOOKS[summary.currentEstimate.phase];
  const stylePlays = useMemo(
    () => getConnectionStylePlays(lifeStage, summary.currentEstimate.phase),
    [lifeStage, summary.currentEstimate.phase]
  );

  const energyMode = useMemo(() => {
    if (moods.length > 0 || cues.length > 0) {
      return evaluateCueEnergyMode(moods, cues);
    }
    const { latest } = getLatestCheckInForDay(existingLog);
    if (latest) {
      return evaluateCueEnergyMode(latest.moods, latest.cues);
    }
    return 'balanced';
  }, [moods, cues, existingLog]);

  const isEnergizedMode = energyMode === 'energized';
  const isSensitiveMode = energyMode === 'sensitive';

  const primaryStyleOpt = getConnectionStyleOption(connectionStyles.primary);
  const secondaryStyleOpt = connectionStyles.secondary
    ? getConnectionStyleOption(connectionStyles.secondary)
    : null;
  const activeStylePlays = isEnergizedMode
    ? POSITIVE_CONNECTION_STYLE_PLAYS
    : isSensitiveMode
      ? SENSITIVE_CONNECTION_STYLE_PLAYS
      : stylePlays;
  const primaryPlay = activeStylePlays[connectionStyles.primary];
  const secondaryPlay = connectionStyles.secondary
    ? activeStylePlays[connectionStyles.secondary]
    : null;
  const groupedMoods = useMemo(() => getGroupedMoodOptions(), []);
  const groupedCues = useMemo(
    () => getGroupedCueOptionsForStage(lifeStage),
    [lifeStage]
  );
  const groupedResponses = useMemo(
    () => getGroupedPartnerResponseOptions(),
    []
  );

  const recentThermalSleepDays = useMemo(() => {
    const cutoff = addDays(todayStr, -13);
    return logs.filter(
      (l) =>
        l.date >= cutoff &&
        l.date <= todayStr &&
        (l.cues.includes('Night sweats / Hot flashes') ||
          l.cues.includes('Restless sleep') ||
          l.cues.includes('Poor sleep') ||
          l.cues.includes('Temperature sensitivity'))
    ).length;
  }, [logs, todayStr]);

  const loggedTodaySlotsCount = CHECK_IN_SLOTS.filter((s) =>
    Boolean(dayCheckIns[s.slot])
  ).length;

  // Combine currently selected slot cues + earlier slots from the same day for real-time context
  const liveSuggestions = useMemo(() => {
    const seen = new Set<string>();
    const matches: Array<{ triggerLabel: string; suggestion: string; fromEarlier?: string }> = [];

    for (const m of moods) {
      const hit = MOOD_CUE_GUIDANCE[m];
      if (hit && !seen.has(hit.triggerLabel)) {
        seen.add(hit.triggerLabel);
        matches.push(hit);
      }
    }
    for (const c of cues) {
      const hit = MOOD_CUE_GUIDANCE[c];
      if (hit && !seen.has(hit.triggerLabel)) {
        seen.add(hit.triggerLabel);
        matches.push(hit);
      }
    }

    // Also pull from earlier slots today if current slot is empty or brief
    const slotOrder: CheckInSlot[] = ['morning', 'afternoon', 'evening'];
    for (const s of slotOrder) {
      if (s === activeSlot) continue;
      const entry = dayCheckIns[s];
      if (!entry) continue;
      const slotName = s === 'morning' ? 'Morning' : s === 'afternoon' ? 'Afternoon' : 'Evening';
      for (const m of entry.moods) {
        const hit = MOOD_CUE_GUIDANCE[m];
        if (hit && !seen.has(hit.triggerLabel)) {
          seen.add(hit.triggerLabel);
          matches.push({ ...hit, fromEarlier: slotName });
        }
      }
      for (const c of entry.cues) {
        const hit = MOOD_CUE_GUIDANCE[c];
        if (hit && !seen.has(hit.triggerLabel)) {
          seen.add(hit.triggerLabel);
          matches.push({ ...hit, fromEarlier: slotName });
        }
      }
    }

    return matches.slice(0, 3);
  }, [moods, cues, activeSlot, dayCheckIns]);

  const touchSensitivityActive = useMemo(() => {
    if (
      connectionStyles.primary !== 'touch' &&
      connectionStyles.secondary !== 'touch'
    ) {
      return false;
    }
    const allMoods = [
      ...moods,
      ...Object.values(dayCheckIns).flatMap((entry) => entry?.moods ?? []),
    ];
    const allCues = [
      ...cues,
      ...Object.values(dayCheckIns).flatMap((entry) => entry?.cues ?? []),
    ];
    return hasTouchSensitivityCues(allMoods, allCues);
  }, [connectionStyles, moods, cues, dayCheckIns]);

  const contextualPrefs = useMemo(() => {
    const todayLikes = [
      ...likes,
      ...Object.values(dayCheckIns).flatMap((entry) => entry?.likes ?? []),
    ];
    const todayDislikes = [
      ...dislikes,
      ...Object.values(dayCheckIns).flatMap((entry) => entry?.dislikes ?? []),
    ];
    return pickContextualPreferences(preferencesProfile, {
      phase: summary.currentEstimate.phase,
      lifeStage,
      connectionStyles,
      todayLikes,
      todayDislikes,
      preferredCategories: ['drinks', 'foods', 'activities', 'treats'],
      maxLikes: 2,
      maxDislikes: 2,
    });
  }, [
    preferencesProfile,
    summary.currentEstimate.phase,
    lifeStage,
    connectionStyles,
    likes,
    dislikes,
    dayCheckIns,
  ]);

  const dailyFavoritesByCat = useMemo(
    () =>
      pickByCategories(
        preferencesProfile,
        ['drinks', 'foods', 'activities', 'treats'],
        1
      ),
    [preferencesProfile]
  );

  const personalizedTrySaying = useMemo(
    () =>
      buildPersonalizedScript({
        baseScript: primaryPlay.trySaying,
        styleId: connectionStyles.primary,
        matchedLikes: contextualPrefs.matchedLikes,
        matchedDislikes: contextualPrefs.matchedDislikes,
        tone: isEnergizedMode ? 'energized' : 'supportive',
      }),
    [
      primaryPlay.trySaying,
      connectionStyles.primary,
      contextualPrefs.matchedLikes,
      contextualPrefs.matchedDislikes,
      isEnergizedMode,
    ]
  );

  const repairPlan = useMemo(() => {
    const activeOffTrack = partnerResponses.filter((r) => isOffTrackResponse(r));
    let targetResponses: PartnerResponseTag[] = activeOffTrack;

    if (targetResponses.length === 0) {
      const slotOrder: CheckInSlot[] = ['morning', 'afternoon', 'evening'];
      const currentIdx = slotOrder.indexOf(activeSlot);
      const earlierOffTrack: PartnerResponseTag[] = [];
      let repairedLater = false;
      for (let i = 0; i < currentIdx; i++) {
        const entry = dayCheckIns[slotOrder[i]];
        if (!entry) continue;
        const slotOff = entry.partnerResponses.filter((r) =>
          isOffTrackResponse(r)
        );
        const slotGrounded = entry.partnerResponses.filter(
          (r) => !isOffTrackResponse(r)
        );
        if (slotOff.length > 0) {
          earlierOffTrack.push(...slotOff);
          repairedLater = false;
        }
        if (slotGrounded.length > 0 && earlierOffTrack.length > 0) {
          repairedLater = true;
        }
      }
      if (!repairedLater && earlierOffTrack.length > 0) {
        targetResponses = earlierOffTrack;
      }
    }

    if (targetResponses.length === 0) return null;
    return buildRepairGuidance({
      partnerResponses: targetResponses,
      connectionStyles,
      lifeStage,
      phase: summary.currentEstimate.phase,
      matchedLikes: contextualPrefs.matchedLikes,
      matchedDislikes: contextualPrefs.matchedDislikes,
      touchSensitive: touchSensitivityActive,
    });
  }, [
    partnerResponses,
    activeSlot,
    dayCheckIns,
    connectionStyles,
    lifeStage,
    summary.currentEstimate.phase,
    contextualPrefs.matchedLikes,
    contextualPrefs.matchedDislikes,
    touchSensitivityActive,
  ]);

  const calibrationPct = Math.min(
    100,
    Math.round((summary.confidence.cyclesLogged / 3) * 100)
  );

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      <form onSubmit={handleSave} className="lg:col-span-8 space-y-6">
        <div className={`rounded-xl border p-5 sm:p-7 ${theme.cardClass}`}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className={`text-sm font-medium ${theme.mutedText}`}>
                {theme.copy.logKicker}
                {isDemoActive ? ' · Sample mode active' : ''}
              </p>
              <h1 className={`mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl text-balance ${theme.headingText}`}>
                {selectedDate === todayStr
                  ? theme.copy.logTitleToday
                  : formatReadableDate(selectedDate)}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous day"
                onClick={() => onSelectDate(addDays(selectedDate, -1))}
                className={`flex h-11 w-11 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 ${theme.secondaryBtn}`}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <label className={`relative flex h-11 items-center gap-2 rounded-lg border px-3.5 text-sm ${theme.inputClass}`}>
                <Calendar className={`h-4 w-4 shrink-0 ${theme.mutedText}`} aria-hidden="true" />
                <input
                  type="date"
                  value={selectedDate}
                  max={addDays(todayStr, 30)}
                  onChange={(e) => {
                    if (e.target.value) onSelectDate(e.target.value);
                  }}
                  aria-label="Select date"
                  className="bg-transparent font-mono text-sm font-medium focus:outline-none tabular-nums"
                />
              </label>

              <button
                type="button"
                aria-label="Next day"
                onClick={() => onSelectDate(addDays(selectedDate, 1))}
                className={`flex h-11 w-11 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 ${theme.secondaryBtn}`}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-1.5">
            {recentDates.map((d) => {
              const dt = new Date(`${d}T12:00:00`);
              const weekday = dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
              const dayNum = dt.getDate();
              const isSelected = d === selectedDate;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => onSelectDate(d)}
                  className={`flex min-h-[52px] flex-col items-center justify-center rounded-lg border text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                    isSelected
                      ? `${theme.activeChoice} font-bold`
                      : theme.inactiveChoice
                  }`}
                >
                  <span className="text-xs font-medium">{weekday}</span>
                  <span className="font-mono text-sm font-semibold tabular-nums">{dayNum}</span>
                </button>
              );
            })}
          </div>

          {/* 3-Slot Check-In Segmented Selector */}
          <div className={`mt-5 border-t pt-5 ${theme.dividerClass}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className={`text-sm font-bold ${theme.headingText}`}>
                Time-of-Day Check-In Slot
              </p>
              <span className={`text-xs ${theme.mutedText}`}>
                Up to 3 quick check-ins · Log 1 slot to keep your streak
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Check-in time of day"
              className={`mt-2.5 grid grid-cols-3 gap-1.5 rounded-xl border p-1 ${theme.subCardClass}`}
            >
              {CHECK_IN_SLOTS.map(({ slot, label }) => {
                const isSelected = activeSlot === slot;
                const isLogged = Boolean(dayCheckIns[slot]);
                const Icon =
                  slot === 'morning' ? Sunrise : slot === 'afternoon' ? Sun : Moon;

                return (
                  <button
                    key={slot}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSelectSlot(slot)}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
                      isSelected
                        ? theme.activeChoice
                        : `border-transparent bg-transparent ${theme.bodyText} hover:opacity-90`
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isSelected ? theme.accentText : theme.mutedText
                      }`}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                    {isLogged && (
                      <span
                        aria-label={`${label} logged`}
                        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                          vibe === 'tactical'
                            ? 'bg-cyan-400/20 text-cyan-300'
                            : vibe === 'quest'
                              ? 'bg-emerald-700/15 text-emerald-800'
                              : 'bg-teal-700/15 text-teal-800'
                        }`}
                      >
                        <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Today's Pulse timeline bar */}
          <TodaysPulseBar
            isToday={selectedDate === todayStr}
            activeSlot={activeSlot}
            checkIns={dayCheckIns}
            onSelectSlot={handleSelectSlot}
            theme={theme}
          />

          {/* Day-level Period & Cycle Settings (hidden in Post-Menopause, optional in Perimenopause) */}
          {lifeStage !== 'postmenopause' && (
            <div className={`mt-6 border-t pt-6 ${theme.dividerClass}`}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className={`text-base font-bold ${theme.headingText}`}>
                    {lifeStage === 'perimenopause'
                      ? 'Any irregular bleeding or spotting today? '
                      : 'Is she on her period today? '}
                    <span className={`text-sm font-normal ${theme.mutedText}`}>
                      {lifeStage === 'perimenopause'
                        ? '(optional · applies to whole day)'
                        : '(applies to whole day)'}
                    </span>
                  </h2>
                  <p className={`mt-0.5 text-sm ${theme.mutedText}`}>
                    {lifeStage === 'perimenopause'
                      ? 'Cycles often skip or vary in perimenopause—symptom and sleep patterns matter more than calendar counts.'
                      : 'Set once per day—shared automatically across Morning, Afternoon, and Evening check-ins.'}
                  </p>
                </div>
                {lifeStage === 'standard' && (
                  <button
                    type="button"
                    onClick={() => setShowCycleAdjust((v) => !v)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 self-start text-sm font-semibold transition-colors whitespace-nowrap ${theme.accentText}`}
                  >
                    <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                    <span>{showCycleAdjust ? 'Hide cycle settings' : 'Cycle day & length'}</span>
                  </button>
                )}
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2.5">
                {(
                  [
                    {
                      value: 'yes',
                      label:
                        lifeStage === 'perimenopause'
                          ? 'Yes — Bleeding'
                          : 'Yes — Period',
                    },
                    { value: 'no', label: 'No' },
                    { value: 'unsure', label: 'Unsure' },
                  ] as const
                ).map((opt) => {
                  const active = periodStatus === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handlePeriodStatusChange(opt.value)}
                      className={`min-h-[46px] rounded-lg border px-3 py-2 text-[15px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
                        active
                          ? opt.value === 'yes'
                            ? theme.activePeriodYes
                            : theme.activeChoice
                          : theme.inactiveChoice
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {lifeStage === 'standard' && showCycleAdjust && (
                <div className={`mt-4 grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-2 ${theme.dividerClass}`}>
                  <div>
                    <label
                      htmlFor="manual-cycle-day"
                      className={`block text-sm font-medium ${theme.bodyText}`}
                    >
                      Optional cycle day for this date
                    </label>
                    <div className="mt-1.5 flex items-center gap-2">
                      <input
                        id="manual-cycle-day"
                        type="number"
                        min={1}
                        max={60}
                        placeholder={
                          summary.currentEstimate.cycleDay
                            ? `Auto: Day ${summary.currentEstimate.cycleDay}`
                            : 'e.g. 14'
                        }
                        value={manualCycleDayInput}
                        onChange={(e) => {
                          setSavedNotice(null);
                          setManualCycleDayInput(e.target.value);
                        }}
                        className={`h-11 w-full rounded-lg border px-3.5 font-mono text-sm focus:outline-none tabular-nums ${theme.inputClass}`}
                      />
                      {manualCycleDayInput && (
                        <button
                          type="button"
                          onClick={() => setManualCycleDayInput('')}
                          aria-label="Clear manual cycle day"
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border ${theme.secondaryBtn}`}
                        >
                          <RotateCcw className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="avg-cycle-length"
                      className={`block text-sm font-medium ${theme.bodyText}`}
                    >
                      Baseline cycle length (days)
                    </label>
                    <div className="mt-1.5 flex items-center gap-3">
                      <input
                        id="avg-cycle-length"
                        type="range"
                        min={21}
                        max={40}
                        value={settings.averageCycleLength}
                        onChange={(e) =>
                          onUpdateSettings({
                            ...settings,
                            averageCycleLength: Number(e.target.value),
                          })
                        }
                        className="h-2 w-full accent-teal-600"
                      />
                      <span className={`w-12 text-right font-mono text-sm font-semibold tabular-nums ${theme.headingText}`}>
                        {settings.averageCycleLength}d
                      </span>
                    </div>
                  </div>
                  <p className={`sm:col-span-2 text-sm leading-relaxed ${theme.mutedText}`}>
                    Cycle length naturally varies from month to month. All cycle days and phase windows shown in Rithm are working estimates, not medical tracking.
                  </p>
                </div>
              )}
            </div>
          )}

          <div className={`mt-6 border-t pt-6 ${theme.dividerClass}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className={`text-base font-bold ${theme.headingText}`}>
                {activeSlotLabel} Mood &amp; emotional tone
              </h2>
              <span className={`text-xs font-medium ${theme.mutedText}`}>
                {activeSlotEntry ? `${activeSlotLabel} slot logged` : `Logging ${activeSlotLabel.toLowerCase()} slot`}
              </span>
            </div>
            <p className={`mt-0.5 text-sm ${theme.mutedText}`}>
              Tap all that fit what you noticed this {activeSlotLabel.toLowerCase()}.
            </p>
            <div className="mt-3.5 space-y-4">
              <div>
                <p
                  className={`text-xs font-bold ${
                    theme.isDark ? 'text-emerald-300' : 'text-emerald-800'
                  }`}
                >
                  Uplifting &amp; Warm
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {groupedMoods.uplifting.map((opt) => {
                    const active = moods.includes(opt.value);
                    const activeClass = theme.isDark
                      ? 'border-emerald-400 bg-emerald-950/60 text-emerald-50'
                      : 'border-emerald-600 bg-emerald-50 text-emerald-950';
                    const inactiveClass = theme.isDark
                      ? 'border-slate-700 bg-slate-900/70 text-slate-100 hover:border-emerald-500/60 hover:bg-emerald-950/30'
                      : 'border-slate-300 bg-white text-slate-900 hover:border-emerald-500/60 hover:bg-emerald-50/40';
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggleMood(opt.value)}
                        title={opt.shortHint}
                        aria-pressed={active}
                        className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
                          active ? activeClass : inactiveClass
                        }`}
                      >
                        {active && (
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{opt.displayLabel ?? opt.value}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p
                  className={`text-xs font-bold ${
                    theme.isDark ? 'text-amber-300' : 'text-rose-900'
                  }`}
                >
                  Sensitive &amp; Heavy
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {groupedMoods.sensitive.map((opt) => {
                    const active = moods.includes(opt.value);
                    const activeClass = theme.isDark
                      ? 'border-amber-400 bg-rose-950/55 text-amber-50'
                      : 'border-rose-400 bg-amber-50/95 text-rose-950';
                    const inactiveClass = theme.isDark
                      ? 'border-slate-700 bg-slate-900/70 text-slate-100 hover:border-amber-500/60 hover:bg-rose-950/30'
                      : 'border-slate-300 bg-white text-slate-900 hover:border-rose-400/70 hover:bg-amber-50/50';
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggleMood(opt.value)}
                        title={opt.shortHint}
                        aria-pressed={active}
                        className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
                          active ? activeClass : inactiveClass
                        }`}
                      >
                        {active && (
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{opt.displayLabel ?? opt.value}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className={`mt-6 border-t pt-6 ${theme.dividerClass}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className={`text-base font-bold ${theme.headingText}`}>
                {activeSlotLabel} Physical &amp; behavioral cues
              </h2>
              <span className={`text-xs ${theme.mutedText}`}>
                Quick tap · Positive or low-energy signals
              </span>
            </div>

            <div className="mt-3.5 space-y-4">
              <div>
                <p
                  className={`text-xs font-bold ${
                    theme.isDark ? 'text-emerald-300' : 'text-emerald-800'
                  }`}
                >
                  Positive &amp; Energized
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {groupedCues.positive.map((opt) => {
                    const active = cues.includes(opt.value);
                    const activeClass = theme.isDark
                      ? 'border-emerald-400 bg-emerald-950/60 text-emerald-50'
                      : 'border-emerald-600 bg-emerald-50 text-emerald-950';
                    const inactiveClass = theme.isDark
                      ? 'border-slate-700 bg-slate-900/70 text-slate-100 hover:border-emerald-500/60 hover:bg-emerald-950/30'
                      : 'border-slate-300 bg-white text-slate-900 hover:border-emerald-500/60 hover:bg-emerald-50/40';
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggleCue(opt.value)}
                        title={opt.shortHint}
                        aria-pressed={active}
                        className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
                          active ? activeClass : inactiveClass
                        }`}
                      >
                        {active && (
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{opt.value}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p
                  className={`text-xs font-bold ${
                    theme.isDark ? 'text-amber-300' : 'text-amber-900'
                  }`}
                >
                  Low Energy &amp; Sensitive
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {groupedCues.sensitive.map((opt) => {
                    const active = cues.includes(opt.value);
                    const activeClass = theme.isDark
                      ? 'border-amber-400 bg-amber-950/50 text-amber-50'
                      : 'border-amber-600 bg-amber-50/95 text-amber-950';
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggleCue(opt.value)}
                        title={opt.shortHint}
                        aria-pressed={active}
                        className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
                          active ? activeClass : theme.inactiveChoice
                        }`}
                      >
                        {active && (
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{opt.value}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className={`mt-6 border-t pt-6 ${theme.dividerClass}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className={`text-base font-bold ${theme.headingText}`}>
                {theme.copy.showedUpTitle}{' '}
                <span className={`font-normal ${theme.mutedText}`}>(optional)</span>
              </h2>
              <span className={`text-xs ${theme.mutedText}`}>
                Honest reflection · Repair tips appear if off-track
              </span>
            </div>
            <p className={`mt-0.5 text-sm ${theme.mutedText}`}>
              {theme.copy.showedUpHint}
            </p>
            <div className="mt-3.5 space-y-4">
              <div>
                <p
                  className={`text-xs font-bold ${
                    theme.isDark ? 'text-emerald-300' : 'text-emerald-800'
                  }`}
                >
                  Grounded &amp; Supportive
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {groupedResponses.grounded.map((opt) => {
                    const active = partnerResponses.includes(opt.value);
                    const activeClass = theme.isDark
                      ? 'border-emerald-400 bg-emerald-950/60 text-emerald-50'
                      : 'border-emerald-600 bg-emerald-50 text-emerald-950';
                    const inactiveClass = theme.isDark
                      ? 'border-slate-700 bg-slate-900/70 text-slate-100 hover:border-emerald-500/60 hover:bg-emerald-950/30'
                      : 'border-slate-300 bg-white text-slate-900 hover:border-emerald-500/60 hover:bg-emerald-50/40';
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggleResponse(opt.value)}
                        title={opt.shortHint}
                        aria-pressed={active}
                        className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
                          active ? activeClass : inactiveClass
                        }`}
                      >
                        {active && (
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{opt.displayLabel ?? opt.value}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p
                  className={`text-xs font-bold ${
                    theme.isDark ? 'text-amber-300' : 'text-rose-900'
                  }`}
                >
                  Off-Track / Needs Repair
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {groupedResponses.offTrack.map((opt) => {
                    const active = partnerResponses.includes(opt.value);
                    const activeClass = theme.isDark
                      ? 'border-amber-400 bg-rose-950/55 text-amber-50'
                      : 'border-rose-400 bg-amber-50/95 text-rose-950';
                    const inactiveClass = theme.isDark
                      ? 'border-slate-700 bg-slate-900/70 text-slate-100 hover:border-amber-500/60 hover:bg-rose-950/30'
                      : 'border-slate-300 bg-white text-slate-900 hover:border-rose-400/70 hover:bg-amber-50/50';
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggleResponse(opt.value)}
                        title={opt.shortHint}
                        aria-pressed={active}
                        className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
                          active ? activeClass : inactiveClass
                        }`}
                      >
                        {active && (
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{opt.displayLabel ?? opt.value}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className={`mt-6 border-t pt-6 space-y-4 ${theme.dividerClass}`}>
            <div>
              <label
                htmlFor="private-note"
                className={`block text-base font-bold ${theme.headingText}`}
              >
                {activeSlotLabel} context note{' '}
                <span className={`font-normal ${theme.mutedText}`}>(optional)</span>
              </label>
              <textarea
                id="private-note"
                rows={2}
                maxLength={320}
                value={note}
                onChange={(e) => {
                  setSavedNotice(null);
                  setNote(e.target.value);
                }}
                placeholder={`e.g., ${
                  activeSlot === 'morning'
                    ? 'Slept well, rushed out for an early meeting...'
                    : activeSlot === 'afternoon'
                      ? 'Busy afternoon at work, skipped lunch...'
                      : 'Tired after commute, appreciated a quiet dinner...'
                }`}
                className={`mt-2 w-full rounded-lg border px-4 py-3 text-base focus:outline-none ${theme.inputClass}`}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className={`rounded-lg border p-3.5 space-y-2.5 ${theme.subCardClass}`}>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="entry-like-input"
                    className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                      theme.isDark ? 'text-emerald-300' : 'text-emerald-800'
                    }`}
                  >
                    <Heart className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Liked / Helped</span>
                  </label>
                  <button
                    type="button"
                    onClick={onOpenFavoritesCheatsheet}
                    className={`text-xs font-semibold underline underline-offset-2 ${theme.accentText}`}
                  >
                    Her Favorites
                  </button>
                </div>

                {likes.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {likes.map((tag) => {
                      const resolvedCat =
                        likeCategoriesMap[tag.toLowerCase()] ??
                        inferFavoriteCategory(tag);
                      const catMeta = getFavoriteCategoryMeta(resolvedCat);
                      return (
                        <span
                          key={tag}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                            theme.isDark
                              ? 'border-emerald-700/80 bg-emerald-950/60 text-emerald-100'
                              : 'border-emerald-300 bg-emerald-50 text-emerald-950'
                          }`}
                        >
                          <span>{tag}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const idx = FAVORITE_CATEGORIES.findIndex(
                                (c) => c.id === resolvedCat
                              );
                              const nextCat =
                                FAVORITE_CATEGORIES[
                                  (idx + 1) % FAVORITE_CATEGORIES.length
                                ].id;
                              handleAssignTagCategory(tag, nextCat);
                            }}
                            title="Tap to change Favorites category"
                            className="text-[11px] opacity-80 underline decoration-dotted underline-offset-2 hover:opacity-100"
                          >
                            · {catMeta.shortLabel}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveLikeTag(tag)}
                            aria-label={`Remove liked tag ${tag}`}
                            className="inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-black/10"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    id="entry-like-input"
                    type="text"
                    value={likeInput}
                    maxLength={50}
                    onChange={(e) => setLikeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddLikeTag();
                      }
                    }}
                    placeholder="e.g., iced matcha, foot rub, early bedtime"
                    className={`h-10 min-w-0 flex-1 rounded-lg border px-3 text-sm focus:outline-none ${theme.inputClass}`}
                  />
                  <button
                    type="button"
                    onClick={handleAddLikeTag}
                    className={`inline-flex h-10 shrink-0 items-center gap-1 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${theme.secondaryBtn}`}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <span className={`text-[11px] mr-1 ${theme.mutedText}`}>
                    File to:
                  </span>
                  <button
                    type="button"
                    onClick={() => setLikeCategoryChoice('auto')}
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                      likeCategoryChoice === 'auto'
                        ? theme.activeChoice
                        : theme.inactiveChoice
                    }`}
                  >
                    Auto
                  </button>
                  {FAVORITE_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setLikeCategoryChoice(cat.id)}
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                        likeCategoryChoice === cat.id
                          ? theme.activeChoice
                          : theme.inactiveChoice
                      }`}
                    >
                      {cat.shortLabel}
                    </button>
                  ))}
                </div>
              </div>

              <div className={`rounded-lg border p-3.5 space-y-2.5 ${theme.subCardClass}`}>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="entry-dislike-input"
                    className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                      theme.isDark ? 'text-amber-300' : 'text-rose-800'
                    }`}
                  >
                    <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Disliked / Avoid</span>
                  </label>
                  <span className={`text-xs ${theme.mutedText}`}>Avoided in tips</span>
                </div>

                {dislikes.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {dislikes.map((tag) => (
                      <span
                        key={tag}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                          theme.isDark
                            ? 'border-amber-700/70 bg-rose-950/50 text-amber-100'
                            : 'border-rose-300 bg-amber-50/90 text-rose-950'
                        }`}
                      >
                        <span>{tag}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveDislikeTag(tag)}
                          aria-label={`Remove disliked tag ${tag}`}
                          className="inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-black/10"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    id="entry-dislike-input"
                    type="text"
                    value={dislikeInput}
                    maxLength={50}
                    onChange={(e) => setDislikeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddDislikeTag();
                      }
                    }}
                    placeholder="e.g., loud restaurants, bright lights"
                    className={`h-10 min-w-0 flex-1 rounded-lg border px-3 text-sm focus:outline-none ${theme.inputClass}`}
                  />
                  <button
                    type="button"
                    onClick={handleAddDislikeTag}
                    className={`inline-flex h-10 shrink-0 items-center gap-1 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${theme.secondaryBtn}`}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className={`mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-5 ${theme.dividerClass}`}>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg px-6 py-2.5 text-base font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${theme.primaryBtn}`}
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>
                  {activeSlotEntry
                    ? `Update ${activeSlotLabel}`
                    : `Save ${activeSlotLabel}`}
                </span>
              </button>

              {savedNotice && (
                <span className={`text-sm font-semibold ${theme.accentText}`} role="status">
                  {savedNotice}
                </span>
              )}
            </div>

            {activeSlotEntry && (
              <div className="flex items-center gap-2">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${theme.secondaryBtn}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>Clear {activeSlotLabel}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDeleteActiveSlot}
                      className="min-h-[44px] rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 whitespace-nowrap"
                    >
                      Confirm clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className={`min-h-[44px] rounded-lg border px-3.5 py-2 text-sm font-medium ${theme.secondaryBtn}`}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </form>

      <aside className="lg:col-span-4 space-y-6">
        <LoveNoteCard
          todayStr={todayStr}
          logs={logs}
          lifeStage={lifeStage}
          phase={summary.currentEstimate.phase}
          connectionStyles={connectionStyles}
          preferencesProfile={preferencesProfile}
          todayLikes={[
            ...likes,
            ...Object.values(dayCheckIns).flatMap((entry) => entry?.likes ?? []),
          ]}
          todayDislikes={[
            ...dislikes,
            ...Object.values(dayCheckIns).flatMap((entry) => entry?.dislikes ?? []),
          ]}
          loveNoteState={loveNoteState}
          onMarkNoteGiven={onMarkNoteGiven}
          vibe={vibe}
          theme={theme}
        />

        <section className={`rounded-xl border p-5 sm:p-6 ${theme.cardClass}`}>
          {lifeStage === 'standard' ? (
            <>
              <p className={`text-sm font-medium ${theme.mutedText}`}>
                {theme.copy.contextCardTitle} · {activeSlotLabel}
              </p>
              <div className="mt-1.5 flex items-baseline justify-between gap-3">
                <h2 className={`font-display text-2xl font-bold ${phaseVisual.textClass}`}>
                  {summary.currentEstimate.phase === 'Uncertain'
                    ? 'Building Baseline'
                    : `${summary.currentEstimate.phase} Window`}
                </h2>
                {summary.currentEstimate.cycleDay !== null && (
                  <span className={`font-mono text-sm font-semibold tabular-nums ${theme.headingText}`}>
                    Est. Day {summary.currentEstimate.cycleDay}
                  </span>
                )}
              </div>

              {vibe === 'tactical' ? (
                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className={theme.mutedText}>Calibration Progress</span>
                    <span className={`font-mono font-semibold tabular-nums ${theme.accentText}`}>
                      {summary.confidence.cyclesLogged}/3 cycles
                    </span>
                  </div>
                  <div className={`h-2 w-full overflow-hidden rounded-full ${theme.progressTrack}`}>
                    <div
                      className={`h-full rounded-full ${theme.progressFill}`}
                      style={{ width: `${Math.max(8, calibrationPct)}%` }}
                    />
                  </div>
                </div>
              ) : (
                <p className={`mt-2 text-sm leading-relaxed ${theme.mutedText}`}>
                  Confidence:{' '}
                  <span className={`font-semibold ${theme.headingText}`}>
                    {summary.confidence.level}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">{summary.confidence.cyclesLogged}</span> full cycles logged
                </p>
              )}
            </>
          ) : lifeStage === 'perimenopause' ? (
            <>
              <p className={`text-sm font-medium ${theme.mutedText}`}>
                Symptom &amp; Sleep Radar · {activeSlotLabel}
              </p>
              <div className="mt-1.5 flex items-baseline justify-between gap-3">
                <h2 className={`font-display text-2xl font-bold ${theme.accentText}`}>
                  Perimenopause Mode
                </h2>
                <span className={`font-mono text-sm font-semibold tabular-nums ${theme.headingText}`}>
                  {recentThermalSleepDays}d sleep/temp (14d)
                </span>
              </div>
              <p className={`mt-2 text-sm leading-relaxed ${theme.mutedText}`}>
                {summary.symptomClusters[0]
                  ? `Top pattern: ${summary.symptomClusters[0].title}`
                  : `${summary.confidence.daysLogged} days logged · Prioritizing symptom clusters over day counts`}
              </p>
            </>
          ) : (
            <>
              <p className={`text-sm font-medium ${theme.mutedText}`}>
                Daily Wellness Context · {activeSlotLabel}
              </p>
              <div className="mt-1.5 flex items-baseline justify-between gap-3">
                <h2 className={`font-display text-2xl font-bold ${theme.accentText}`}>
                  Wellness &amp; Milestones
                </h2>
                <span className={`font-mono text-sm font-semibold tabular-nums ${theme.headingText}`}>
                  {loggedTodaySlotsCount}/3 today
                </span>
              </div>
              <p className={`mt-2 text-sm leading-relaxed ${theme.mutedText}`}>
                {summary.confidence.daysLogged} days logged · Focus on energy, sleep quality, and thoughtful support
              </p>
            </>
          )}

          <p className={`mt-3 text-[15px] leading-relaxed ${theme.bodyText}`}>
            {activePlaybook.overview}
          </p>

          <div className={`mt-5 border-t pt-4 space-y-3 ${theme.dividerClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p
                  className={`text-sm font-bold ${
                    repairPlan
                      ? theme.isDark
                        ? 'text-amber-300'
                        : 'text-rose-800'
                      : theme.accentText
                  }`}
                >
                  {repairPlan
                    ? 'What you can do or say · Needs Repair'
                    : isEnergizedMode
                      ? 'What you can do or say · Uplifting'
                      : isSensitiveMode
                        ? 'What you can do or say · Gentle Support'
                        : 'What you can do or say'}
                </p>
                <p className={`mt-0.5 text-xs ${theme.mutedText}`}>
                  Tailored to {primaryStyleOpt.label}
                  {secondaryStyleOpt ? ` + ${secondaryStyleOpt.label}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {repairPlan ? (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${
                      theme.isDark
                        ? 'border-amber-700/80 bg-rose-950/60 text-amber-200'
                        : 'border-rose-300 bg-amber-50 text-rose-900'
                    }`}
                  >
                    <span>Repair &amp; reset</span>
                  </span>
                ) : (
                  <>
                    {isEnergizedMode && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${
                          theme.isDark
                            ? 'border-emerald-700/80 bg-emerald-950/60 text-emerald-200'
                            : 'border-emerald-300 bg-emerald-50 text-emerald-900'
                        }`}
                      >
                        <span>Positive momentum</span>
                      </span>
                    )}
                    {isSensitiveMode && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${
                          theme.isDark
                            ? 'border-amber-700/80 bg-rose-950/60 text-amber-200'
                            : 'border-rose-300 bg-amber-50 text-rose-900'
                        }`}
                      >
                        <span>Low-pressure care</span>
                      </span>
                    )}
                  </>
                )}
                {(contextualPrefs.matchedLikes.length > 0 ||
                  contextualPrefs.matchedDislikes.length > 0) && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${theme.accentText}`}
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Tailored to her likes</span>
                  </span>
                )}
              </div>
            </div>

            {repairPlan ? (
              <>
                <ul className={`space-y-2.5 text-sm leading-relaxed ${theme.bodyText}`}>
                  <li>
                    <span className={`font-semibold ${theme.headingText}`}>
                      {repairPlan.headline}:
                    </span>{' '}
                    <span>{repairPlan.primaryStep}</span>
                  </li>
                  {repairPlan.secondaryFollowThrough && (
                    <li>
                      <span className={`font-semibold ${theme.headingText}`}>
                        Follow-through:
                      </span>{' '}
                      <span>{repairPlan.secondaryFollowThrough}</span>
                    </li>
                  )}
                  <li>
                    <span
                      className={`font-semibold ${
                        theme.isDark ? 'text-amber-300' : 'text-rose-800'
                      }`}
                    >
                      Avoid during repair:
                    </span>{' '}
                    <span>{repairPlan.avoidReminder}</span>
                  </li>
                </ul>
                <p className={`text-sm italic leading-relaxed ${theme.bodyText}`}>
                  Try saying: {repairPlan.trySaying}
                </p>
              </>
            ) : (
              <>
                <ul className={`space-y-2.5 text-sm leading-relaxed ${theme.bodyText}`}>
                  <li>
                    <span className={`font-semibold ${theme.headingText}`}>
                      {primaryPlay.actionTitle} ({primaryStyleOpt.shortLabel}):
                    </span>{' '}
                    <span>{primaryPlay.actionDetail}</span>
                    {(() => {
                      const quickFavs = [
                        dailyFavoritesByCat.drinks[0],
                        dailyFavoritesByCat.foods[0],
                        dailyFavoritesByCat.activities[0],
                        ...contextualPrefs.matchedLikes.map((item) => item.text),
                      ].filter(
                        (val, idx, arr): val is string =>
                          Boolean(val) &&
                          arr.findIndex(
                            (v) => v?.toLowerCase() === val?.toLowerCase()
                          ) === idx
                      );
                      if (quickFavs.length === 0) return null;
                      return (
                        <span className={`block mt-1 font-medium ${theme.accentText}`}>
                          {isEnergizedMode
                            ? 'Celebrate with Her Favorites: '
                            : 'Lean into Her Favorites: '}
                          {formatListNaturally(quickFavs.slice(0, 3))}.
                        </span>
                      );
                    })()}
                  </li>
                  {secondaryPlay && secondaryStyleOpt ? (
                    <li>
                      <span className={`font-semibold ${theme.headingText}`}>
                        {secondaryPlay.actionTitle} ({secondaryStyleOpt.shortLabel}):
                      </span>{' '}
                      <span>{secondaryPlay.actionDetail}</span>
                    </li>
                  ) : (
                    activePlaybook.thoughtfulGestures.slice(0, 1).map((gesture) => (
                      <li key={gesture.title}>
                        <span className={`font-semibold ${theme.headingText}`}>{gesture.title}:</span>{' '}
                        <span>{gesture.detail}</span>
                      </li>
                    ))
                  )}
                  {!isEnergizedMode && contextualPrefs.matchedDislikes.length > 0 && (
                    <li>
                      <span
                        className={`font-semibold ${
                          theme.isDark ? 'text-amber-300' : 'text-rose-800'
                        }`}
                      >
                        Avoid based on past notes:
                      </span>{' '}
                      <span>
                        Skip{' '}
                        {formatListNaturally(
                          contextualPrefs.matchedDislikes.map((item) => item.text)
                        )}
                        .
                      </span>
                    </li>
                  )}
                </ul>
                {!isEnergizedMode &&
                  (touchSensitivityActive ||
                    ((connectionStyles.primary === 'touch' ||
                      connectionStyles.secondary === 'touch') &&
                      stylePlays.touch.sensitivityNote)) && (
                    <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
                      Touch sensitivity cue:{' '}
                      {touchSensitivityActive
                        ? 'Low-energy, warm, or overstimulated cues logged today—ask softly first and keep closeness unhurried and zero-pressure.'
                        : stylePlays.touch.sensitivityNote}
                    </p>
                  )}
                <p className={`text-sm italic leading-relaxed ${theme.bodyText}`}>
                  Try saying: {personalizedTrySaying}
                </p>
              </>
            )}
          </div>

          {liveSuggestions.length > 0 && (
            <div className={`mt-5 border-t pt-4 space-y-3 ${theme.dividerClass}`}>
              <p className={`text-sm font-bold ${theme.accentText}`}>
                Tailored to today&apos;s pulse
              </p>
              {liveSuggestions.map((item) => (
                <div key={item.triggerLabel} className="space-y-1">
                  <p className={`text-sm font-semibold ${theme.headingText}`}>
                    {item.triggerLabel}
                    {item.fromEarlier ? (
                      <span className={`font-normal ${theme.mutedText}`}>
                        {' '}· from {item.fromEarlier}
                      </span>
                    ) : null}
                  </p>
                  <p className={`text-sm leading-relaxed ${theme.bodyText}`}>
                    {item.suggestion}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className={`mt-5 border-t pt-4 flex flex-col gap-2.5 ${theme.dividerClass}`}>
            <button
              type="button"
              onClick={onGoToGuide}
              className={`inline-flex min-h-[44px] items-center justify-between rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${theme.secondaryBtn}`}
            >
              <span>
                {vibe === 'tactical' ? 'Open Daily Support Plays' : 'Open Response Guide'}
              </span>
              <ArrowRight className={`h-4 w-4 ${theme.accentText}`} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onGoToPatterns}
              className={`inline-flex min-h-[44px] items-center justify-between rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${theme.secondaryBtn}`}
            >
              <span>
                {vibe === 'tactical'
                  ? lifeStage === 'standard'
                    ? 'Open Cycle Radar'
                    : lifeStage === 'perimenopause'
                      ? 'Open Symptom Radar'
                      : 'Open Pulse Telemetry'
                  : 'View Patterns & Calendar'}
              </span>
              <ArrowRight className={`h-4 w-4 ${theme.mutedText}`} aria-hidden="true" />
            </button>

            {totalLogsCount === 0 && !isDemoActive && (
              <div className={`border-t pt-3 space-y-2 ${theme.dividerClass}`}>
                <p className={`text-xs font-semibold ${theme.mutedText}`}>
                  Preview Sample Data by Stage
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {LIFE_STAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onLoadDemoStage(opt.id)}
                      className={`min-h-[38px] rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        opt.id === lifeStage ? theme.activeChoice : theme.inactiveChoice
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onLoadDemoStage(lifeStage)}
                  className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${theme.activeChoice}`}
                >
                  <Database className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Load {LIFE_STAGE_OPTIONS.find((s) => s.id === lifeStage)?.shortLabel} Sample
                  </span>
                </button>
              </div>
            )}
          </div>
        </section>

        <LikesDislikesProfileCard
          preferencesProfile={preferencesProfile}
          currentPhase={summary.currentEstimate.phase}
          lifeStage={lifeStage}
          onAddPreference={onAddPreference}
          onRemovePreference={onRemovePreference}
          onOpenFavoritesCheatsheet={onOpenFavoritesCheatsheet}
          theme={theme}
          variant="sidebar"
        />

        <section className={`rounded-xl border p-5 space-y-4 ${theme.cardClass}`}>
          <div>
            <h3 className={`text-sm font-bold ${theme.headingText}`}>
              {lifeStage === 'postmenopause'
                ? 'Privacy & Local Storage'
                : 'Privacy & Estimate Reminder'}
            </h3>
            <p className={`mt-2 text-sm leading-relaxed ${theme.bodyText}`}>
              {lifeStage === 'postmenopause'
                ? 'Entries stay privately in your browser’s local storage unless you export them. Observations are for thoughtful everyday partnership, not medical diagnosis.'
                : 'Entries stay privately in your browser’s local storage unless you export them. Stress, illness, travel, sleep, and life stage transitions can shift timing or symptoms independently.'}
            </p>
          </div>

          <div className={`border-t pt-4 ${theme.dividerClass}`}>
            <button
              type="button"
              onClick={onOpenReminders}
              className={`inline-flex min-h-[44px] w-full items-center justify-between rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${theme.secondaryBtn}`}
            >
              <span className="inline-flex items-center gap-2">
                <Bell className={`h-4 w-4 ${theme.accentText}`} aria-hidden="true" />
                <span>Reminders &amp; Alerts</span>
              </span>
              <span className={`text-xs font-medium ${theme.mutedText}`}>
                {notificationsEnabled
                  ? discreetMode
                    ? 'Discreet ON'
                    : 'Alerts ON'
                  : 'Customize'}
              </span>
            </button>
          </div>
        </section>
      </aside>
    </div>
  );
}
