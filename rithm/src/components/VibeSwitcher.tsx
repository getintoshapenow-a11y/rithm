import { Award, Compass, Feather, Layers } from 'lucide-react';
import { LIFE_STAGE_OPTIONS } from '../data/options';
import type { AppVibe, PartnerLifeStage } from '../types/cycle';
import { VIBE_THEMES, type VibeTheme } from '../utils/vibeTheme';

interface VibeSwitcherProps {
  activeVibe: AppVibe;
  onSelectVibe: (vibe: AppVibe) => void;
  lifeStage: PartnerLifeStage;
  onSelectLifeStage: (stage: PartnerLifeStage) => void;
  theme: VibeTheme;
}

const VIBE_ITEMS: Array<{ id: AppVibe; label: string; shortDesc: string }> = [
  { id: 'minimalist', label: 'Minimalist', shortDesc: 'Calm editorial' },
  { id: 'tactical', label: 'Tactical Co-Pilot', shortDesc: 'Cycle Radar' },
  { id: 'quest', label: 'Quest & Streak', shortDesc: 'Streaks & XP' },
];

export function VibeSwitcher({
  activeVibe,
  onSelectVibe,
  lifeStage,
  onSelectLifeStage,
  theme,
}: VibeSwitcherProps) {
  const activeStageMeta =
    LIFE_STAGE_OPTIONS.find((s) => s.id === lifeStage) ?? LIFE_STAGE_OPTIONS[0];

  return (
    <section
      aria-label="Quick setup: Aesthetic vibe and partner life stage"
      className={`mb-6 rounded-xl border p-3 sm:px-4 sm:py-3.5 space-y-3 ${theme.cardClass}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className={`text-sm font-bold ${theme.headingText}`}>
            Vibe Mode
          </span>
          <span className={`text-xs ${theme.mutedText}`}>
            {VIBE_THEMES[activeVibe].tagline} · Switches instantly with no data loss
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center">
          {VIBE_ITEMS.map((item) => {
            const isSelected = activeVibe === item.id;
            const Icon =
              item.id === 'minimalist'
                ? Feather
                : item.id === 'tactical'
                  ? Compass
                  : Award;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectVibe(item.id)}
                aria-pressed={isSelected}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 ${
                  isSelected ? theme.activeChoice : theme.inactiveChoice
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={`flex flex-col gap-2.5 border-t pt-3 sm:flex-row sm:items-center sm:justify-between ${theme.dividerClass}`}>
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className={`inline-flex items-center gap-1.5 text-sm font-bold ${theme.headingText}`}>
            <Layers className={`h-3.5 w-3.5 ${theme.accentText}`} aria-hidden="true" />
            <span>Partner Life Stage</span>
          </span>
          <span className={`text-xs ${theme.mutedText}`}>
            {activeStageMeta.description}
          </span>
        </div>

        <div
          role="group"
          aria-label="Partner life stage"
          className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center shrink-0"
        >
          {LIFE_STAGE_OPTIONS.map((opt) => {
            const isSelected = lifeStage === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectLifeStage(opt.id)}
                aria-pressed={isSelected}
                className={`inline-flex min-h-[38px] items-center justify-center rounded-lg border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 ${
                  isSelected ? theme.activeChoice : theme.inactiveChoice
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

