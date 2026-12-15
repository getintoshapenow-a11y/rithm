import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  MapPin,
  PenLine,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AppVibe,
  ConnectionStylePreferences,
  CyclePhase,
  DailyLog,
  LoveNoteState,
  PartnerLifeStage,
  PartnerPreferencesProfile,
} from '../types/cycle';
import {
  describeLoveNoteSchedule,
  generateLoveNoteIdeas,
} from '../utils/loveNoteEngine';
import type { VibeTheme } from '../utils/vibeTheme';

interface LoveNoteCardProps {
  todayStr: string;
  logs: DailyLog[];
  lifeStage: PartnerLifeStage;
  phase: CyclePhase;
  connectionStyles: ConnectionStylePreferences;
  preferencesProfile: PartnerPreferencesProfile;
  todayLikes?: string[];
  todayDislikes?: string[];
  loveNoteState: LoveNoteState;
  onMarkNoteGiven: () => void;
  vibe: AppVibe;
  theme: VibeTheme;
}

export function LoveNoteCard({
  todayStr,
  logs,
  lifeStage,
  phase,
  connectionStyles,
  preferencesProfile,
  todayLikes = [],
  todayDislikes = [],
  loveNoteState,
  onMarkNoteGiven,
  vibe,
  theme,
}: LoveNoteCardProps) {
  const schedule = useMemo(
    () => describeLoveNoteSchedule(loveNoteState, todayStr),
    [loveNoteState, todayStr]
  );

  const suggestions = useMemo(
    () =>
      generateLoveNoteIdeas({
        todayStr,
        logs,
        lifeStage,
        phase,
        connectionStyles,
        preferencesProfile,
        todayLikes,
        todayDislikes,
      }),
    [
      todayStr,
      logs,
      lifeStage,
      phase,
      connectionStyles,
      preferencesProfile,
      todayLikes,
      todayDislikes,
    ]
  );

  const [manualOpen, setManualOpen] = useState(false);
  const [justMarkedVisible, setJustMarkedVisible] = useState(false);
  const [variantIndex, setVariantIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [variantIndex, todayStr]);

  useEffect(() => {
    if (schedule.dueNow) {
      setJustMarkedVisible(false);
    }
  }, [schedule.dueNow]);

  const isExpanded = schedule.dueNow || manualOpen || justMarkedVisible;
  const activeSuggestion =
    suggestions[variantIndex % Math.max(1, suggestions.length)];

  const handleShuffle = () => {
    setVariantIndex((prev) => (prev + 1) % suggestions.length);
  };

  const handleCopy = async () => {
    if (!activeSuggestion) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(activeSuggestion.wording);
      } else {
        const el = document.createElement('textarea');
        el.value = activeSuggestion.wording;
        el.setAttribute('readonly', '');
        el.style.position = 'absolute';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failure quietly
    }
  };

  const handleMarkGiven = () => {
    setJustMarkedVisible(true);
    onMarkNoteGiven();
  };

  const paperBlockClass =
    vibe === 'tactical'
      ? 'border-slate-700 bg-slate-900/90 text-slate-100'
      : vibe === 'quest'
        ? 'border-amber-200/80 bg-[#FFFDF8] text-stone-900'
        : 'border-amber-200/80 bg-[#FFFDF7] text-slate-900';

  if (!isExpanded) {
    return (
      <section
        aria-label="Weekly little note schedule"
        className={`rounded-xl border p-4 sm:p-5 ${theme.cardClass}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className={`text-xs font-medium ${theme.mutedText}`}>
              Weekly Little Note · Spontaneous
              {loveNoteState.givenCount > 0 ? (
                <span className="tabular-nums">
                  {' '}
                  · {loveNoteState.givenCount} given
                </span>
              ) : null}
            </p>
            <h2
              className={`mt-0.5 flex items-center gap-1.5 font-display text-base font-bold ${theme.headingText}`}
            >
              <PenLine
                className={`h-4 w-4 shrink-0 ${theme.accentText}`}
                aria-hidden="true"
              />
              <span>Little Note Idea</span>
            </h2>
          </div>
        </div>

        <p className={`mt-2 text-sm leading-relaxed ${theme.mutedText}`}>
          {schedule.givenToday ? (
            <>
              <span className={`font-semibold ${theme.accentText}`}>
                Note given today
              </span>
              {' · '}Next surprise note: Est.{' '}
              <span className={`font-semibold tabular-nums ${theme.headingText}`}>
                {schedule.nextTargetLabel}
              </span>
            </>
          ) : (
            <>
              Next surprise note: Est.{' '}
              <span className={`font-semibold tabular-nums ${theme.headingText}`}>
                {schedule.nextTargetLabel}
              </span>
              {loveNoteState.lastLoveNoteDate ? (
                <>
                  {' · '}Last: <span className="tabular-nums">{schedule.lastGivenLabel}</span>
                </>
              ) : null}
            </>
          )}
        </p>

        <button
          type="button"
          onClick={() => setManualOpen(true)}
          className={`mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${theme.secondaryBtn}`}
        >
          <Sparkles className={`h-4 w-4 shrink-0 ${theme.accentText}`} aria-hidden="true" />
          <span>Show This Week&apos;s Note Idea Now</span>
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label="Little Note Idea"
      className={`rounded-xl border p-5 sm:p-6 ${theme.cardClass}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-xs font-medium ${theme.mutedText}`}>
            Weekly Little Note ·{' '}
            {schedule.dueNow
              ? 'Spontaneous prompt due'
              : schedule.givenToday
                ? 'Given today'
                : 'On-demand preview'}
            {loveNoteState.givenCount > 0 ? (
              <span className="tabular-nums">
                {' '}
                · {loveNoteState.givenCount} given
              </span>
            ) : null}
          </p>
          <h2
            className={`mt-1 flex items-center gap-2 font-display text-xl font-bold ${theme.headingText}`}
          >
            <PenLine
              className={`h-4 w-4 shrink-0 ${theme.accentText}`}
              aria-hidden="true"
            />
            <span>Little Note Idea</span>
          </h2>
        </div>

        {!schedule.dueNow && (
          <button
            type="button"
            onClick={() => {
              setManualOpen(false);
              setJustMarkedVisible(false);
            }}
            aria-label="Collapse little note idea"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${theme.secondaryBtn}`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {activeSuggestion && (
        <div className="mt-4 space-y-3.5">
          <div>
            <p className={`text-xs font-semibold ${theme.accentText}`}>
              Suggested Topic · {activeSuggestion.angleLabel}
            </p>
            <p className={`mt-0.5 text-base font-bold leading-snug ${theme.headingText}`}>
              {activeSuggestion.topic}
            </p>
            <p className={`mt-0.5 text-xs ${theme.mutedText}`}>
              Tailored to {activeSuggestion.contextReason}
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 shadow-2xs ${paperBlockClass}`}
          >
            <p className="text-[15px] leading-relaxed">
              &ldquo;{activeSuggestion.wording}&rdquo;
            </p>
          </div>

          <div className="flex items-start gap-2">
            <MapPin
              className={`mt-0.5 h-4 w-4 shrink-0 ${theme.accentText}`}
              aria-hidden="true"
            />
            <p className={`text-sm leading-relaxed ${theme.bodyText}`}>
              <span className={`font-semibold ${theme.headingText}`}>
                Where / How to leave it:{' '}
              </span>
              {activeSuggestion.deliveryTip}
            </p>
          </div>

          {schedule.givenToday && (
            <p
              role="status"
              className={`rounded-lg border px-3.5 py-2.5 text-sm font-medium ${theme.accentBorderSoft} ${theme.accentBgSoft} ${theme.accentText}`}
            >
              Note marked given today · Next surprise prompt scheduled for Est.{' '}
              <span className="font-semibold tabular-nums">
                {schedule.nextTargetLabel}
              </span>
              .
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleShuffle}
              className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${theme.secondaryBtn}`}
            >
              <Shuffle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Shuffle Topic</span>
              <span className={`font-mono text-xs tabular-nums ${theme.mutedText}`}>
                {(variantIndex % suggestions.length) + 1}/{suggestions.length}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
                copied ? theme.activeChoice : theme.secondaryBtn
              }`}
            >
              {copied ? (
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{copied ? 'Copied' : 'Copy Wording'}</span>
            </button>

            <button
              type="button"
              onClick={handleMarkGiven}
              disabled={schedule.givenToday}
              className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
                schedule.givenToday
                  ? `border cursor-default ${theme.activeChoice}`
                  : theme.primaryBtn
              }`}
            >
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {schedule.givenToday ? 'Note Given Today' : 'Mark Note Given'}
              </span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
