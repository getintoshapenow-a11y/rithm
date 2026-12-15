import { useState } from 'react';
import {
  Coffee,
  Compass,
  Gift,
  MapPin,
  Plus,
  ShieldAlert,
  Utensils,
  X,
} from 'lucide-react';
import type {
  CyclePhase,
  FavoriteCategory,
  PartnerLifeStage,
  PartnerPreferencesProfile,
  PreferencePolarity,
} from '../types/cycle';
import {
  FAVORITE_CATEGORIES,
  getLikesByCategory,
  resolvePreferencePhaseLabel,
} from '../utils/preferencesMatcher';
import type { VibeTheme } from '../utils/vibeTheme';

interface HerFavoritesCheatsheetProps {
  preferencesProfile: PartnerPreferencesProfile;
  currentPhase: CyclePhase;
  lifeStage: PartnerLifeStage;
  onAddPreference: (
    polarity: PreferencePolarity,
    text: string,
    category?: FavoriteCategory
  ) => void;
  onRemovePreference: (id: string) => void;
  theme: VibeTheme;
}

function getCategoryIcon(category: FavoriteCategory) {
  switch (category) {
    case 'foods':
      return Utensils;
    case 'drinks':
      return Coffee;
    case 'restaurants':
      return MapPin;
    case 'activities':
      return Compass;
    case 'treats':
    default:
      return Gift;
  }
}

export function HerFavoritesCheatsheet({
  preferencesProfile,
  currentPhase,
  lifeStage,
  onAddPreference,
  onRemovePreference,
  theme,
}: HerFavoritesCheatsheetProps) {
  const [drafts, setDrafts] = useState<Record<FavoriteCategory, string>>({
    foods: '',
    drinks: '',
    restaurants: '',
    activities: '',
    treats: '',
  });
  const [avoidDraft, setAvoidDraft] = useState('');

  const activePhaseTag = resolvePreferencePhaseLabel(lifeStage, currentPhase);

  const favChipClass = theme.isDark
    ? 'border-emerald-700/80 bg-emerald-950/60 text-emerald-100'
    : 'border-emerald-300 bg-emerald-50 text-emerald-950';

  const avoidChipClass = theme.isDark
    ? 'border-amber-700/70 bg-rose-950/50 text-amber-100'
    : 'border-rose-300 bg-amber-50/90 text-rose-950';

  const handleAddCategoryItem = (category: FavoriteCategory) => {
    const clean = drafts[category].trim();
    if (!clean) return;
    onAddPreference('like', clean, category);
    setDrafts((prev) => ({ ...prev, [category]: '' }));
  };

  const handleAddAvoid = () => {
    const clean = avoidDraft.trim();
    if (!clean) return;
    onAddPreference('dislike', clean);
    setAvoidDraft('');
  };

  return (
    <section className="space-y-4" aria-label="Her Favorites Cheatsheet">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className={`text-base font-bold ${theme.headingText}`}>
            &ldquo;Her Favorites&rdquo; Cheatsheet
          </h3>
          <p className={`mt-0.5 text-sm leading-relaxed ${theme.mutedText}`}>
            Save her go-to foods, drinks, spots, dates, and small treats so Check a Date, Milestones, daily tips, and love notes get hyper-specific.
          </p>
        </div>
        <span className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${theme.mutedText}`}>
          {preferencesProfile.likes.length} favorites · {preferencesProfile.dislikes.length} avoid
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {FAVORITE_CATEGORIES.map((cat) => {
          const Icon = getCategoryIcon(cat.id);
          const items = getLikesByCategory(preferencesProfile, cat.id);
          const draft = drafts[cat.id];

          return (
            <div
              key={cat.id}
              className={`rounded-xl border p-3.5 space-y-2.5 ${theme.subCardClass} ${
                cat.id === 'treats' ? 'sm:col-span-2' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p
                    className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                      theme.isDark ? 'text-emerald-300' : 'text-emerald-900'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{cat.label}</span>
                  </p>
                  <p className={`text-[11px] ${theme.mutedText}`}>{cat.helperText}</p>
                </div>
                <span className={`font-mono text-xs font-semibold tabular-nums ${theme.mutedText}`}>
                  {items.length}
                </span>
              </div>

              {items.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {items.map((item) => (
                    <span
                      key={item.id}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${favChipClass}`}
                    >
                      <span>{item.text}</span>
                      <button
                        type="button"
                        onClick={() => onRemovePreference(item.id)}
                        aria-label={`Remove ${item.text} from ${cat.label}`}
                        className="inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className={`text-xs ${theme.mutedText}`}>
                  None added yet ({cat.placeholder})
                </p>
              )}

              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={draft}
                  maxLength={55}
                  onChange={(e) =>
                    setDrafts((prev) => ({ ...prev, [cat.id]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCategoryItem(cat.id);
                    }
                  }}
                  placeholder={cat.placeholder}
                  aria-label={`Add item to ${cat.label}`}
                  className={`h-9 min-w-0 flex-1 rounded-lg border px-2.5 text-xs focus:outline-none ${theme.inputClass}`}
                />
                <button
                  type="button"
                  onClick={() => handleAddCategoryItem(cat.id)}
                  className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${theme.secondaryBtn}`}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Dislikes / Things to Avoid Guardrail */}
      <div className={`rounded-xl border p-4 space-y-2.5 ${theme.subCardClass}`}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <p
              className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                theme.isDark ? 'text-amber-300' : 'text-rose-800'
              }`}
            >
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Things to Avoid (Dislikes Guardrail)</span>
            </p>
            <p className={`text-xs ${theme.mutedText}`}>
              Rithm explicitly steers clear of these in Date-Night plans, Milestones, and scripts · New tags:{' '}
              {activePhaseTag === 'Uncertain' ? 'Baseline' : activePhaseTag}
            </p>
          </div>
          <span className={`font-mono text-xs font-semibold tabular-nums ${theme.mutedText}`}>
            {preferencesProfile.dislikes.length}
          </span>
        </div>

        {preferencesProfile.dislikes.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {preferencesProfile.dislikes.map((item) => (
              <span
                key={item.id}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${avoidChipClass}`}
              >
                <span>{item.text}</span>
                <span className="text-[11px] opacity-80">
                  · {item.loggedPhase === 'Uncertain' ? 'Baseline' : item.loggedPhase}
                </span>
                <button
                  type="button"
                  onClick={() => onRemovePreference(item.id)}
                  aria-label={`Remove ${item.text} from Things to Avoid`}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className={`text-xs ${theme.mutedText}`}>
            No avoid items saved yet—tag things like &ldquo;loud restaurants&rdquo; or &ldquo;unsolicited advice&rdquo;.
          </p>
        )}

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={avoidDraft}
            maxLength={55}
            onChange={(e) => setAvoidDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddAvoid();
              }
            }}
            placeholder="Add thing to avoid (e.g., loud restaurants, bright lights)"
            aria-label="Add item to Things to Avoid"
            className={`h-9 min-w-0 flex-1 rounded-lg border px-2.5 text-xs focus:outline-none ${theme.inputClass}`}
          />
          <button
            type="button"
            onClick={handleAddAvoid}
            className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${theme.secondaryBtn}`}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </section>
  );
}
