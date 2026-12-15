import { useState } from 'react';
import {
  Clock,
  Gift,
  HandHelping,
  Heart,
  MessageSquareHeart,
  X,
} from 'lucide-react';
import {
  CONNECTION_STYLE_OPTIONS,
  getConnectionStyleOption,
} from '../data/options';
import type {
  ConnectionStyleId,
  ConnectionStylePreferences,
} from '../types/cycle';
import type { VibeTheme } from '../utils/vibeTheme';

interface ConnectionStyleSelectorProps {
  connectionStyles: ConnectionStylePreferences;
  onUpdateConnectionStyles: (next: ConnectionStylePreferences) => void;
  theme: VibeTheme;
  variant?: 'banner' | 'modal';
}

export function getConnectionStyleIcon(id: ConnectionStyleId) {
  switch (id) {
    case 'words':
      return MessageSquareHeart;
    case 'acts':
      return HandHelping;
    case 'time':
      return Clock;
    case 'touch':
      return Heart;
    case 'gifts':
      return Gift;
  }
}

export function ConnectionStyleSelector({
  connectionStyles,
  onUpdateConnectionStyles,
  theme,
  variant = 'banner',
}: ConnectionStyleSelectorProps) {
  const [pickRole, setPickRole] = useState<'primary' | 'secondary'>('primary');

  const primaryOpt = getConnectionStyleOption(connectionStyles.primary);
  const secondaryOpt = connectionStyles.secondary
    ? getConnectionStyleOption(connectionStyles.secondary)
    : null;

  const handleSelectStyle = (id: ConnectionStyleId) => {
    if (pickRole === 'primary') {
      onUpdateConnectionStyles({
        primary: id,
        secondary:
          connectionStyles.secondary === id ? null : connectionStyles.secondary,
      });
      return;
    }

    // Secondary selection mode
    if (id === connectionStyles.primary) {
      return;
    }
    onUpdateConnectionStyles({
      primary: connectionStyles.primary,
      secondary: connectionStyles.secondary === id ? null : id,
    });
  };

  const containerClass =
    variant === 'banner'
      ? `mb-6 rounded-xl border p-3.5 sm:px-4 sm:py-4 space-y-3 ${theme.cardClass}`
      : 'space-y-3';

  const gridClass =
    variant === 'banner'
      ? 'grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5'
      : 'grid grid-cols-1 gap-2 sm:grid-cols-2';

  return (
    <section
      aria-label="Partner connection style"
      className={containerClass}
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className={`text-sm font-bold ${theme.headingText}`}>
            Connection Style (How She Feels Most Supported)
          </h2>
          <p className={`mt-0.5 text-xs ${theme.mutedText}`}>
            <span>Primary: </span>
            <span className={`font-semibold ${theme.headingText}`}>
              {primaryOpt.label}
            </span>
            <span aria-hidden="true"> · </span>
            <span>Secondary: </span>
            <span className={`font-semibold ${theme.headingText}`}>
              {secondaryOpt ? secondaryOpt.label : 'None (optional)'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <div
            role="group"
            aria-label="Choose whether picking primary or secondary style"
            className={`inline-flex rounded-lg border p-0.5 ${theme.subCardClass}`}
          >
            <button
              type="button"
              onClick={() => setPickRole('primary')}
              aria-pressed={pickRole === 'primary'}
              className={`min-h-[36px] rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                pickRole === 'primary'
                  ? theme.activeChoice
                  : `border-transparent bg-transparent ${theme.bodyText}`
              }`}
            >
              Primary
            </button>
            <button
              type="button"
              onClick={() => setPickRole('secondary')}
              aria-pressed={pickRole === 'secondary'}
              className={`min-h-[36px] rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                pickRole === 'secondary'
                  ? theme.activeChoice
                  : `border-transparent bg-transparent ${theme.bodyText}`
              }`}
            >
              Secondary (optional)
            </button>
          </div>

          {connectionStyles.secondary && (
            <button
              type="button"
              onClick={() =>
                onUpdateConnectionStyles({
                  ...connectionStyles,
                  secondary: null,
                })
              }
              aria-label="Clear secondary connection style"
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${theme.secondaryBtn}`}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear 2nd</span>
            </button>
          )}
        </div>
      </div>

      <div className={gridClass}>
        {CONNECTION_STYLE_OPTIONS.map((opt) => {
          const Icon = getConnectionStyleIcon(opt.id);
          const isPrimary = connectionStyles.primary === opt.id;
          const isSecondary = connectionStyles.secondary === opt.id;
          const isSelected = isPrimary || isSecondary;
          const disabledInSecondary = pickRole === 'secondary' && isPrimary;

          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabledInSecondary}
              onClick={() => handleSelectStyle(opt.id)}
              aria-pressed={isSelected}
              className={`flex min-h-[44px] flex-col items-start justify-between rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                isSelected ? theme.activeChoice : theme.inactiveChoice
              } ${disabledInSecondary ? 'cursor-default opacity-90' : ''}`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isSelected ? theme.accentText : theme.mutedText
                    }`}
                    aria-hidden="true"
                  />
                  <span>{opt.label}</span>
                </span>
              </div>

              <p
                className={`mt-1 text-xs leading-snug ${
                  isSelected ? 'opacity-90' : theme.mutedText
                }`}
              >
                {opt.description}
              </p>

              {(isPrimary || isSecondary) && (
                <p className={`mt-1.5 text-[11px] font-bold ${theme.accentText}`}>
                  {isPrimary ? 'Primary match' : 'Secondary match'}
                </p>
              )}
            </button>
          );
        })}
      </div>

      {(connectionStyles.primary === 'touch' ||
        connectionStyles.secondary === 'touch') && (
        <p className={`text-xs leading-relaxed ${theme.mutedText}`}>
          Physical Touch note: On low-energy, warm, or overstimulated days, Rithm adds a gentle check-in cue before suggesting closeness.
        </p>
      )}
    </section>
  );
}
