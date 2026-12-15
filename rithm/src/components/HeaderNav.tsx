import {
  BookOpen,
  CalendarHeart,
  CalendarRange,
  ClipboardPen,
  ShieldCheck,
} from 'lucide-react';
import type { AppView } from '../types/cycle';
import type { VibeTheme } from '../utils/vibeTheme';

interface HeaderNavProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onOpenPrivacy: () => void;
  theme: VibeTheme;
}

const NAV_ITEMS: Array<{ id: AppView; label: string; shortLabel: string }> = [
  { id: 'log', label: "Today's Log", shortLabel: 'Log' },
  { id: 'patterns', label: 'Patterns & Outlook', shortLabel: 'Patterns' },
  { id: 'guide', label: 'Response Guide', shortLabel: 'Guide' },
  { id: 'milestones', label: 'Milestones', shortLabel: 'Milestones' },
];

export function HeaderNav({
  activeView,
  onSelectView,
  onOpenPrivacy,
  theme,
}: HeaderNavProps) {
  return (
    <>
      <header className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${theme.headerBg}`}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onSelectView('log')}
            className={`inline-flex items-center gap-2 font-display text-xl font-bold tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 rounded-md ${theme.headingText}`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`h-5 w-5 shrink-0 ${theme.accentText}`}
              aria-hidden="true"
            >
              <path d="M2 12h3.5l2.5-5.5 4 11 2.75-6.5L16.5 14 18.5 12H22" />
            </svg>
            <span>Rithm</span>
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  className={`relative py-5 text-[15px] font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 rounded-sm ${
                    isActive ? theme.navActiveText : theme.navInactiveText
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 h-0.5 ${theme.navActiveBar}`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenPrivacy}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 ${theme.secondaryBtn}`}
            >
              <ShieldCheck className={`h-4 w-4 ${theme.accentText}`} aria-hidden="true" />
              <span>Privacy &amp; Data</span>
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Mobile navigation"
        className={`fixed bottom-12 left-3 right-3 z-40 grid h-16 grid-cols-4 rounded-xl border shadow-lg backdrop-blur-md md:hidden ${theme.mobileNavBg}`}
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          const Icon =
            item.id === 'log'
              ? ClipboardPen
              : item.id === 'patterns'
                ? CalendarRange
                : item.id === 'guide'
                  ? BookOpen
                  : CalendarHeart;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-1 px-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${
                isActive ? `${theme.accentText} font-semibold` : theme.navInactiveText
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
