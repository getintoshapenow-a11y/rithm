import { ArrowRight, CalendarHeart, CheckCircle2, Circle } from 'lucide-react';
import type { AppVibe, EnrichedMilestone, PartnerLifeStage } from '../types/cycle';
import { formatReadableDate } from '../utils/cycleEngine';
import { getPhaseVisuals } from '../utils/phaseStyle';
import type { VibeTheme } from '../utils/vibeTheme';

interface UpcomingMilestonesBannerProps {
  upcomingWithin30: EnrichedMilestone[];
  lifeStage: PartnerLifeStage;
  onTogglePlanned: (milestoneId: string, occurrenceYear: number) => void;
  onOpenMilestones: () => void;
  vibe: AppVibe;
  theme: VibeTheme;
}

export function UpcomingMilestonesBanner({
  upcomingWithin30,
  lifeStage,
  onTogglePlanned,
  onOpenMilestones,
  vibe,
  theme,
}: UpcomingMilestonesBannerProps) {
  if (upcomingWithin30.length === 0) return null;

  const headingLabel =
    vibe === 'tactical'
      ? 'Target Dates Within 30 Days'
      : vibe === 'quest'
        ? 'Upcoming Milestones (+35 XP When Planned)'
        : 'Upcoming Milestones (Next 30 Days)';

  return (
    <section
      aria-label="Upcoming milestones countdown"
      className={`mb-6 rounded-xl border p-5 sm:p-6 ${theme.cardClass}`}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <CalendarHeart className={`h-5 w-5 shrink-0 ${theme.accentText}`} aria-hidden="true" />
          <h2 className={`font-display text-lg font-bold ${theme.headingText}`}>
            {headingLabel}
          </h2>
        </div>

        <button
          type="button"
          onClick={onOpenMilestones}
          className={`inline-flex items-center gap-1.5 self-start text-sm font-semibold transition-colors whitespace-nowrap ${theme.accentText}`}
        >
          <span>Manage all milestones</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className={`mt-4 divide-y ${theme.divideListClass}`}>
        {upcomingWithin30.map((item) => {
          const phaseVisual = getPhaseVisuals(vibe, item.predictedPhase);
          const countdownText =
            item.daysUntil === 0
              ? 'Today'
              : item.daysUntil === 1
                ? '1 day remaining'
                : `${item.daysUntil} days remaining`;

          return (
            <div
              key={item.milestone.id}
              className="py-4 first:pt-2 last:pb-0 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h3 className={`text-base font-bold ${theme.headingText}`}>
                    {item.milestone.label}
                  </h3>
                  <span className={`font-mono text-sm font-semibold tabular-nums ${theme.accentText}`}>
                    {countdownText}
                  </span>
                  <span className={`text-sm ${theme.mutedText}`}>
                    {formatReadableDate(item.nextOccurrenceDate)}
                    {item.celebratingLabel !== 'Upcoming milestone'
                      ? ` · Celebrating ${item.celebratingLabel}`
                      : ''}
                  </span>
                </div>

                <p className={`text-sm font-semibold ${theme.bodyText}`}>
                  <span>{item.planningStatusLabel}</span>
                  <span aria-hidden="true"> · </span>
                  {lifeStage === 'standard' ? (
                    <span className={phaseVisual.textClass}>
                      {item.predictedPhase === 'Uncertain'
                        ? 'Cycle window pending'
                        : `Predicted ${item.predictedPhase} Window`}
                      {item.predictedCycleDay !== null
                        ? ` (Est. Day ${item.predictedCycleDay})`
                        : ''}
                    </span>
                  ) : (
                    <span className={theme.accentText}>
                      {lifeStage === 'perimenopause'
                        ? 'Flexible comfort & energy planning'
                        : 'Wellness & quality-time planning'}
                    </span>
                  )}
                </p>

                <p className={`text-sm leading-relaxed ${theme.bodyText}`}>
                  {item.cycleTipDetail}
                </p>

                {item.styleMatchLabel && item.cycleTipIdeas[0] && (
                  <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
                    <span className={`font-semibold ${theme.accentText}`}>
                      {item.styleMatchLabel}:
                    </span>{' '}
                    {item.cycleTipIdeas[0]}
                  </p>
                )}

                {item.preferenceNote && (
                  <p className={`text-xs font-medium leading-relaxed ${theme.accentText}`}>
                    Tailored to her memory: {item.preferenceNote}
                  </p>
                )}

                {item.milestone.notes && (
                  <p className={`text-sm ${theme.mutedText}`}>
                    Note: {item.milestone.notes}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onTogglePlanned(item.milestone.id, item.nextOccurrenceYear)
                  }
                  aria-pressed={item.isPlanned}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
                    item.isPlanned ? theme.activeChoice : theme.secondaryBtn
                  }`}
                >
                  {item.isPlanned ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {item.isPlanned
                      ? 'Planned'
                      : vibe === 'quest'
                        ? 'Mark as Planned (+35 XP)'
                        : 'Mark as Planned'}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
