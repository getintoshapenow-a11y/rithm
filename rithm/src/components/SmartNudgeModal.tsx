import { useEffect } from 'react';
import {
  Bell,
  CalendarHeart,
  CalendarRange,
  Check,
  Clock,
  X,
} from 'lucide-react';
import type { AppVibe, InAppNudge } from '../types/cycle';
import type { VibeTheme } from '../utils/vibeTheme';

interface SmartNudgeModalProps {
  nudge: InAppNudge | null;
  onDismiss: () => void;
  onSnoozeToday: () => void;
  onLogNow: () => void;
  onViewPlan: (nudge: InAppNudge) => void;
  onOpenReminderSettings: () => void;
  vibe: AppVibe;
  theme: VibeTheme;
}

export function SmartNudgeModal({
  nudge,
  onDismiss,
  onSnoozeToday,
  onLogNow,
  onViewPlan,
  onOpenReminderSettings,
  vibe,
  theme,
}: SmartNudgeModalProps) {
  useEffect(() => {
    if (!nudge) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [nudge, onDismiss]);

  if (!nudge) return null;

  const Icon =
    nudge.type === 'milestone'
      ? CalendarHeart
      : nudge.type === 'phase_shift'
        ? CalendarRange
        : Clock;

  const logBtnLabel =
    vibe === 'tactical' && nudge.type === 'unlogged_slot'
      ? 'Log Pulse Now'
      : 'Log Now';

  const planBtnLabel =
    nudge.type === 'milestone'
      ? 'View Milestone Plan'
      : nudge.type === 'phase_shift'
        ? vibe === 'tactical'
          ? 'View Support Plays'
          : 'View Plan'
        : 'View Playbook';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-nudge-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss();
      }}
    >
      <div
        className={`w-full max-w-md rounded-t-2xl border p-6 shadow-2xl sm:rounded-2xl ${theme.cardClass}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${theme.accentBorderSoft} ${theme.accentBgSoft}`}
            >
              <Icon className={`h-4 w-4 ${theme.accentText}`} aria-hidden="true" />
            </div>
            <p className={`text-xs font-bold tracking-tight ${theme.accentText}`}>
              {nudge.kicker}
            </p>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss reminder"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${theme.secondaryBtn}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="smart-nudge-title"
          className={`mt-4 font-display text-xl font-bold leading-snug text-balance ${theme.headingText}`}
        >
          {nudge.title}
        </h2>

        <p className={`mt-2 text-base leading-relaxed ${theme.bodyText}`}>
          {nudge.body}
        </p>

        {nudge.detailNote && (
          <p className={`mt-2.5 text-sm leading-relaxed ${theme.mutedText}`}>
            {nudge.detailNote}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onLogNow}
            className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${theme.primaryBtn}`}
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>{logBtnLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => onViewPlan(nudge)}
            className={`inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${theme.secondaryBtn}`}
          >
            <span>{planBtnLabel}</span>
          </button>
        </div>

        <div className={`mt-4 flex items-center justify-between gap-3 border-t pt-4 ${theme.dividerClass}`}>
          <button
            type="button"
            onClick={onSnoozeToday}
            className={`min-h-[38px] text-sm font-semibold transition-colors whitespace-nowrap ${theme.mutedText} hover:underline`}
          >
            Snooze for Today
          </button>

          <button
            type="button"
            onClick={onOpenReminderSettings}
            className={`inline-flex min-h-[38px] items-center gap-1.5 text-sm font-semibold transition-colors whitespace-nowrap ${theme.accentText} hover:underline`}
          >
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reminders &amp; Alerts</span>
          </button>
        </div>
      </div>
    </div>
  );
}
