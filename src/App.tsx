import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, X } from 'lucide-react';
import {
  ConnectionStyleSelector,
} from './components/ConnectionStyleSelector';
import {
  DataPrivacyModal,
  type SettingsModalTab,
} from './components/DataPrivacyModal';
import { HeaderNav } from './components/HeaderNav';
import { MilestonesView } from './components/MilestonesView';
import { PatternsView } from './components/PatternsView';
import { QuestProgressStrip } from './components/QuestProgressStrip';
import { QuickLogView } from './components/QuickLogView';
import { ResponseGuideView } from './components/ResponseGuideView';
import { SmartNudgeModal } from './components/SmartNudgeModal';
import { UpcomingMilestonesBanner } from './components/UpcomingMilestonesBanner';
import { VibeSwitcher } from './components/VibeSwitcher';
import { DEFAULT_CONNECTION_STYLES } from './data/options';
import type {
  AppVibe,
  AppView,
  ConnectionStylePreferences,
  CycleSettings,
  DailyLog,
  FavoriteCategory,
  InAppNudge,
  LoveNoteState,
  PartnerLifeStage,
  PartnerPreferencesProfile,
  PreferencePolarity,
  RelationshipMilestone,
  ReminderSettings,
} from './types/cycle';
import {
  analyzeCycleSummary,
  computeHabitStats,
  getDayCheckIns,
  getDefaultCheckInSlot,
  toLocalDateString,
} from './utils/cycleEngine';
import {
  createInitialLoveNoteState,
  markLoveNoteGiven,
} from './utils/loveNoteEngine';
import { enrichMilestones } from './utils/milestonePlanner';
import {
  addSinglePreferenceItem,
  EMPTY_PREFERENCES_PROFILE,
  removePreferenceItem,
  upsertPreferencesFromEntry,
} from './utils/preferencesMatcher';
import {
  detectUpcomingPhaseShift,
  evaluateInAppNudge,
  formatExternalNotificationCopy,
} from './utils/reminderEngine';
import {
  clearAllData,
  DEFAULT_SETTINGS,
  disableDemoMode,
  enableDemoMode,
  hasSentNotifKey,
  hasShownSessionNudge,
  isDemoModeActive,
  loadConnectionStyles,
  loadLifeStage,
  loadLogs,
  loadLoveNoteState,
  loadMilestones,
  loadPreferencesProfile,
  loadReminderSettings,
  loadSettings,
  loadSnoozedDate,
  loadVibe,
  markSentNotifKey,
  markSessionNudgeShown,
  saveConnectionStyles,
  saveLifeStage,
  saveLogs,
  saveLoveNoteState,
  saveMilestones,
  savePreferencesProfile,
  saveReminderSettings,
  saveSettings,
  saveSnoozedDate,
  saveVibe,
} from './utils/storage';
import { DEFAULT_REMINDER_SETTINGS } from './utils/reminderEngine';
import { VIBE_THEMES } from './utils/vibeTheme';

export default function App() {
  const todayStr = toLocalDateString(new Date());

  const [activeView, setActiveView] = useState<AppView>('log');
  const [activeVibe, setActiveVibe] = useState<AppVibe>(() => loadVibe());
  const [lifeStage, setLifeStage] = useState<PartnerLifeStage>(() =>
    loadLifeStage()
  );
  const [connectionStyles, setConnectionStyles] =
    useState<ConnectionStylePreferences>(() => loadConnectionStyles());
  const [preferencesProfile, setPreferencesProfile] =
    useState<PartnerPreferencesProfile>(() => loadPreferencesProfile());
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [logs, setLogs] = useState<DailyLog[]>(() => loadLogs());
  const [milestones, setMilestones] = useState<RelationshipMilestone[]>(() =>
    loadMilestones()
  );
  const [settings, setSettings] = useState<CycleSettings>(() => loadSettings());
  const [loveNoteState, setLoveNoteState] = useState<LoveNoteState>(() =>
    loadLoveNoteState(todayStr)
  );
  const [reminderSettings, setReminderSettings] = useState<ReminderSettings>(() =>
    loadReminderSettings()
  );
  const [demoActive, setDemoActive] = useState<boolean>(() => isDemoModeActive());
  const [privacyOpen, setPrivacyOpen] = useState<boolean>(false);
  const [settingsTab, setSettingsTab] = useState<SettingsModalTab>('privacy');
  const [focusFavorites, setFocusFavorites] = useState<boolean>(false);
  const [activeNudge, setActiveNudge] = useState<InAppNudge | null>(null);
  const [scheduledBanner, setScheduledBanner] = useState<{
    id: string;
    title: string;
    body: string;
    targetView: AppView;
    actionLabel: string;
    discreetMode: boolean;
  } | null>(null);
  const checkedStartupNudgeRef = useRef(false);

  const theme = VIBE_THEMES[activeVibe];

  const logsByDate = useMemo(() => {
    const map = new Map<string, DailyLog>();
    for (const log of logs) {
      map.set(log.date, log);
    }
    return map;
  }, [logs]);

  const summary = useMemo(
    () => analyzeCycleSummary(logs, settings, selectedDate),
    [logs, settings, selectedDate]
  );

  const todaySummary = useMemo(
    () => analyzeCycleSummary(logs, settings, todayStr),
    [logs, settings, todayStr]
  );

  const enrichedMilestones = useMemo(
    () =>
      enrichMilestones(
        milestones,
        logs,
        todaySummary.cycleStarts,
        todaySummary.confidence.effectiveCycleLength,
        settings,
        todayStr,
        activeVibe,
        lifeStage,
        connectionStyles,
        preferencesProfile
      ),
    [
      milestones,
      logs,
      todaySummary.cycleStarts,
      todaySummary.confidence.effectiveCycleLength,
      settings,
      todayStr,
      activeVibe,
      lifeStage,
      connectionStyles,
      preferencesProfile,
    ]
  );

  const upcomingWithin30 = useMemo(
    () =>
      enrichedMilestones.filter(
        (m) => m.daysUntil >= 0 && m.daysUntil <= 30
      ),
    [enrichedMilestones]
  );

  const plannedMilestonesCount = useMemo(
    () => enrichedMilestones.filter((m) => m.isPlanned).length,
    [enrichedMilestones]
  );

  const habitStats = useMemo(
    () =>
      computeHabitStats(
        logs,
        todaySummary.cycleStarts,
        todayStr,
        plannedMilestonesCount,
        lifeStage
      ),
    [logs, todaySummary.cycleStarts, todayStr, plannedMilestonesCount, lifeStage]
  );

  const handleSelectVibe = (nextVibe: AppVibe) => {
    setActiveVibe(nextVibe);
    saveVibe(nextVibe);
  };

  const handleSelectLifeStage = (nextStage: PartnerLifeStage) => {
    setLifeStage(nextStage);
    saveLifeStage(nextStage);
  };

  const handleUpdateConnectionStyles = (next: ConnectionStylePreferences) => {
    setConnectionStyles(next);
    saveConnectionStyles(next);
  };

  const handleMarkLoveNoteGiven = () => {
    setLoveNoteState((prev) => {
      const next = markLoveNoteGiven(prev, todayStr);
      saveLoveNoteState(next);
      return next;
    });
  };

  const handleSaveLog = (
    entry: DailyLog,
    slotLikes?: string[],
    slotDislikes?: string[],
    likeCategories?: Record<string, FavoriteCategory>
  ) => {
    const nextLogs = logs.filter((item) => item.date !== entry.date);
    nextLogs.push(entry);
    nextLogs.sort((a, b) => a.date.localeCompare(b.date));
    saveLogs(nextLogs);
    setLogs(nextLogs);

    const likesToUpsert = slotLikes ?? [];
    const dislikesToUpsert = slotDislikes ?? [];
    if (likesToUpsert.length > 0 || dislikesToUpsert.length > 0) {
      const entryPhase = analyzeCycleSummary(nextLogs, settings, entry.date)
        .currentEstimate.phase;
      setPreferencesProfile((prev) => {
        const updated = upsertPreferencesFromEntry(prev, {
          likes: likesToUpsert,
          dislikes: dislikesToUpsert,
          likeCategories,
          phase: entryPhase,
          lifeStage,
          dateStr: entry.date,
        });
        savePreferencesProfile(updated);
        return updated;
      });
    }
  };

  const handleAddPreferenceItem = (
    polarity: PreferencePolarity,
    text: string,
    category?: FavoriteCategory
  ) => {
    const contextPhase =
      activeView === 'log'
        ? summary.currentEstimate.phase
        : todaySummary.currentEstimate.phase;
    const contextDate = activeView === 'log' ? selectedDate : todayStr;
    setPreferencesProfile((prev) => {
      const updated = addSinglePreferenceItem(prev, {
        text,
        polarity,
        category,
        phase: contextPhase,
        lifeStage,
        dateStr: contextDate,
      });
      savePreferencesProfile(updated);
      return updated;
    });
  };

  const handleRemovePreferenceItem = (id: string) => {
    setPreferencesProfile((prev) => {
      const updated = removePreferenceItem(prev, id);
      savePreferencesProfile(updated);
      return updated;
    });
  };

  const handleDeleteLog = (date: string) => {
    setLogs((prev) => {
      const next = prev.filter((item) => item.date !== date);
      saveLogs(next);
      return next;
    });
  };

  const handleSaveMilestone = (milestone: RelationshipMilestone) => {
    setMilestones((prev) => {
      const idx = prev.findIndex((m) => m.id === milestone.id);
      const next =
        idx >= 0
          ? prev.map((m) => (m.id === milestone.id ? milestone : m))
          : [...prev, milestone];
      saveMilestones(next);
      return next;
    });
  };

  const handleDeleteMilestone = (id: string) => {
    setMilestones((prev) => {
      const next = prev.filter((m) => m.id !== id);
      saveMilestones(next);
      return next;
    });
  };

  const handleToggleMilestonePlanned = (id: string, occurrenceYear: number) => {
    setMilestones((prev) => {
      const next = prev.map((m) => {
        if (m.id !== id) return m;
        const currentlyPlanned = m.plannedOccurrenceYear === occurrenceYear;
        return {
          ...m,
          plannedOccurrenceYear: currentlyPlanned ? null : occurrenceYear,
        };
      });
      saveMilestones(next);
      return next;
    });
  };

  const handleUpdateSettings = (next: CycleSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleUpdateReminderSettings = (next: ReminderSettings) => {
    setReminderSettings(next);
    saveReminderSettings(next);
  };

  const openSettingsModal = (tab: SettingsModalTab) => {
    setFocusFavorites(false);
    setSettingsTab(tab);
    setPrivacyOpen(true);
  };

  const openFavoritesCheatsheet = () => {
    setSettingsTab('privacy');
    setFocusFavorites(true);
    setPrivacyOpen(true);
  };

  // Show at most 1 smart in-app nudge per browser session on app load (unless snoozed for today)
  useEffect(() => {
    if (checkedStartupNudgeRef.current) return;
    checkedStartupNudgeRef.current = true;

    if (hasShownSessionNudge()) return;
    if (loadSnoozedDate() === todayStr) return;

    const nudge = evaluateInAppNudge({
      todayStr,
      logs,
      todaySummary,
      settings,
      enrichedMilestones,
      vibe: activeVibe,
      lifeStage,
      allowFallbackPreview: false,
    });

    if (nudge) {
      markSessionNudgeShown();
      setActiveNudge(nudge);
    }
  }, [todayStr, logs, todaySummary, settings, enrichedMilestones, activeVibe, lifeStage]);

  // Scheduled in-app check-in banners (always active) + optional Web Notifications when allowed
  useEffect(() => {
    const canSendOsPush =
      reminderSettings.notificationsEnabled &&
      typeof window !== 'undefined' &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted';

    const checkSchedule = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      const currentToday = toLocalDateString(now);
      const isSnoozedToday = loadSnoozedDate() === currentToday;

      const todayLog = logsByDate.get(currentToday);
      const todaySlots = getDayCheckIns(todayLog);

      const slotChecks: Array<{
        slot: 'morning' | 'afternoon' | 'evening';
        time: string;
      }> = [
        { slot: 'morning', time: reminderSettings.morningTime },
        { slot: 'afternoon', time: reminderSettings.afternoonTime },
        { slot: 'evening', time: reminderSettings.eveningTime },
      ];

      for (const item of slotChecks) {
        if (currentHHMM === item.time && !todaySlots[item.slot]) {
          const copy = formatExternalNotificationCopy({
            kind: item.slot,
            discreetMode: reminderSettings.discreetMode,
          });

          if (!isSnoozedToday) {
            const inAppKey = `inapp-${currentToday}:${item.slot}`;
            if (!hasSentNotifKey(inAppKey)) {
              markSentNotifKey(inAppKey, currentToday);
              setScheduledBanner({
                id: inAppKey,
                title: copy.title,
                body: copy.body,
                targetView: 'log',
                actionLabel: 'Log Now',
                discreetMode: reminderSettings.discreetMode,
              });
            }
          }

          if (canSendOsPush) {
            const notifKey = `${currentToday}:${item.slot}`;
            if (!hasSentNotifKey(notifKey)) {
              markSentNotifKey(notifKey, currentToday);
              try {
                const n = new Notification(copy.title, {
                  body: copy.body,
                  tag: notifKey,
                });
                n.onclick = () => {
                  window.focus();
                  setSelectedDate(currentToday);
                  setActiveView('log');
                  n.close();
                };
              } catch {
                // Ignore browser restriction
              }
            }
          }
        }
      }

      if (currentHHMM === reminderSettings.milestoneShiftTime) {
        const urgentMilestone = enrichedMilestones.find(
          (m) => m.daysUntil === 14 || m.daysUntil === 3 || m.daysUntil === 0
        );
        const shift =
          lifeStage === 'standard'
            ? detectUpcomingPhaseShift(
                currentToday,
                logs,
                todaySummary,
                settings
              )
            : null;

        if (urgentMilestone) {
          const copy = formatExternalNotificationCopy({
            kind: 'milestone',
            discreetMode: reminderSettings.discreetMode,
            milestoneLabel: urgentMilestone.milestone.label,
            daysUntil: urgentMilestone.daysUntil,
          });

          if (!isSnoozedToday) {
            const inAppKey = `inapp-${currentToday}:milestone-${urgentMilestone.milestone.id}`;
            if (!hasSentNotifKey(inAppKey)) {
              markSentNotifKey(inAppKey, currentToday);
              setScheduledBanner({
                id: inAppKey,
                title: copy.title,
                body: copy.body,
                targetView: 'milestones',
                actionLabel: 'View Plan',
                discreetMode: reminderSettings.discreetMode,
              });
            }
          }

          if (canSendOsPush) {
            const notifKey = `${currentToday}:milestone-${urgentMilestone.milestone.id}`;
            if (!hasSentNotifKey(notifKey)) {
              markSentNotifKey(notifKey, currentToday);
              try {
                const n = new Notification(copy.title, {
                  body: copy.body,
                  tag: notifKey,
                });
                n.onclick = () => {
                  window.focus();
                  setActiveView('milestones');
                  n.close();
                };
              } catch {
                // Ignore
              }
            }
          }
        } else if (shift) {
          const copy = formatExternalNotificationCopy({
            kind: 'phase_shift',
            discreetMode: reminderSettings.discreetMode,
            phaseShiftTarget: shift.targetPhase,
          });

          if (!isSnoozedToday) {
            const inAppKey = `inapp-${currentToday}:shift-${shift.targetPhase}`;
            if (!hasSentNotifKey(inAppKey)) {
              markSentNotifKey(inAppKey, currentToday);
              setScheduledBanner({
                id: inAppKey,
                title: copy.title,
                body: copy.body,
                targetView: 'guide',
                actionLabel: 'View Guide',
                discreetMode: reminderSettings.discreetMode,
              });
            }
          }

          if (canSendOsPush) {
            const notifKey = `${currentToday}:shift-${shift.targetPhase}`;
            if (!hasSentNotifKey(notifKey)) {
              markSentNotifKey(notifKey, currentToday);
              try {
                const n = new Notification(copy.title, {
                  body: copy.body,
                  tag: notifKey,
                });
                n.onclick = () => {
                  window.focus();
                  setActiveView('guide');
                  n.close();
                };
              } catch {
                // Ignore
              }
            }
          }
        }
      }
    };

    checkSchedule();
    const timer = window.setInterval(checkSchedule, 20000);
    return () => window.clearInterval(timer);
  }, [
    reminderSettings,
    logs,
    logsByDate,
    enrichedMilestones,
    todaySummary,
    settings,
    lifeStage,
  ]);

  const handlePreviewInAppNudge = () => {
    const currentSlot = getDefaultCheckInSlot();
    const copy = formatExternalNotificationCopy({
      kind: currentSlot,
      discreetMode: reminderSettings.discreetMode,
    });
    setScheduledBanner({
      id: `preview-${currentSlot}-${Date.now()}`,
      title: copy.title,
      body: copy.body,
      targetView: 'log',
      actionLabel: 'Log Now',
      discreetMode: reminderSettings.discreetMode,
    });

    const nudge = evaluateInAppNudge({
      todayStr,
      logs,
      todaySummary,
      settings,
      enrichedMilestones,
      vibe: activeVibe,
      lifeStage,
      allowFallbackPreview: true,
    });
    if (nudge) {
      setActiveNudge(nudge);
    }
  };

  const handlePreviewDemoStage = (targetStage: PartnerLifeStage) => {
    const demo = enableDemoMode(
      logs,
      milestones,
      targetStage,
      lifeStage,
      connectionStyles,
      preferencesProfile,
      loveNoteState
    );
    setLogs(demo.logs);
    setMilestones(demo.milestones);
    setLifeStage(demo.lifeStage);
    setConnectionStyles(demo.connectionStyles);
    setPreferencesProfile(demo.preferencesProfile);
    setLoveNoteState(demo.loveNoteState);
    setDemoActive(true);
  };

  const handleToggleDemo = () => {
    if (demoActive) {
      const restored = disableDemoMode();
      setLogs(restored.logs);
      setMilestones(restored.milestones);
      setLifeStage(restored.lifeStage);
      setConnectionStyles(restored.connectionStyles);
      setPreferencesProfile(restored.preferencesProfile);
      setLoveNoteState(restored.loveNoteState);
      setDemoActive(false);
    } else {
      handlePreviewDemoStage(lifeStage);
    }
  };

  const handleResetAll = () => {
    clearAllData();
    setLogs([]);
    setMilestones([]);
    setSettings(DEFAULT_SETTINGS);
    setLifeStage('standard');
    setConnectionStyles(DEFAULT_CONNECTION_STYLES);
    setPreferencesProfile(EMPTY_PREFERENCES_PROFILE);
    setLoveNoteState(createInitialLoveNoteState(todayStr));
    setReminderSettings(DEFAULT_REMINDER_SETTINGS);
    setDemoActive(false);
    setSelectedDate(todayStr);
    setActiveNudge(null);
    setScheduledBanner(null);
  };

  const [plannerDate, setPlannerDate] = useState<string | null>(null);

  const handleEditDateFromPatterns = (date: string) => {
    setSelectedDate(date);
    setActiveView('log');
  };

  const handleCheckDateInPlanner = (date: string) => {
    setPlannerDate(date);
    setActiveView('milestones');
  };

  return (
    <div className={`min-h-screen flex flex-col transition-colors ${theme.pageBg}`}>
      <HeaderNav
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenPrivacy={() => openSettingsModal('privacy')}
        theme={theme}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-36 sm:px-6 sm:pt-7 md:pb-12 lg:px-8">
        <VibeSwitcher
          activeVibe={activeVibe}
          onSelectVibe={handleSelectVibe}
          lifeStage={lifeStage}
          onSelectLifeStage={handleSelectLifeStage}
          theme={theme}
        />

        {activeView === 'log' && (
          <ConnectionStyleSelector
            connectionStyles={connectionStyles}
            onUpdateConnectionStyles={handleUpdateConnectionStyles}
            theme={theme}
            variant="banner"
          />
        )}

        {activeVibe === 'quest' && (
          <QuestProgressStrip
            stats={habitStats}
            theme={theme}
            showMilestones={activeView === 'patterns' || activeView === 'milestones'}
          />
        )}

        {scheduledBanner && (
          <div
            role="status"
            className={`mb-5 flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${theme.accentBorderSoft} ${theme.accentBgSoft}`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${theme.cardClass}`}
              >
                <Bell className={`h-4 w-4 ${theme.accentText}`} aria-hidden="true" />
              </div>
              <div>
                <p className={`text-xs font-semibold ${theme.accentText}`}>
                  Scheduled Check-In Banner ·{' '}
                  {scheduledBanner.discreetMode ? 'Discreet Preview' : 'Full Details'}
                </p>
                <p className={`mt-0.5 text-sm font-semibold ${theme.headingText}`}>
                  {scheduledBanner.title}:{' '}
                  <span className={`font-normal ${theme.bodyText}`}>
                    {scheduledBanner.body}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (scheduledBanner.targetView === 'log') {
                    setSelectedDate(todayStr);
                  }
                  setActiveView(scheduledBanner.targetView);
                  setScheduledBanner(null);
                }}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${theme.primaryBtn}`}
              >
                {scheduledBanner.actionLabel}
              </button>
              <button
                type="button"
                onClick={() => setScheduledBanner(null)}
                aria-label="Dismiss scheduled reminder banner"
                className={`flex h-9 w-9 items-center justify-center rounded-lg border ${theme.secondaryBtn}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {activeView === 'log' && (
          <>
            <UpcomingMilestonesBanner
              upcomingWithin30={upcomingWithin30}
              lifeStage={lifeStage}
              onTogglePlanned={handleToggleMilestonePlanned}
              onOpenMilestones={() => setActiveView('milestones')}
              vibe={activeVibe}
              theme={theme}
            />

            <QuickLogView
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              existingLog={logsByDate.get(selectedDate)}
              logs={logs}
              summary={summary}
              settings={settings}
              lifeStage={lifeStage}
              connectionStyles={connectionStyles}
              preferencesProfile={preferencesProfile}
              onAddPreference={handleAddPreferenceItem}
              onRemovePreference={handleRemovePreferenceItem}
              onSaveLog={handleSaveLog}
              onDeleteLog={handleDeleteLog}
              onUpdateSettings={handleUpdateSettings}
              onGoToPatterns={() => setActiveView('patterns')}
              onGoToGuide={() => setActiveView('guide')}
              onOpenReminders={() => openSettingsModal('reminders')}
              onOpenFavoritesCheatsheet={openFavoritesCheatsheet}
              notificationsEnabled={reminderSettings.notificationsEnabled}
              discreetMode={reminderSettings.discreetMode}
              onLoadDemoStage={handlePreviewDemoStage}
              isDemoActive={demoActive}
              totalLogsCount={logs.length}
              loveNoteState={loveNoteState}
              onMarkNoteGiven={handleMarkLoveNoteGiven}
              vibe={activeVibe}
              theme={theme}
            />
          </>
        )}

        {activeView === 'patterns' && (
          <PatternsView
            logs={logs}
            settings={settings}
            summary={todaySummary}
            lifeStage={lifeStage}
            onEditDate={handleEditDateFromPatterns}
            onCheckDateInPlanner={handleCheckDateInPlanner}
            onEnableDemo={() => {
              if (!demoActive) handleToggleDemo();
            }}
            isDemoActive={demoActive}
            vibe={activeVibe}
            theme={theme}
          />
        )}

        {activeView === 'guide' && (
          <ResponseGuideView
            summary={todaySummary}
            todayLog={logsByDate.get(todayStr) ?? logsByDate.get(selectedDate)}
            lifeStage={lifeStage}
            connectionStyles={connectionStyles}
            preferencesProfile={preferencesProfile}
            vibe={activeVibe}
            theme={theme}
          />
        )}

        {activeView === 'milestones' && (
          <MilestonesView
            enrichedMilestones={enrichedMilestones}
            logs={logs}
            settings={settings}
            summary={todaySummary}
            lifeStage={lifeStage}
            connectionStyles={connectionStyles}
            preferencesProfile={preferencesProfile}
            initialPlannerDate={plannerDate}
            onConsumePlannerDate={() => setPlannerDate(null)}
            onSaveMilestone={handleSaveMilestone}
            onDeleteMilestone={handleDeleteMilestone}
            onTogglePlanned={handleToggleMilestonePlanned}
            onEnableDemo={() => {
              if (!demoActive) handleToggleDemo();
            }}
            onOpenFavoritesCheatsheet={openFavoritesCheatsheet}
            isDemoActive={demoActive}
            vibe={activeVibe}
            theme={theme}
          />
        )}
      </main>

      <footer className={`hidden md:block border-t py-5 ${theme.footerBg}`}>
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 text-sm sm:px-6 lg:px-8">
          <p>
            Rithm · Stored locally in your browser ·{' '}
            {lifeStage === 'postmenopause'
              ? 'Thoughtful partnership support, not medical advice'
              : 'Estimates only, not medical advice'}
          </p>
          <button
            type="button"
            onClick={() => openSettingsModal('privacy')}
            className={`font-semibold underline underline-offset-2 transition-colors ${theme.accentText}`}
          >
            Export or manage data
          </button>
        </div>
      </footer>

      <SmartNudgeModal
        nudge={activeNudge}
        onDismiss={() => setActiveNudge(null)}
        onSnoozeToday={() => {
          saveSnoozedDate(todayStr);
          setActiveNudge(null);
        }}
        onLogNow={() => {
          setActiveNudge(null);
          setSelectedDate(todayStr);
          setActiveView('log');
        }}
        onViewPlan={(nudge) => {
          setActiveNudge(null);
          setActiveView(nudge.type === 'milestone' ? 'milestones' : 'guide');
        }}
        onOpenReminderSettings={() => {
          setActiveNudge(null);
          openSettingsModal('reminders');
        }}
        vibe={activeVibe}
        theme={theme}
      />

      <DataPrivacyModal
        isOpen={privacyOpen}
        initialTab={settingsTab}
        focusFavorites={focusFavorites}
        onConsumeFocusFavorites={() => setFocusFavorites(false)}
        onClose={() => {
          setPrivacyOpen(false);
          setFocusFavorites(false);
        }}
        logs={logs}
        milestones={milestones}
        settings={settings}
        reminderSettings={reminderSettings}
        activeVibe={activeVibe}
        onSelectVibe={handleSelectVibe}
        lifeStage={lifeStage}
        onSelectLifeStage={handleSelectLifeStage}
        connectionStyles={connectionStyles}
        onUpdateConnectionStyles={handleUpdateConnectionStyles}
        preferencesProfile={preferencesProfile}
        currentPhase={
          activeView === 'log'
            ? summary.currentEstimate.phase
            : todaySummary.currentEstimate.phase
        }
        onAddPreference={handleAddPreferenceItem}
        onRemovePreference={handleRemovePreferenceItem}
        isDemoActive={demoActive}
        onUpdateSettings={handleUpdateSettings}
        onUpdateReminderSettings={handleUpdateReminderSettings}
        onPreviewInAppNudge={handlePreviewInAppNudge}
        onToggleDemo={handleToggleDemo}
        onPreviewDemoStage={handlePreviewDemoStage}
        onResetAll={handleResetAll}
        theme={theme}
      />
    </div>
  );
}
