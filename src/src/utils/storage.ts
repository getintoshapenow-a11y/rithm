import type {
  AppVibe,
  CheckInEntry,
  CheckInSlot,
  ConnectionStyleId,
  ConnectionStylePreferences,
  CycleSettings,
  DailyLog,
  FavoriteCategory,
  LoveNoteState,
  MoodTone,
  PartnerLifeStage,
  PartnerPreferenceItem,
  PartnerPreferencesProfile,
  RelationshipMilestone,
  ReminderSettings,
} from '../types/cycle';
import { getDayCheckIns, getOrderedLoggedSlots, toLocalDateString } from './cycleEngine';
import {
  generateDemoLogs,
  generateDemoMilestones,
  getDemoConnectionStyles,
  getDemoLoveNoteState,
  getDemoPreferencesProfile,
} from '../data/demoData';
import {
  DEFAULT_CONNECTION_STYLES,
  normalizeMoodTone,
} from '../data/options';
import {
  createInitialLoveNoteState,
  normalizeLoveNoteState,
} from './loveNoteEngine';
import { EMPTY_PREFERENCES_PROFILE } from './preferencesMatcher';
import { DEFAULT_REMINDER_SETTINGS } from './reminderEngine';

const LOGS_KEY = 'cyclecue_logs_v1';
const MILESTONES_KEY = 'cyclecue_milestones_v1';
const SETTINGS_KEY = 'cyclecue_settings_v1';
const LIFE_STAGE_KEY = 'cyclecue_life_stage_v1';
const CONNECTION_STYLES_KEY = 'cyclecue_connection_styles_v1';
const PREFERENCES_PROFILE_KEY = 'cyclecue_preferences_profile_v1';
const LOVE_NOTE_STATE_KEY = 'cyclecue_love_note_state_v1';
const REMINDER_SETTINGS_KEY = 'cyclecue_reminder_settings_v1';
const NUDGE_SNOOZE_DATE_KEY = 'cyclecue_nudge_snooze_date_v1';
const NUDGE_SESSION_KEY = 'cyclecue_nudge_shown_session_v1';
const SENT_NOTIFS_KEY = 'cyclecue_sent_notifs_v1';
const DEMO_ACTIVE_KEY = 'cyclecue_demo_active_v1';
const BACKUP_USER_LOGS_KEY = 'cyclecue_user_logs_backup_v1';
const BACKUP_USER_MILESTONES_KEY = 'cyclecue_user_milestones_backup_v1';
const BACKUP_USER_LIFE_STAGE_KEY = 'cyclecue_user_life_stage_backup_v1';
const BACKUP_USER_CONNECTION_STYLES_KEY = 'cyclecue_user_connection_styles_backup_v1';
const BACKUP_USER_PREFERENCES_PROFILE_KEY = 'cyclecue_user_preferences_profile_backup_v1';
const BACKUP_USER_LOVE_NOTE_STATE_KEY = 'cyclecue_user_love_note_state_backup_v1';
const VIBE_KEY = 'cyclecue_vibe_v1';

export const DEFAULT_SETTINGS: CycleSettings = {
  averageCycleLength: 28,
  typicalPeriodLength: 5,
};

export function loadVibe(): AppVibe {
  try {
    const raw = localStorage.getItem(VIBE_KEY);
    if (raw === 'tactical' || raw === 'quest' || raw === 'minimalist') {
      return raw;
    }
    return 'minimalist';
  } catch {
    return 'minimalist';
  }
}

export function saveVibe(vibe: AppVibe): void {
  try {
    localStorage.setItem(VIBE_KEY, vibe);
  } catch {
    // Ignore storage errors
  }
}

export function loadLifeStage(): PartnerLifeStage {
  try {
    const raw = localStorage.getItem(LIFE_STAGE_KEY);
    if (
      raw === 'standard' ||
      raw === 'perimenopause' ||
      raw === 'postmenopause'
    ) {
      return raw;
    }
    return 'standard';
  } catch {
    return 'standard';
  }
}

export function saveLifeStage(stage: PartnerLifeStage): void {
  try {
    localStorage.setItem(LIFE_STAGE_KEY, stage);
  } catch {
    // Ignore storage errors
  }
}

function isValidConnectionStyleId(val: unknown): val is ConnectionStyleId {
  return (
    val === 'words' ||
    val === 'acts' ||
    val === 'time' ||
    val === 'touch' ||
    val === 'gifts'
  );
}

export function loadConnectionStyles(): ConnectionStylePreferences {
  try {
    const raw = localStorage.getItem(CONNECTION_STYLES_KEY);
    if (!raw) return DEFAULT_CONNECTION_STYLES;
    const parsed = JSON.parse(raw);
    const primary = isValidConnectionStyleId(parsed?.primary)
      ? parsed.primary
      : DEFAULT_CONNECTION_STYLES.primary;
    const secondary =
      isValidConnectionStyleId(parsed?.secondary) && parsed.secondary !== primary
        ? parsed.secondary
        : null;
    return { primary, secondary };
  } catch {
    return DEFAULT_CONNECTION_STYLES;
  }
}

export function saveConnectionStyles(prefs: ConnectionStylePreferences): void {
  try {
    localStorage.setItem(CONNECTION_STYLES_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

function isValidFavoriteCategory(val: unknown): val is FavoriteCategory {
  return (
    val === 'foods' ||
    val === 'drinks' ||
    val === 'restaurants' ||
    val === 'activities' ||
    val === 'treats'
  );
}

function normalizePreferenceItems(
  raw: unknown,
  polarity: 'like' | 'dislike'
): PartnerPreferenceItem[] {
  if (!Array.isArray(raw)) return [];
  const items: PartnerPreferenceItem[] = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === 'object' &&
      typeof (item as PartnerPreferenceItem).text === 'string' &&
      (item as PartnerPreferenceItem).text.trim().length > 0
    ) {
      const candidate = item as PartnerPreferenceItem;
      items.push({
        id:
          typeof candidate.id === 'string' && candidate.id
            ? candidate.id
            : `${polarity}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        text: candidate.text.trim(),
        polarity,
        category:
          polarity === 'like' && isValidFavoriteCategory(candidate.category)
            ? candidate.category
            : undefined,
        loggedPhase: candidate.loggedPhase ?? 'Uncertain',
        loggedDate: typeof candidate.loggedDate === 'string' ? candidate.loggedDate : '',
        createdAt:
          typeof candidate.createdAt === 'string'
            ? candidate.createdAt
            : new Date().toISOString(),
      });
    }
  }
  return items;
}

export function loadPreferencesProfile(): PartnerPreferencesProfile {
  try {
    const raw = localStorage.getItem(PREFERENCES_PROFILE_KEY);
    if (!raw) return EMPTY_PREFERENCES_PROFILE;
    const parsed = JSON.parse(raw);
    return {
      likes: normalizePreferenceItems(parsed?.likes, 'like'),
      dislikes: normalizePreferenceItems(parsed?.dislikes, 'dislike'),
    };
  } catch {
    return EMPTY_PREFERENCES_PROFILE;
  }
}

export function savePreferencesProfile(profile: PartnerPreferencesProfile): void {
  try {
    localStorage.setItem(PREFERENCES_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

export function loadLoveNoteState(
  todayStr = toLocalDateString(new Date())
): LoveNoteState {
  try {
    const raw = localStorage.getItem(LOVE_NOTE_STATE_KEY);
    if (!raw) {
      const initial = createInitialLoveNoteState(todayStr);
      saveLoveNoteState(initial);
      return initial;
    }
    return normalizeLoveNoteState(JSON.parse(raw), todayStr);
  } catch {
    return createInitialLoveNoteState(todayStr);
  }
}

export function saveLoveNoteState(state: LoveNoteState): void {
  try {
    localStorage.setItem(LOVE_NOTE_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

function normalizeMoodList(rawMoods: unknown): MoodTone[] {
  if (!Array.isArray(rawMoods)) return [];
  const seen = new Set<MoodTone>();
  for (const m of rawMoods) {
    const normalized = normalizeMoodTone(m);
    if (normalized) seen.add(normalized);
  }
  return Array.from(seen);
}

function normalizeDailyLog(raw: DailyLog): DailyLog {
  const rawCheckIns = getDayCheckIns(raw);
  const checkIns: Partial<Record<CheckInSlot, CheckInEntry>> = {};
  const slots: CheckInSlot[] = ['morning', 'afternoon', 'evening'];
  for (const s of slots) {
    const entry = rawCheckIns[s];
    if (!entry) continue;
    checkIns[s] = {
      ...entry,
      moods: normalizeMoodList(entry.moods),
    };
  }
  return {
    ...raw,
    moods: normalizeMoodList(raw.moods),
    cues: Array.isArray(raw.cues) ? raw.cues : [],
    partnerResponses: Array.isArray(raw.partnerResponses) ? raw.partnerResponses : [],
    note: typeof raw.note === 'string' ? raw.note : '',
    likes: Array.isArray(raw.likes)
      ? raw.likes.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : [],
    dislikes: Array.isArray(raw.dislikes)
      ? raw.dislikes.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : [],
    checkIns: Object.keys(checkIns).length > 0 ? checkIns : undefined,
  };
}

export function loadLogs(): DailyLog[] {
  try {
    const raw = localStorage.getItem(LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(normalizeDailyLog) : [];
  } catch {
    return [];
  }
}

export function saveLogs(logs: DailyLog[]): void {
  try {
    localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadMilestones(): RelationshipMilestone[] {
  try {
    const raw = localStorage.getItem(MILESTONES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMilestones(milestones: RelationshipMilestone[]): void {
  try {
    localStorage.setItem(MILESTONES_KEY, JSON.stringify(milestones));
  } catch {
    // Ignore storage errors
  }
}

export function loadSettings(): CycleSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      averageCycleLength:
        typeof parsed.averageCycleLength === 'number'
          ? Math.min(45, Math.max(18, parsed.averageCycleLength))
          : DEFAULT_SETTINGS.averageCycleLength,
      typicalPeriodLength:
        typeof parsed.typicalPeriodLength === 'number'
          ? Math.min(9, Math.max(2, parsed.typicalPeriodLength))
          : DEFAULT_SETTINGS.typicalPeriodLength,
      manualAnchorDate: parsed.manualAnchorDate,
      manualAnchorCycleDay: parsed.manualAnchorCycleDay,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: CycleSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function isDemoModeActive(): boolean {
  try {
    return localStorage.getItem(DEMO_ACTIVE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function enableDemoMode(
  currentLogs: DailyLog[],
  currentMilestones: RelationshipMilestone[],
  targetStage: PartnerLifeStage = 'standard',
  currentLifeStage: PartnerLifeStage = 'standard',
  currentConnectionStyles: ConnectionStylePreferences = DEFAULT_CONNECTION_STYLES,
  currentPreferencesProfile: PartnerPreferencesProfile = EMPTY_PREFERENCES_PROFILE,
  currentLoveNoteState?: LoveNoteState
): {
  logs: DailyLog[];
  milestones: RelationshipMilestone[];
  lifeStage: PartnerLifeStage;
  connectionStyles: ConnectionStylePreferences;
  preferencesProfile: PartnerPreferencesProfile;
  loveNoteState: LoveNoteState;
} {
  const todayStr = toLocalDateString(new Date());
  const noteToBackup = currentLoveNoteState ?? loadLoveNoteState(todayStr);
  try {
    if (!isDemoModeActive()) {
      localStorage.setItem(BACKUP_USER_LOGS_KEY, JSON.stringify(currentLogs));
      localStorage.setItem(
        BACKUP_USER_MILESTONES_KEY,
        JSON.stringify(currentMilestones)
      );
      localStorage.setItem(BACKUP_USER_LIFE_STAGE_KEY, currentLifeStage);
      localStorage.setItem(
        BACKUP_USER_CONNECTION_STYLES_KEY,
        JSON.stringify(currentConnectionStyles)
      );
      localStorage.setItem(
        BACKUP_USER_PREFERENCES_PROFILE_KEY,
        JSON.stringify(currentPreferencesProfile)
      );
      localStorage.setItem(
        BACKUP_USER_LOVE_NOTE_STATE_KEY,
        JSON.stringify(noteToBackup)
      );
    }
    localStorage.setItem(DEMO_ACTIVE_KEY, 'true');
  } catch {
    // Ignore
  }
  const demoLogs = generateDemoLogs(todayStr, targetStage);
  const demoMilestones = generateDemoMilestones(todayStr, targetStage);
  const demoStyles = getDemoConnectionStyles(targetStage);
  const demoPrefs = getDemoPreferencesProfile(targetStage, todayStr);
  const demoLoveNoteState = getDemoLoveNoteState(todayStr, targetStage);
  saveLogs(demoLogs);
  saveMilestones(demoMilestones);
  saveLifeStage(targetStage);
  saveConnectionStyles(demoStyles);
  savePreferencesProfile(demoPrefs);
  saveLoveNoteState(demoLoveNoteState);
  return {
    logs: demoLogs,
    milestones: demoMilestones,
    lifeStage: targetStage,
    connectionStyles: demoStyles,
    preferencesProfile: demoPrefs,
    loveNoteState: demoLoveNoteState,
  };
}

export function disableDemoMode(): {
  logs: DailyLog[];
  milestones: RelationshipMilestone[];
  lifeStage: PartnerLifeStage;
  connectionStyles: ConnectionStylePreferences;
  preferencesProfile: PartnerPreferencesProfile;
  loveNoteState: LoveNoteState;
} {
  const todayStr = toLocalDateString(new Date());
  let restoredLogs: DailyLog[] = [];
  let restoredMilestones: RelationshipMilestone[] = [];
  let restoredStage: PartnerLifeStage = 'standard';
  let restoredStyles: ConnectionStylePreferences = DEFAULT_CONNECTION_STYLES;
  let restoredPrefs: PartnerPreferencesProfile = EMPTY_PREFERENCES_PROFILE;
  let restoredLoveNoteState: LoveNoteState = createInitialLoveNoteState(todayStr);
  try {
    const backupLogs = localStorage.getItem(BACKUP_USER_LOGS_KEY);
    if (backupLogs) {
      const parsed = JSON.parse(backupLogs);
      if (Array.isArray(parsed)) restoredLogs = parsed.map(normalizeDailyLog);
    }
    const backupMilestones = localStorage.getItem(BACKUP_USER_MILESTONES_KEY);
    if (backupMilestones) {
      const parsedM = JSON.parse(backupMilestones);
      if (Array.isArray(parsedM)) restoredMilestones = parsedM;
    }
    const backupStage = localStorage.getItem(BACKUP_USER_LIFE_STAGE_KEY);
    if (
      backupStage === 'standard' ||
      backupStage === 'perimenopause' ||
      backupStage === 'postmenopause'
    ) {
      restoredStage = backupStage;
    }
    const backupStyles = localStorage.getItem(BACKUP_USER_CONNECTION_STYLES_KEY);
    if (backupStyles) {
      const parsedS = JSON.parse(backupStyles);
      if (isValidConnectionStyleId(parsedS?.primary)) {
        restoredStyles = {
          primary: parsedS.primary,
          secondary:
            isValidConnectionStyleId(parsedS?.secondary) &&
            parsedS.secondary !== parsedS.primary
              ? parsedS.secondary
              : null,
        };
      }
    }
    const backupPrefs = localStorage.getItem(BACKUP_USER_PREFERENCES_PROFILE_KEY);
    if (backupPrefs) {
      const parsedP = JSON.parse(backupPrefs);
      restoredPrefs = {
        likes: normalizePreferenceItems(parsedP?.likes, 'like'),
        dislikes: normalizePreferenceItems(parsedP?.dislikes, 'dislike'),
      };
    }
    const backupLoveNote = localStorage.getItem(BACKUP_USER_LOVE_NOTE_STATE_KEY);
    if (backupLoveNote) {
      restoredLoveNoteState = normalizeLoveNoteState(
        JSON.parse(backupLoveNote),
        todayStr
      );
    }
    localStorage.removeItem(BACKUP_USER_LOGS_KEY);
    localStorage.removeItem(BACKUP_USER_MILESTONES_KEY);
    localStorage.removeItem(BACKUP_USER_LIFE_STAGE_KEY);
    localStorage.removeItem(BACKUP_USER_CONNECTION_STYLES_KEY);
    localStorage.removeItem(BACKUP_USER_PREFERENCES_PROFILE_KEY);
    localStorage.removeItem(BACKUP_USER_LOVE_NOTE_STATE_KEY);
    localStorage.setItem(DEMO_ACTIVE_KEY, 'false');
  } catch {
    restoredLogs = [];
    restoredMilestones = [];
    restoredStage = 'standard';
    restoredStyles = DEFAULT_CONNECTION_STYLES;
    restoredPrefs = EMPTY_PREFERENCES_PROFILE;
    restoredLoveNoteState = createInitialLoveNoteState(todayStr);
  }
  saveLogs(restoredLogs);
  saveMilestones(restoredMilestones);
  saveLifeStage(restoredStage);
  saveConnectionStyles(restoredStyles);
  savePreferencesProfile(restoredPrefs);
  saveLoveNoteState(restoredLoveNoteState);
  return {
    logs: restoredLogs,
    milestones: restoredMilestones,
    lifeStage: restoredStage,
    connectionStyles: restoredStyles,
    preferencesProfile: restoredPrefs,
    loveNoteState: restoredLoveNoteState,
  };
}

export function loadReminderSettings(): ReminderSettings {
  try {
    const raw = localStorage.getItem(REMINDER_SETTINGS_KEY);
    if (!raw) return DEFAULT_REMINDER_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      notificationsEnabled: Boolean(parsed.notificationsEnabled),
      discreetMode:
        typeof parsed.discreetMode === 'boolean'
          ? parsed.discreetMode
          : DEFAULT_REMINDER_SETTINGS.discreetMode,
      morningTime:
        typeof parsed.morningTime === 'string' && /^\d{2}:\d{2}$/.test(parsed.morningTime)
          ? parsed.morningTime
          : DEFAULT_REMINDER_SETTINGS.morningTime,
      afternoonTime:
        typeof parsed.afternoonTime === 'string' && /^\d{2}:\d{2}$/.test(parsed.afternoonTime)
          ? parsed.afternoonTime
          : DEFAULT_REMINDER_SETTINGS.afternoonTime,
      eveningTime:
        typeof parsed.eveningTime === 'string' && /^\d{2}:\d{2}$/.test(parsed.eveningTime)
          ? parsed.eveningTime
          : DEFAULT_REMINDER_SETTINGS.eveningTime,
      milestoneShiftTime:
        typeof parsed.milestoneShiftTime === 'string' &&
        /^\d{2}:\d{2}$/.test(parsed.milestoneShiftTime)
          ? parsed.milestoneShiftTime
          : DEFAULT_REMINDER_SETTINGS.milestoneShiftTime,
    };
  } catch {
    return DEFAULT_REMINDER_SETTINGS;
  }
}

export function saveReminderSettings(settings: ReminderSettings): void {
  try {
    localStorage.setItem(REMINDER_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function loadSnoozedDate(): string | null {
  try {
    return localStorage.getItem(NUDGE_SNOOZE_DATE_KEY);
  } catch {
    return null;
  }
}

export function saveSnoozedDate(dateStr: string): void {
  try {
    localStorage.setItem(NUDGE_SNOOZE_DATE_KEY, dateStr);
  } catch {
    // Ignore
  }
}

export function hasShownSessionNudge(): boolean {
  try {
    return sessionStorage.getItem(NUDGE_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export function markSessionNudgeShown(): void {
  try {
    sessionStorage.setItem(NUDGE_SESSION_KEY, 'true');
  } catch {
    // Ignore
  }
}

export function hasSentNotifKey(key: string): boolean {
  try {
    const raw = localStorage.getItem(SENT_NOTIFS_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw);
    return Array.isArray(list) && list.includes(key);
  } catch {
    return false;
  }
}

export function markSentNotifKey(key: string, todayPrefix: string): void {
  try {
    const raw = localStorage.getItem(SENT_NOTIFS_KEY);
    const prev = raw ? JSON.parse(raw) : [];
    const filtered = Array.isArray(prev)
      ? prev.filter((item) => typeof item === 'string' && item.startsWith(todayPrefix))
      : [];
    if (!filtered.includes(key)) {
      filtered.push(key);
    }
    localStorage.setItem(SENT_NOTIFS_KEY, JSON.stringify(filtered));
  } catch {
    // Ignore
  }
}

export function clearAllData(): void {
  try {
    localStorage.removeItem(LOGS_KEY);
    localStorage.removeItem(MILESTONES_KEY);
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(LIFE_STAGE_KEY);
    localStorage.removeItem(CONNECTION_STYLES_KEY);
    localStorage.removeItem(PREFERENCES_PROFILE_KEY);
    localStorage.removeItem(LOVE_NOTE_STATE_KEY);
    localStorage.removeItem(REMINDER_SETTINGS_KEY);
    localStorage.removeItem(NUDGE_SNOOZE_DATE_KEY);
    localStorage.removeItem(SENT_NOTIFS_KEY);
    localStorage.removeItem(DEMO_ACTIVE_KEY);
    localStorage.removeItem(BACKUP_USER_LOGS_KEY);
    localStorage.removeItem(BACKUP_USER_MILESTONES_KEY);
    localStorage.removeItem(BACKUP_USER_LIFE_STAGE_KEY);
    localStorage.removeItem(BACKUP_USER_CONNECTION_STYLES_KEY);
    localStorage.removeItem(BACKUP_USER_PREFERENCES_PROFILE_KEY);
    localStorage.removeItem(BACKUP_USER_LOVE_NOTE_STATE_KEY);
    sessionStorage.removeItem(NUDGE_SESSION_KEY);
  } catch {
    // Ignore
  }
}

export function exportAsJSON(
  logs: DailyLog[],
  settings: CycleSettings,
  milestones: RelationshipMilestone[] = [],
  lifeStage: PartnerLifeStage = 'standard',
  connectionStyles: ConnectionStylePreferences = DEFAULT_CONNECTION_STYLES,
  preferencesProfile: PartnerPreferencesProfile = EMPTY_PREFERENCES_PROFILE,
  loveNoteState?: LoveNoteState
): void {
  const payload = {
    app: 'Rithm',
    exportedAt: new Date().toISOString(),
    lifeStage,
    connectionStyles,
    preferencesProfile,
    loveNoteState: loveNoteState ?? loadLoveNoteState(),
    settings,
    milestones,
    logs: [...logs].sort((a, b) => a.date.localeCompare(b.date)),
  };
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `rithm-export-${new Date().toISOString().slice(0, 10)}.json`,
    'application/json'
  );
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportAsCSV(logs: DailyLog[]): void {
  const headers = [
    'Date',
    'Period Today',
    'Manual Cycle Day',
    'Slots Logged',
    'Time-of-Day Breakdown',
    'Mood & Emotional Tone',
    'Physical & Behavioral Cues',
    'How I Responded',
    'Liked / Helped',
    'Disliked / Avoid',
    'Private Note',
    'Updated At',
  ];
  const slotTitle: Record<CheckInSlot, string> = {
    morning: 'Morning',
    afternoon: 'Afternoon',
    evening: 'Evening',
  };
  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const rows = sorted.map((log) => {
    const daySlots = getDayCheckIns(log);
    const orderedSlots = getOrderedLoggedSlots(log);
    const breakdown = orderedSlots
      .map((s) => {
        const entry = daySlots[s];
        if (!entry) return '';
        const parts = [...entry.moods, ...entry.cues].join(', ');
        return `${slotTitle[s]}: ${parts || 'Checked in'}`;
      })
      .filter(Boolean)
      .join(' | ');

    return [
      log.date,
      log.periodStatus,
      log.manualCycleDay ? String(log.manualCycleDay) : '',
      orderedSlots.map((s) => slotTitle[s]).join(', '),
      breakdown,
      log.moods.join('; '),
      log.cues.join('; '),
      log.partnerResponses.join('; '),
      (log.likes ?? []).join('; '),
      (log.dislikes ?? []).join('; '),
      log.note,
      log.updatedAt,
    ];
  });

  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
    .join('\r\n');

  triggerDownload(
    csv,
    `rithm-observations-${new Date().toISOString().slice(0, 10)}.csv`,
    'text/csv;charset=utf-8;'
  );
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
