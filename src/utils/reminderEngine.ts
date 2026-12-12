import type {
  AppVibe,
  CheckInSlot,
  CyclePhase,
  CycleSettings,
  CycleSummary,
  DailyLog,
  EnrichedMilestone,
  InAppNudge,
  PartnerLifeStage,
  ReminderSettings,
} from '../types/cycle';
import {
  addDays,
  CHECK_IN_SLOTS,
  estimateDayCycle,
  getDayCheckIns,
  getDefaultCheckInSlot,
} from './cycleEngine';

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  notificationsEnabled: false,
  discreetMode: true,
  morningTime: '09:00',
  afternoonTime: '14:30',
  eveningTime: '19:30',
  milestoneShiftTime: '10:00',
};

function slotLabel(slot: CheckInSlot): string {
  return CHECK_IN_SLOTS.find((s) => s.slot === slot)?.label ?? slot;
}

export interface PhaseShiftPrediction {
  targetPhase: 'Late Luteal' | 'Menstrual';
  hoursAway: 24 | 48;
  dateStr: string;
}

export function detectUpcomingPhaseShift(
  todayStr: string,
  logs: DailyLog[],
  todaySummary: CycleSummary,
  settings: CycleSettings
): PhaseShiftPrediction | null {
  if (
    todaySummary.cycleStarts.length === 0 &&
    !(settings.manualAnchorDate && settings.manualAnchorCycleDay)
  ) {
    return null;
  }

  const logsByDate = new Map<string, DailyLog>();
  for (const l of logs) logsByDate.set(l.date, l);

  const todayPhase = todaySummary.currentEstimate.phase;
  const offsets: Array<{ delta: number; hoursAway: 24 | 48 }> = [
    { delta: 1, hoursAway: 24 },
    { delta: 2, hoursAway: 48 },
  ];

  for (const { delta, hoursAway } of offsets) {
    const targetDate = addDays(todayStr, delta);
    const est = estimateDayCycle(
      targetDate,
      logsByDate,
      todaySummary.cycleStarts,
      todaySummary.confidence.effectiveCycleLength,
      settings
    );
    if (
      (est.phase === 'Late Luteal' || est.phase === 'Menstrual') &&
      est.phase !== todayPhase
    ) {
      return {
        targetPhase: est.phase,
        hoursAway,
        dateStr: targetDate,
      };
    }
  }

  return null;
}

export function evaluateInAppNudge(params: {
  todayStr: string;
  logs: DailyLog[];
  todaySummary: CycleSummary;
  settings: CycleSettings;
  enrichedMilestones: EnrichedMilestone[];
  vibe: AppVibe;
  lifeStage?: PartnerLifeStage;
  allowFallbackPreview?: boolean;
}): InAppNudge | null {
  const {
    todayStr,
    logs,
    todaySummary,
    settings,
    enrichedMilestones,
    vibe,
    lifeStage = 'standard',
    allowFallbackPreview = false,
  } = params;

  const currentSlot = getDefaultCheckInSlot();
  const currentSlotName = slotLabel(currentSlot);

  // 1. Trigger: Upcoming Milestone (14, 3, or 0 days away)
  const urgentMilestone = enrichedMilestones.find(
    (m) => m.daysUntil === 14 || m.daysUntil === 3 || m.daysUntil === 0
  );
  if (urgentMilestone) {
    const dayDesc =
      urgentMilestone.daysUntil === 0
        ? 'Today'
        : `in ${urgentMilestone.daysUntil} days`;
    const kicker =
      vibe === 'tactical'
        ? `Target Date · ${urgentMilestone.daysUntil === 0 ? 'Today' : `${urgentMilestone.daysUntil}d Out`}`
        : vibe === 'quest'
          ? `Milestone Alert · ${urgentMilestone.isPlanned ? 'Planned' : '+35 XP to Plan'}`
          : `Upcoming Milestone · ${urgentMilestone.planningStatusLabel}`;

    const phaseSnippet =
      lifeStage === 'standard' && urgentMilestone.predictedPhase !== 'Uncertain'
        ? `Predicted window: ${urgentMilestone.predictedPhase}. ${urgentMilestone.cycleTipDetail}`
        : urgentMilestone.cycleTipDetail;

    return {
      id: `milestone-${urgentMilestone.milestone.id}-${urgentMilestone.daysUntil}`,
      type: 'milestone',
      kicker,
      title: `${urgentMilestone.milestone.label} is ${dayDesc}`,
      body: phaseSnippet,
      detailNote: urgentMilestone.milestone.notes
        ? `Saved note: ${urgentMilestone.milestone.notes}`
        : undefined,
      milestoneId: urgentMilestone.milestone.id,
      predictedPhase: urgentMilestone.predictedPhase,
    };
  }

  // 2. Trigger: Predicted Window Shift (Standard Cycle only)
  const shift =
    lifeStage === 'standard'
      ? detectUpcomingPhaseShift(todayStr, logs, todaySummary, settings)
      : null;
  if (shift) {
    const isMenstrual = shift.targetPhase === 'Menstrual';
    const kicker =
      vibe === 'tactical'
        ? `48-Hour Radar · Window Shift`
        : vibe === 'quest'
          ? `Upcoming Shift · Prep Ahead`
          : `Cycle Outlook · Next ${shift.hoursAway} Hours`;

    const title = isMenstrual
      ? `Menstrual window estimated in ~${shift.hoursAway}h`
      : `Late Luteal window estimated in ~${shift.hoursAway}h`;

    const body = isMenstrual
      ? 'Based on past cycle starts, bleeding may begin within the next couple of days. Having comfort staples ready and keeping weeknights light goes a long way.'
      : 'Her estimated Late Luteal window starts in the next 48 hours. Lowering household friction and keeping evening plans flexible often helps before symptoms appear.';

    return {
      id: `shift-${shift.targetPhase}-${todayStr}`,
      type: 'phase_shift',
      kicker,
      title,
      body,
      detailNote:
        'Timing is an estimate and can shift by a few days with stress, travel, or sleep.',
      predictedPhase: shift.targetPhase,
    };
  }

  // 3. Trigger: Unlogged Pulse Window (when user has existing logs or preview requested)
  const todayLog = logs.find((l) => l.date === todayStr);
  const todaySlots = getDayCheckIns(todayLog);
  const slotLogged = Boolean(todaySlots[currentSlot]);

  if ((logs.length > 0 && !slotLogged) || allowFallbackPreview) {
    const kicker =
      vibe === 'tactical'
        ? `Pulse Window Open · ${currentSlotName}`
        : vibe === 'quest'
          ? `${currentSlotName} Check-In · Keep Your Streak (+15 XP)`
          : `Quick Check-In · ${currentSlotName}`;

    const title = slotLogged
      ? `${currentSlotName} check-in preview`
      : `Haven't logged your ${currentSlotName.toLowerCase()} check-in yet`;

    const body =
      vibe === 'tactical'
        ? `Take 15 seconds to log her ${currentSlotName.toLowerCase()} mood and energy cues so Today's Pulse and evening plays stay calibrated.`
        : vibe === 'quest'
          ? `One 15-second ${currentSlotName.toLowerCase()} check-in keeps your forgiving streak alive—and logging 2+ slots earns the Full-Day Pulse bonus.`
          : `Take 15 seconds to note how her ${currentSlotName.toLowerCase()} is going so your Response Guide stays tailored to today.`;

    return {
      id: `unlogged-${currentSlot}-${todayStr}`,
      type: 'unlogged_slot',
      kicker,
      title,
      body,
      targetSlot: currentSlot,
      predictedPhase: todaySummary.currentEstimate.phase as CyclePhase,
    };
  }

  return null;
}

export function formatExternalNotificationCopy(params: {
  kind: 'morning' | 'afternoon' | 'evening' | 'milestone' | 'phase_shift' | 'test';
  discreetMode: boolean;
  milestoneLabel?: string;
  daysUntil?: number;
  phaseShiftTarget?: 'Late Luteal' | 'Menstrual';
}): { title: string; body: string } {
  const { kind, discreetMode, milestoneLabel, daysUntil, phaseShiftTarget } = params;

  if (discreetMode) {
    switch (kind) {
      case 'morning':
        return {
          title: 'Rithm',
          body: '10-second morning check-in',
        };
      case 'afternoon':
        return {
          title: 'Rithm',
          body: '10-second afternoon check-in',
        };
      case 'evening':
        return {
          title: 'Rithm',
          body: '10-second evening check-in',
        };
      case 'milestone':
        return {
          title: 'Rithm',
          body: 'Upcoming milestone reminder',
        };
      case 'phase_shift':
        return {
          title: 'Rithm',
          body: 'Upcoming calendar shift reminder',
        };
      case 'test':
      default: {
        const slot = getDefaultCheckInSlot();
        return {
          title: 'Rithm',
          body: `10-second ${slot} check-in (Discreet Mode active)`,
        };
      }
    }
  }

  // Full details mode (opt-in)
  switch (kind) {
    case 'morning':
      return {
        title: 'Rithm · Morning Pulse',
        body: "Quick 15-second check-in: note how her morning energy and sleep started.",
      };
    case 'afternoon':
      return {
        title: 'Rithm · Afternoon Pulse',
        body: 'Quick mid-day check-in: log work stress or mood shifts to adapt tonight.',
      };
    case 'evening':
      return {
        title: 'Rithm · Evening Pulse',
        body: 'Wind-down check-in: log how the evening went and how you showed up.',
      };
    case 'milestone':
      return {
        title: `Rithm · ${milestoneLabel ?? 'Milestone'}`,
        body:
          daysUntil === 0
            ? `${milestoneLabel ?? 'Your saved date'} is today—open Rithm for notes and ideas.`
            : `${milestoneLabel ?? 'Saved milestone'} is ${daysUntil ?? 'soon'} days away—check predicted cycle window & ideas.`,
      };
    case 'phase_shift':
      return {
        title: 'Rithm · Upcoming Window Shift',
        body: `Predicted ${phaseShiftTarget ?? 'Late Luteal'} window begins within 48 hours. Open Response Guide for practical support ideas.`,
      };
    case 'test':
    default: {
      const slot = getDefaultCheckInSlot();
      return {
        title: `Rithm · ${slotLabel(slot)} Check-In`,
        body: `Test alert (Full Details): Log today's ${slot} cues or review upcoming cycle shifts.`,
      };
    }
  }
}
