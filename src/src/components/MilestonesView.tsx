import { useState } from 'react';
import {
  CalendarHeart,
  Check,
  CheckCircle2,
  Circle,
  Database,
  Edit3,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppVibe,
  ConnectionStylePreferences,
  CycleSettings,
  CycleSummary,
  DailyLog,
  EnrichedMilestone,
  MilestonePreset,
  PartnerLifeStage,
  PartnerPreferencesProfile,
  RelationshipMilestone,
} from '../types/cycle';
import { formatReadableDate, toLocalDateString } from '../utils/cycleEngine';
import { MILESTONE_PRESETS } from '../utils/milestonePlanner';
import { getPhaseVisuals } from '../utils/phaseStyle';
import type { VibeTheme } from '../utils/vibeTheme';
import { EventPlannerCard } from './EventPlannerCard';

interface MilestonesViewProps {
  enrichedMilestones: EnrichedMilestone[];
  logs: DailyLog[];
  settings: CycleSettings;
  summary: CycleSummary;
  lifeStage: PartnerLifeStage;
  connectionStyles: ConnectionStylePreferences;
  preferencesProfile: PartnerPreferencesProfile;
  initialPlannerDate?: string | null;
  onConsumePlannerDate?: () => void;
  onOpenFavoritesCheatsheet?: () => void;
  onSaveMilestone: (milestone: RelationshipMilestone) => void;
  onDeleteMilestone: (id: string) => void;
  onTogglePlanned: (id: string, occurrenceYear: number) => void;
  onEnableDemo: () => void;
  isDemoActive: boolean;
  vibe: AppVibe;
  theme: VibeTheme;
}

export function MilestonesView({
  enrichedMilestones,
  logs,
  settings,
  summary,
  lifeStage,
  connectionStyles,
  preferencesProfile,
  initialPlannerDate,
  onConsumePlannerDate,
  onOpenFavoritesCheatsheet,
  onSaveMilestone,
  onDeleteMilestone,
  onTogglePlanned,
  onEnableDemo,
  isDemoActive,
  vibe,
  theme,
}: MilestonesViewProps) {
  const todayStr = toLocalDateString(new Date());

  const [showForm, setShowForm] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [preset, setPreset] = useState<MilestonePreset>('Anniversary');
  const [customLabel, setCustomLabel] = useState<string>('Anniversary');
  const [date, setDate] = useState<string>(todayStr);
  const [repeatsAnnually, setRepeatsAnnually] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openNewForm = () => {
    setEditingId(null);
    setPreset('Anniversary');
    setCustomLabel('Anniversary');
    setDate(todayStr);
    setRepeatsAnnually(true);
    setNotes('');
    setShowForm(true);
  };

  const openEditForm = (m: RelationshipMilestone) => {
    setEditingId(m.id);
    setPreset(m.preset);
    setCustomLabel(m.label);
    setDate(m.date);
    setRepeatsAnnually(m.repeatsAnnually);
    setNotes(m.notes);
    setShowForm(true);
  };

  const handleSelectPreset = (nextPreset: MilestonePreset) => {
    setPreset(nextPreset);
    if (nextPreset === 'Custom') {
      if (
        MILESTONE_PRESETS.includes(customLabel as MilestonePreset) ||
        customLabel === 'Her Birthday'
      ) {
        setCustomLabel('');
      }
    } else if (nextPreset === 'Birthday') {
      setCustomLabel('Her Birthday');
      setRepeatsAnnually(true);
    } else {
      setCustomLabel(nextPreset);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return;
    const finalLabel =
      preset === 'Custom'
        ? customLabel.trim() || 'Special Milestone'
        : customLabel.trim() || preset;

    const existing = editingId
      ? enrichedMilestones.find((item) => item.milestone.id === editingId)?.milestone
      : undefined;

    onSaveMilestone({
      id: editingId ?? `ms-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      preset,
      label: finalLabel,
      date,
      repeatsAnnually,
      notes: notes.trim(),
      plannedOccurrenceYear: existing?.plannedOccurrenceYear ?? null,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    });
    setShowForm(false);
    setEditingId(null);
  };

  const pageKicker =
    vibe === 'tactical'
      ? lifeStage === 'standard'
        ? 'Mission Targets & Cycle Alignment'
        : 'Mission Targets & Celebration Prep'
      : vibe === 'quest'
        ? 'Relationship Milestones (+35 XP When Planned)'
        : 'Birthdays, Anniversaries & Milestones';

  const pageTitle =
    vibe === 'tactical'
      ? lifeStage === 'standard'
        ? 'Target Dates & Cycle-Aware Prep'
        : 'Target Dates & Thoughtful Prep'
      : lifeStage === 'postmenopause'
        ? 'Remember & Plan Meaningful Dates Together'
        : 'Plan Meaningful Dates Around Her Rhythm';

  const pageSubtitle =
    lifeStage === 'postmenopause'
      ? 'Keep track of birthdays, anniversaries, trips, and special dates with early planning nudges and relaxed backup ideas.'
      : lifeStage === 'perimenopause'
        ? 'Keep track of birthdays, anniversaries, and dates that matter with flexible comfort-first options in case sleep or energy shifts that week.'
        : 'Keep track of birthdays, anniversaries, and dates that matter to both of you and see which predicted cycle window they land in—so you can plan an energetic night out or a relaxed, cozy evening with zero friction.';

  return (
    <div className="space-y-8">
      <section className={`rounded-xl border p-5 sm:p-7 ${theme.cardClass}`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className={`text-sm font-medium ${theme.mutedText}`}>
              {pageKicker}
              {isDemoActive ? ' · Sample data' : ''}
            </p>
            <h1 className={`mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl text-balance ${theme.headingText}`}>
              {pageTitle}
            </h1>
            <p className={`mt-2 max-w-2xl text-base leading-relaxed ${theme.bodyText}`}>
              {pageSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {enrichedMilestones.length === 0 && !isDemoActive && (
              <button
                type="button"
                onClick={onEnableDemo}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${theme.secondaryBtn}`}
              >
                <Database className={`h-4 w-4 ${theme.accentText}`} aria-hidden="true" />
                <span>Load Sample Data</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => (showForm ? setShowForm(false) : openNewForm())}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${theme.primaryBtn}`}
            >
              {showForm ? (
                <>
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span>Close Form</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add Milestone</span>
                </>
              )}
            </button>
          </div>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className={`mt-6 border-t pt-6 space-y-5 ${theme.dividerClass}`}
          >
            <div className="flex items-center justify-between">
              <h2 className={`font-display text-lg font-bold ${theme.headingText}`}>
                {editingId ? 'Edit Milestone' : 'New Relationship Milestone'}
              </h2>
            </div>

            <div>
              <p className={`text-sm font-semibold ${theme.headingText}`}>
                Milestone preset
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {MILESTONE_PRESETS.map((p) => {
                  const active = preset === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handleSelectPreset(p)}
                      className={`min-h-[42px] rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                        active ? theme.activeChoice : theme.inactiveChoice
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="milestone-label"
                  className={`block text-sm font-semibold ${theme.headingText}`}
                >
                  Milestone label
                </label>
                <input
                  id="milestone-label"
                  type="text"
                  required
                  maxLength={60}
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder="e.g., Her Birthday, Anniversary, Paris Trip"
                  className={`mt-1.5 h-11 w-full rounded-lg border px-3.5 text-base focus:outline-none ${theme.inputClass}`}
                />
              </div>

              <div>
                <label
                  htmlFor="milestone-date"
                  className={`block text-sm font-semibold ${theme.headingText}`}
                >
                  {preset === 'Birthday'
                    ? 'Birthday (birth date or next birthday)'
                    : 'Date (original or upcoming)'}
                </label>
                <input
                  id="milestone-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={`mt-1.5 h-11 w-full rounded-lg border px-3.5 font-mono text-sm focus:outline-none tabular-nums ${theme.inputClass}`}
                />
              </div>
            </div>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={repeatsAnnually}
                onChange={(e) => setRepeatsAnnually(e.target.checked)}
                className="h-5 w-5 rounded border-slate-300 accent-teal-700"
              />
              <span className={`text-sm font-medium ${theme.bodyText}`}>
                {preset === 'Birthday'
                  ? 'Repeats annually (tracks countdown & age if birth year is entered)'
                  : 'Repeats annually (calculates next celebration and years together)'}
              </span>
            </label>

            <div>
              <label
                htmlFor="milestone-notes"
                className={`block text-sm font-semibold ${theme.headingText}`}
              >
                Notes &amp; gift ideas{' '}
                <span className={`font-normal ${theme.mutedText}`}>(optional)</span>
              </label>
              <textarea
                id="milestone-notes"
                rows={2}
                maxLength={280}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  preset === 'Birthday'
                    ? "e.g., Favorite cake flavor, wishlist hints, sizes, or restaurants she's mentioned..."
                    : 'e.g., Where we went, her favorite flowers, or gift ideas she mentioned...'
                }
                className={`mt-1.5 w-full rounded-lg border px-4 py-2.5 text-base focus:outline-none ${theme.inputClass}`}
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors ${theme.primaryBtn}`}
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>{editingId ? 'Save Changes' : 'Save Milestone'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
                className={`min-h-[44px] rounded-lg border px-4 py-2 text-sm font-medium ${theme.secondaryBtn}`}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      <EventPlannerCard
        logs={logs}
        settings={settings}
        summary={summary}
        lifeStage={lifeStage}
        connectionStyles={connectionStyles}
        preferencesProfile={preferencesProfile}
        initialDate={initialPlannerDate}
        onConsumeInitialDate={onConsumePlannerDate}
        onSaveAsMilestone={onSaveMilestone}
        onOpenFavoritesCheatsheet={onOpenFavoritesCheatsheet}
        vibe={vibe}
        theme={theme}
      />

      {enrichedMilestones.length === 0 ? (
        <section className={`rounded-xl border p-8 text-center ${theme.cardClass}`}>
          <CalendarHeart className={`mx-auto h-8 w-8 ${theme.accentText}`} aria-hidden="true" />
          <h2 className={`mt-3 font-display text-xl font-bold ${theme.headingText}`}>
            No Milestones Saved Yet
          </h2>
          <p className={`mx-auto mt-2 max-w-md text-base leading-relaxed ${theme.bodyText}`}>
            {lifeStage === 'postmenopause'
              ? 'Add her birthday, your anniversary, or upcoming celebrations to get countdown reminders and thoughtful date ideas.'
              : 'Add her birthday, your anniversary, or day you met to get countdown reminders and tailored date planning suggestions.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={openNewForm}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold ${theme.primaryBtn}`}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Your First Milestone</span>
            </button>
            {!isDemoActive && (
              <button
                type="button"
                onClick={onEnableDemo}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold ${theme.secondaryBtn}`}
              >
                <Database className={`h-4 w-4 ${theme.accentText}`} aria-hidden="true" />
                <span>Load Sample Data</span>
              </button>
            )}
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          {enrichedMilestones.map((item) => {
            const phaseVisual = getPhaseVisuals(vibe, item.predictedPhase);
            const countdownLabel =
              item.daysUntil === 0
                ? 'Today'
                : item.daysUntil === 1
                  ? '1 day remaining'
                  : item.daysUntil < 0
                    ? `${Math.abs(item.daysUntil)} days ago`
                    : `${item.daysUntil} days remaining`;

            return (
              <article
                key={item.milestone.id}
                className={`rounded-xl border p-5 sm:p-7 ${theme.cardClass}`}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h2 className={`font-display text-xl font-bold ${theme.headingText}`}>
                        {item.milestone.label}
                      </h2>
                      <span className={`font-mono text-sm font-bold tabular-nums ${theme.accentText}`}>
                        {countdownLabel}
                      </span>
                      {item.celebratingLabel !== 'Upcoming milestone' && (
                        <span className={`text-sm font-medium ${theme.mutedText}`}>
                          Celebrating {item.celebratingLabel}
                        </span>
                      )}
                    </div>

                    <p className={`mt-1 text-sm ${theme.mutedText} tabular-nums`}>
                      Next date: {formatReadableDate(item.nextOccurrenceDate)}
                      <span aria-hidden="true"> · </span>
                      Original date: {item.milestone.date}
                    </p>

                    <p className={`mt-2 text-sm font-semibold ${theme.bodyText}`}>
                      <span>{item.planningStatusLabel}</span>
                      <span aria-hidden="true"> · </span>
                      {lifeStage === 'standard' ? (
                        <span className={phaseVisual.textClass}>
                          {item.predictedPhase === 'Uncertain'
                            ? 'Cycle window pending calibration'
                            : `Predicted ${item.predictedPhase} Window`}
                          {item.predictedCycleDay !== null
                            ? ` (Est. Cycle Day ${item.predictedCycleDay})`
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
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onTogglePlanned(item.milestone.id, item.nextOccurrenceYear)
                      }
                      aria-pressed={item.isPlanned}
                      className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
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

                    <button
                      type="button"
                      onClick={() => openEditForm(item.milestone)}
                      aria-label={`Edit ${item.milestone.label}`}
                      className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium ${theme.secondaryBtn}`}
                    >
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteId !== item.milestone.id ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.milestone.id)}
                        aria-label={`Delete ${item.milestone.label}`}
                        className={`inline-flex min-h-[42px] items-center justify-center rounded-lg border px-3 py-2 text-sm font-medium ${theme.secondaryBtn}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteMilestone(item.milestone.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[42px] rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-800"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className={`min-h-[42px] rounded-lg border px-3 py-2 text-xs font-medium ${theme.secondaryBtn}`}
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {item.milestone.notes && (
                  <div className={`mt-4 border-t pt-4 ${theme.dividerClass}`}>
                    <p className={`text-sm font-semibold ${theme.mutedText}`}>
                      Saved details &amp; gift notes
                    </p>
                    <p className={`mt-1 text-base leading-relaxed ${theme.bodyText}`}>
                      {item.milestone.notes}
                    </p>
                  </div>
                )}

                <div className={`mt-5 rounded-lg border p-4 sm:p-5 ${theme.subCardClass}`}>
                  <h3 className={`text-base font-bold ${lifeStage === 'standard' ? phaseVisual.textClass : theme.accentText}`}>
                    {item.cycleTipTitle}
                  </h3>
                  {(item.styleMatchLabel || item.preferenceNote) && (
                    <p className={`mt-1 text-xs font-semibold ${theme.accentText}`}>
                      {item.styleMatchLabel}
                      {item.styleMatchLabel && item.preferenceNote ? ' · ' : ''}
                      {item.preferenceNote}
                    </p>
                  )}
                  <p className={`mt-1.5 text-[15px] leading-relaxed ${theme.bodyText}`}>
                    {item.cycleTipDetail}
                  </p>
                  <ul className={`mt-3 space-y-1.5 text-sm leading-relaxed ${theme.bodyText}`}>
                    {item.cycleTipIdeas.map((idea) => (
                      <li key={idea}>• {idea}</li>
                    ))}
                  </ul>
                  {lifeStage !== 'postmenopause' && (
                    <p className={`mt-3 text-xs ${theme.mutedText}`}>
                      {lifeStage === 'perimenopause'
                        ? 'Sleep and energy can shift unpredictably day to day—keep a relaxed backup plan handy.'
                        : 'Cycle timing is an estimate and can shift by a few days with stress, travel, or sleep—keep plans flexible.'}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
