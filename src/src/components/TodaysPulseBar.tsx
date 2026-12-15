import { Check, Moon, Sun, Sunrise } from 'lucide-react';
import type { CheckInEntry, CheckInSlot } from '../types/cycle';
import { CHECK_IN_SLOTS } from '../utils/cycleEngine';
import type { VibeTheme } from '../utils/vibeTheme';

interface TodaysPulseBarProps {
  isToday: boolean;
  activeSlot: CheckInSlot;
  checkIns: Partial<Record<CheckInSlot, CheckInEntry>>;
  onSelectSlot: (slot: CheckInSlot) => void;
  theme: VibeTheme;
}

function summarizeEntryLine(entry: CheckInEntry): {
  moodText: string;
  cueText: string;
} {
  const moodText =
    entry.moods.length > 0
      ? entry.moods.join(' · ')
      : entry.partnerResponses.length > 0
        ? 'Support logged'
        : 'Checked in';

  const cueText =
    entry.cues.length > 0
      ? entry.cues.join(' · ')
      : entry.note.trim()
        ? entry.note.trim()
        : 'No physical cues noted';

  return { moodText, cueText };
}

export function TodaysPulseBar({
  isToday,
  activeSlot,
  checkIns,
  onSelectSlot,
  theme,
}: TodaysPulseBarProps) {
  const loggedSlots = CHECK_IN_SLOTS.filter((s) => Boolean(checkIns[s.slot]));

  const shiftSummary =
    loggedSlots.length >= 2
      ? loggedSlots
          .map((s) => {
            const entry = checkIns[s.slot]!;
            const lead =
              entry.moods[0] ?? entry.cues[0] ?? 'Checked in';
            return `${s.label}: ${lead}`;
          })
          .join(' → ')
      : null;

  return (
    <div
      aria-label={isToday ? "Today's Pulse timeline" : "Day's Pulse timeline"}
      className={`mt-5 border-t pt-5 ${theme.dividerClass}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <h2 className={`text-sm font-bold ${theme.headingText}`}>
            {isToday ? "Today's Pulse" : "Day's Pulse"}
          </h2>
          <span className={`text-xs font-medium tabular-nums ${theme.mutedText}`}>
            {loggedSlots.length}/3 check-ins logged
          </span>
        </div>
        {shiftSummary && (
          <p className={`text-xs font-semibold ${theme.accentText}`}>
            {shiftSummary}
          </p>
        )}
      </div>

      <div
        className={`mt-3 grid grid-cols-1 divide-y sm:grid-cols-3 sm:divide-y-0 sm:divide-x rounded-lg border overflow-hidden ${theme.subCardClass} ${theme.divideListClass}`}
      >
        {CHECK_IN_SLOTS.map(({ slot, label }) => {
          const entry = checkIns[slot];
          const isEditing = activeSlot === slot;
          const Icon =
            slot === 'morning' ? Sunrise : slot === 'afternoon' ? Sun : Moon;
          const summary = entry ? summarizeEntryLine(entry) : null;

          return (
            <button
              key={slot}
              type="button"
              onClick={() => onSelectSlot(slot)}
              className={`flex flex-col items-start justify-between gap-1.5 px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${
                isEditing ? theme.accentBgSoft : ''
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap">
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      entry || isEditing ? theme.accentText : theme.mutedText
                    }`}
                    aria-hidden="true"
                  />
                  <span className={isEditing ? theme.accentText : theme.headingText}>
                    {label}
                  </span>
                </span>

                {entry ? (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap ${theme.accentText}`}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Logged</span>
                  </span>
                ) : (
                  <span className={`text-xs whitespace-nowrap ${theme.mutedText}`}>
                    {isEditing ? 'Editing' : 'Open'}
                  </span>
                )}
              </div>

              {summary ? (
                <div className="w-full space-y-0.5">
                  <p className={`text-sm font-semibold truncate ${theme.headingText}`}>
                    {summary.moodText}
                  </p>
                  <p className={`text-xs truncate ${theme.mutedText}`}>
                    {summary.cueText}
                  </p>
                </div>
              ) : (
                <p className={`text-xs ${theme.mutedText}`}>
                  Tap to add {label.toLowerCase()} note
                </p>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
