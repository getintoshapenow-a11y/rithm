import type {
  AppVibe,
  CheckInSlot,
  CycleSettings,
  DailyLog,
  PartnerLifeStage,
  RelationshipMilestone,
  ReminderSettings,
} from '../types/cycle';
import { getDayCheckIns, getOrderedLoggedSlots, toLocalDateString } from './cycleEngine';
import { generateDemoLogs, generateDemoMilestones } from '../data/demoData';
import { DEFAULT_REMINDER_SETTINGS } from './reminderEngine';

const LOGS_KEY = 'cyclecue_logs_v1';
const MILESTONES_KEY = 'cyclecue_milestones_v1';
const SETTINGS_KEY = 'cyclecue_settings_v1';
const LIFE_STAGE_KEY = 'cyclecue_life_stage_v1';
const REMINDER_SETTINGS_KEY = 'cyclecue_reminder_settings_v1';
const NUDGE_SNOOZE_DATE_KEY = 'cyclecue_nudge_snooze_date_v1';
const NUDGE_SESSION_KEY = 'cyclecue_nudge_shown_session_v1';
const SENT_NOTIFS_KEY = 'cyclecue_sent_notifs_v1';
const DEMO_ACTIVE_KEY = 'cyclecue_demo_active_v1';
const BACKUP_USER_LOGS_KEY = 'cyclecue_user_logs_backup_v1';
const BACKUP_USER_MILESTONES_KEY = 'cyclecue_user_milestones_backup_v1';
const BACKUP_USER_LIFE_STAGE_KEY = 'cyclecue_user_life_stage_backup_v1';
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

function normalizeDailyLog(raw: DailyLog): DailyLog {
  const checkIns = getDayCheckIns(raw);
  return {
    ...raw,
    moods: Array.isArray(raw.moods) ? raw.moods : [],
    cues: Array.isArray(raw.cues) ? raw.cues : [],
    partnerResponses: Array.isArray(raw.partnerResponses) ? raw.partnerResponses : [],
    note: typeof raw.note === 'string' ? raw.note : '',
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
  currentLifeStage: PartnerLifeStage = 'standard'
): {
  logs: DailyLog[];
  milestones: RelationshipMilestone[];
  lifeStage: PartnerLifeStage;
} {
  try {
    if (!isDemoModeActive()) {
      localStorage.setItem(BACKUP_USER_LOGS_KEY, JSON.stringify(currentLogs));
      localStorage.setItem(
        BACKUP_USER_MILESTONES_KEY,
        JSON.stringify(currentMilestones)
      );
      localStorage.setItem(BACKUP_USER_LIFE_STAGE_KEY, currentLifeStage);
    }
    localStorage.setItem(DEMO_ACTIVE_KEY, 'true');
  } catch {
    // Ignore
  }
  const todayStr = toLocalDateString(new Date());
  const demoLogs = generateDemoLogs(todayStr, targetStage);
  const demoMilestones = generateDemoMilestones(todayStr, targetStage);
  saveLogs(demoLogs);
  saveMilestones(demoMilestones);
  saveLifeStage(targetStage);
  return { logs: demoLogs, milestones: demoMilestones, lifeStage: targetStage };
}

export function disableDemoMode(): {
  logs: DailyLog[];
  milestones: RelationshipMilestone[];
  lifeStage: PartnerLifeStage;
} {
  let restoredLogs: DailyLog[] = [];
  let restoredMilestones: RelationshipMilestone[] = [];
  let restoredStage: PartnerLifeStage = 'standard';
  try {
    const backupLogs = localStorage.getItem(BACKUP_USER_LOGS_KEY);
    if (backupLogs) {
      const parsed = JSON.parse(backupLogs);
      if (Array.isArray(parsed)) restoredLogs = parsed;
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
    localStorage.removeItem(BACKUP_USER_LOGS_KEY);
    localStorage.removeItem(BACKUP_USER_MILESTONES_KEY);
    localStorage.removeItem(BACKUP_USER_LIFE_STAGE_KEY);
    localStorage.setItem(DEMO_ACTIVE_KEY, 'false');
  } catch {
    restoredLogs = [];
    restoredMilestones = [];
    restoredStage = 'standard';
  }
  saveLogs(restoredLogs);
  saveMilestones(restoredMilestones);
  saveLifeStage(restoredStage);
  return {
    logs: restoredLogs,
    milestones: restoredMilestones,
    lifeStage: restoredStage,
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
    localStorage.removeItem(REMINDER_SETTINGS_KEY);
    localStorage.removeItem(NUDGE_SNOOZE_DATE_KEY);
    localStorage.removeItem(SENT_NOTIFS_KEY);
    localStorage.removeItem(DEMO_ACTIVE_KEY);
    localStorage.removeItem(BACKUP_USER_LOGS_KEY);
    localStorage.removeItem(BACKUP_USER_MILESTONES_KEY);
    localStorage.removeItem(BACKUP_USER_LIFE_STAGE_KEY);
    sessionStorage.removeItem(NUDGE_SESSION_KEY);
  } catch {
    // Ignore
  }
}

export function exportAsJSON(
  logs: DailyLog[],
  settings: CycleSettings,
  milestones: RelationshipMilestone[] = [],
  lifeStage: PartnerLifeStage = 'standard'
): void {
  const payload = {
    app: 'Rithm',
    exportedAt: new Date().toISOString(),
    lifeStage,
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
