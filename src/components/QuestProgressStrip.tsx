import { Award, CheckCircle2, Flame, ShieldCheck } from 'lucide-react';
import type { HabitStats } from '../types/cycle';
import type { VibeTheme } from '../utils/vibeTheme';

interface QuestProgressStripProps {
  stats: HabitStats;
  theme: VibeTheme;
  showMilestones?: boolean;
}

export function QuestProgressStrip({
  stats,
  theme,
  showMilestones = true,
}: QuestProgressStripProps) {
  const xpPct = Math.round((stats.xpInCurrentLevel / stats.xpPerLevel) * 100);

  return (
    <section
      aria-label="Consistency streaks and Support XP"
      className={`mb-6 rounded-xl border p-5 sm:p-6 ${theme.cardClass}`}
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
        <div className="md:col-span-5 flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-50 text-amber-800">
            <Flame className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className={`text-sm font-medium ${theme.mutedText}`}>
              Forgiving Check-In Streak
            </p>
            <p className={`font-display text-2xl font-bold tabular-nums ${theme.headingText}`}>
              {stats.forgivingStreakDays}{' '}
              {stats.forgivingStreakDays === 1 ? 'day' : 'days'}
            </p>
            <p className={`mt-0.5 text-xs ${theme.mutedText}`}>
              1+ slot keeps streak (1-day grace) · {stats.totalDaysLogged}d logged · {stats.multiSlotDaysCount} Full-Day Pulse
            </p>
          </div>
        </div>

        <div className="md:col-span-7">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className={`text-sm font-bold ${theme.headingText}`}>
                Support XP · Level {stats.level} ({stats.levelTitle})
              </span>
            </div>
            <span className={`font-mono text-sm font-semibold tabular-nums ${theme.accentText}`}>
              {stats.supportXp} XP
            </span>
          </div>

          <div className={`mt-2 h-3 w-full overflow-hidden rounded-full ${theme.progressTrack}`}>
            <div
              className={`h-full rounded-full transition-all duration-300 ${theme.progressFill}`}
              style={{ width: `${Math.max(4, xpPct)}%` }}
            />
          </div>

          <div className={`mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs ${theme.mutedText} tabular-nums`}>
            <span>
              +15 XP day · +10 XP Full-Day Pulse (2–3 slots) · +10 XP action · +35 XP milestone
            </span>
            <span>
              {stats.xpInCurrentLevel} / {stats.xpPerLevel} to Level {stats.level + 1}
            </span>
          </div>
        </div>
      </div>

      {showMilestones && (
        <div className={`mt-5 border-t pt-5 ${theme.dividerClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className={`h-4 w-4 ${theme.accentText}`} aria-hidden="true" />
              <h2 className={`text-sm font-bold ${theme.headingText}`}>
                Cycle Consistency Milestones
              </h2>
            </div>
            <span className={`inline-flex items-center gap-1.5 text-xs ${theme.mutedText}`}>
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <span>Tracks your care and consistency, never her moods</span>
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {stats.milestones.map((m) => (
              <div
                key={m.id}
                className={`rounded-lg border p-3.5 ${
                  m.unlocked
                    ? 'border-emerald-300 bg-emerald-50/80 text-emerald-950'
                    : 'border-stone-200 bg-stone-50 text-stone-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">{m.title}</span>
                  {m.unlocked && (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed opacity-90">
                  {m.description}
                </p>
                <p className="mt-2 font-mono text-xs font-semibold tabular-nums">
                  {m.progressLabel}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
