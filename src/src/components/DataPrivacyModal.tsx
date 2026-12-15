import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Database,
  Download,
  FileSpreadsheet,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { LIFE_STAGE_OPTIONS } from '../data/options';
import type {
  AppVibe,
  ConnectionStylePreferences,
  CyclePhase,
  CycleSettings,
  DailyLog,
  FavoriteCategory,
  PartnerLifeStage,
  PartnerPreferencesProfile,
  PreferencePolarity,
  RelationshipMilestone,
  ReminderSettings,
} from '../types/cycle';
import { exportAsCSV, exportAsJSON } from '../utils/storage';
import type { VibeTheme } from '../utils/vibeTheme';
import { ConnectionStyleSelector } from './ConnectionStyleSelector';
import { HerFavoritesCheatsheet } from './HerFavoritesCheatsheet';
import { RemindersPanel } from './RemindersPanel';

export type SettingsModalTab = 'privacy' | 'reminders';

interface DataPrivacyModalProps {
  isOpen: boolean;
  initialTab?: SettingsModalTab;
  onClose: () => void;
  logs: DailyLog[];
  milestones: RelationshipMilestone[];
  settings: CycleSettings;
  reminderSettings: ReminderSettings;
  activeVibe: AppVibe;
  onSelectVibe: (vibe: AppVibe) => void;
  lifeStage: PartnerLifeStage;
  onSelectLifeStage: (stage: PartnerLifeStage) => void;
  connectionStyles: ConnectionStylePreferences;
  onUpdateConnectionStyles: (next: ConnectionStylePreferences) => void;
  preferencesProfile: PartnerPreferencesProfile;
  currentPhase: CyclePhase;
  onAddPreference: (
    polarity: PreferencePolarity,
    text: string,
    category?: FavoriteCategory
  ) => void;
  onRemovePreference: (id: string) => void;
  focusFavorites?: boolean;
  onConsumeFocusFavorites?: () => void;
  isDemoActive: boolean;
  onUpdateSettings: (next: CycleSettings) => void;
  onUpdateReminderSettings: (next: ReminderSettings) => void;
  onPreviewInAppNudge: () => void;
  onToggleDemo: () => void;
  onPreviewDemoStage: (stage: PartnerLifeStage) => void;
  onResetAll: () => void;
  theme: VibeTheme;
}

export function DataPrivacyModal({
  isOpen,
  initialTab = 'privacy',
  onClose,
  logs,
  milestones,
  settings,
  reminderSettings,
  activeVibe,
  onSelectVibe,
  lifeStage,
  onSelectLifeStage,
  connectionStyles,
  onUpdateConnectionStyles,
  preferencesProfile,
  currentPhase,
  onAddPreference,
  onRemovePreference,
  focusFavorites,
  onConsumeFocusFavorites,
  isDemoActive,
  onUpdateSettings,
  onUpdateReminderSettings,
  onPreviewInAppNudge,
  onToggleDemo,
  onPreviewDemoStage,
  onResetAll,
  theme,
}: DataPrivacyModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [activeTab, setActiveTab] = useState<SettingsModalTab>(initialTab);
  const [demoStagePreview, setDemoStagePreview] = useState<PartnerLifeStage>(lifeStage);
  const favoritesRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDemoStagePreview(lifeStage);
    }
  }, [isOpen, lifeStage]);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (isOpen && focusFavorites && activeTab === 'privacy') {
      const id = window.setTimeout(() => {
        favoritesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        onConsumeFocusFavorites?.();
      }, 60);
      return () => window.clearTimeout(id);
    }
  }, [isOpen, focusFavorites, activeTab, onConsumeFocusFavorites]);

  useEffect(() => {
    if (!isOpen) {
      setConfirmReset(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${
          activeTab === 'privacy' ? 'max-w-2xl' : 'max-w-lg'
        } max-h-[90vh] overflow-y-auto rounded-t-2xl border p-6 shadow-2xl sm:rounded-2xl ${theme.cardClass}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {activeTab === 'reminders' ? (
              <Bell className={`h-5 w-5 shrink-0 ${theme.accentText}`} aria-hidden="true" />
            ) : (
              <ShieldCheck className={`h-5 w-5 shrink-0 ${theme.accentText}`} aria-hidden="true" />
            )}
            <h2
              id="privacy-modal-title"
              className={`font-display text-xl font-bold ${theme.headingText}`}
            >
              {activeTab === 'reminders'
                ? 'Reminders & Alerts'
                : lifeStage === 'postmenopause'
                  ? 'Privacy, Settings & Data'
                  : 'Privacy, Cycle Settings & Data'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings modal"
            className={`flex h-10 w-10 items-center justify-center rounded-lg border ${theme.secondaryBtn}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Settings sections"
          className={`mt-4 grid grid-cols-2 gap-1.5 rounded-xl border p-1 ${theme.subCardClass}`}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'privacy'}
            onClick={() => setActiveTab('privacy')}
            className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'privacy'
                ? theme.activeChoice
                : `border-transparent bg-transparent ${theme.bodyText}`
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Privacy &amp; Data</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'reminders'}
            onClick={() => setActiveTab('reminders')}
            className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'reminders'
                ? theme.activeChoice
                : `border-transparent bg-transparent ${theme.bodyText}`
            }`}
          >
            <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Reminders &amp; Alerts</span>
          </button>
        </div>

        {activeTab === 'reminders' ? (
          <div className="mt-5">
            <RemindersPanel
              reminderSettings={reminderSettings}
              lifeStage={lifeStage}
              onUpdateReminderSettings={onUpdateReminderSettings}
              onPreviewInAppNudge={() => {
                onClose();
                onPreviewInAppNudge();
              }}
              theme={theme}
            />
          </div>
        ) : (
          <>
        <p className={`mt-4 text-base leading-relaxed ${theme.bodyText}`}>
          All observations and your chosen vibe stay privately in this browser&apos;s local storage unless you export a backup file. Nothing is sent to external servers.
        </p>

        <div className={`mt-6 border-t pt-5 space-y-3 ${theme.dividerClass}`}>
          <h3 className={`text-base font-semibold ${theme.headingText}`}>
            Partner Life Stage
          </h3>
          <div className="space-y-2">
            {LIFE_STAGE_OPTIONS.map((opt) => {
              const active = lifeStage === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectLifeStage(opt.id)}
                  aria-pressed={active}
                  className={`flex w-full flex-col items-start rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                    active ? theme.activeChoice : theme.inactiveChoice
                  }`}
                >
                  <span className="text-sm font-semibold">{opt.label}</span>
                  <span className={`mt-0.5 text-xs ${active ? 'opacity-90' : theme.mutedText}`}>
                    {opt.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className={`mt-6 border-t pt-5 ${theme.dividerClass}`}>
          <ConnectionStyleSelector
            connectionStyles={connectionStyles}
            onUpdateConnectionStyles={onUpdateConnectionStyles}
            theme={theme}
            variant="modal"
          />
        </div>

        <div ref={favoritesRef} className={`mt-6 border-t pt-5 ${theme.dividerClass}`}>
          <HerFavoritesCheatsheet
            preferencesProfile={preferencesProfile}
            currentPhase={currentPhase}
            lifeStage={lifeStage}
            onAddPreference={onAddPreference}
            onRemovePreference={onRemovePreference}
            theme={theme}
          />
        </div>

        <div className={`mt-6 border-t pt-5 space-y-3 ${theme.dividerClass}`}>
          <h3 className={`text-base font-semibold ${theme.headingText}`}>
            Aesthetic &amp; Vibe Mode
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'minimalist', label: 'Minimalist' },
                { id: 'tactical', label: 'Tactical' },
                { id: 'quest', label: 'Quest & XP' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectVibe(opt.id)}
                className={`min-h-[42px] rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                  activeVibe === opt.id ? theme.activeChoice : theme.inactiveChoice
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {lifeStage !== 'postmenopause' && (
          <div className={`mt-6 border-t pt-5 space-y-4 ${theme.dividerClass}`}>
            <h3 className={`text-base font-semibold ${theme.headingText}`}>
              {lifeStage === 'perimenopause'
                ? 'Optional Baseline Cycle Settings'
                : 'Baseline Cycle Assumptions'}
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="modal-avg-cycle"
                  className={`block text-sm font-medium ${theme.bodyText}`}
                >
                  Average cycle length (days)
                </label>
                <div className="mt-2 flex items-center gap-3">
                  <input
                    id="modal-avg-cycle"
                    type="range"
                    min={21}
                    max={40}
                    value={settings.averageCycleLength}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        averageCycleLength: Number(e.target.value),
                      })
                    }
                    className="h-2 w-full accent-teal-600"
                  />
                  <span className={`w-11 text-right font-mono text-sm font-semibold tabular-nums ${theme.headingText}`}>
                    {settings.averageCycleLength}d
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="modal-period-length"
                  className={`block text-sm font-medium ${theme.bodyText}`}
                >
                  Typical period length (days)
                </label>
                <div className="mt-2 flex items-center gap-3">
                  <input
                    id="modal-period-length"
                    type="range"
                    min={2}
                    max={8}
                    value={settings.typicalPeriodLength}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        typicalPeriodLength: Number(e.target.value),
                      })
                    }
                    className="h-2 w-full accent-teal-600"
                  />
                  <span className={`w-11 text-right font-mono text-sm font-semibold tabular-nums ${theme.headingText}`}>
                    {settings.typicalPeriodLength}d
                  </span>
                </div>
              </div>
            </div>

            <p className={`text-sm leading-relaxed ${theme.mutedText}`}>
              {lifeStage === 'perimenopause'
                ? 'In Perimenopause mode, symptom clusters, sleep disruption, and temperature shifts take priority over calendar day counts.'
                : 'Once two or more period start dates are logged, Rithm automatically learns from observed cycle intervals. Cycle timing still varies naturally.'}
            </p>
          </div>
        )}

        <div className={`mt-6 border-t pt-5 space-y-3 ${theme.dividerClass}`}>
          <div>
            <h3 className={`text-base font-semibold ${theme.headingText}`}>
              Sample Demo Data
            </h3>
            <p className={`mt-0.5 text-sm ${theme.mutedText}`}>
              {isDemoActive
                ? 'Preview any life stage with realistic sample check-ins and milestones, or exit to restore your personal log.'
                : 'Choose a life stage to preview realistic multi-slot observations, patterns, and milestones.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {LIFE_STAGE_OPTIONS.map((opt) => {
              const selected = demoStagePreview === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setDemoStagePreview(opt.id);
                    if (isDemoActive) {
                      onPreviewDemoStage(opt.id);
                    }
                  }}
                  className={`min-h-[38px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    selected ? theme.activeChoice : theme.inactiveChoice
                  }`}
                >
                  {opt.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (isDemoActive) {
                  onToggleDemo();
                } else {
                  onPreviewDemoStage(demoStagePreview);
                }
              }}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                isDemoActive ? theme.activeChoice : theme.secondaryBtn
              }`}
            >
              <Database className={`h-4 w-4 ${theme.accentText}`} aria-hidden="true" />
              <span>
                {isDemoActive
                  ? 'Exit Sample Data'
                  : `Load ${LIFE_STAGE_OPTIONS.find((s) => s.id === demoStagePreview)?.shortLabel ?? ''} Sample`}
              </span>
            </button>
          </div>
        </div>

        <div className={`mt-6 border-t pt-5 space-y-3 ${theme.dividerClass}`}>
          <div className="flex items-center justify-between">
            <h3 className={`text-base font-semibold ${theme.headingText}`}>
              Export Local Backup
            </h3>
            <span className={`font-mono text-sm font-medium tabular-nums ${theme.mutedText}`}>
              {logs.length} logs · {milestones.length} milestones
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              disabled={logs.length === 0 && milestones.length === 0}
              onClick={() =>
                exportAsJSON(
                  logs,
                  settings,
                  milestones,
                  lifeStage,
                  connectionStyles,
                  preferencesProfile
                )
              }
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${theme.secondaryBtn}`}
            >
              <Download className={`h-4 w-4 ${theme.accentText}`} aria-hidden="true" />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              disabled={logs.length === 0}
              onClick={() => exportAsCSV(logs)}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${theme.secondaryBtn}`}
            >
              <FileSpreadsheet className={`h-4 w-4 ${theme.accentText}`} aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className={`mt-6 border-t pt-5 ${theme.dividerClass}`}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className={`text-base font-semibold ${theme.headingText}`}>Reset All Data</h3>
              <p className={`text-sm ${theme.mutedText}`}>
                Permanently clears all saved logs and resets preferences in this browser.
              </p>
            </div>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-lg border border-rose-400 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-100 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                  }}
                  className="min-h-[42px] rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600 whitespace-nowrap"
                >
                  Confirm Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className={`min-h-[42px] rounded-lg border px-3.5 py-2 text-sm font-medium ${theme.secondaryBtn}`}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
          </>
        )}
      </div>
    </div>
  );
}
