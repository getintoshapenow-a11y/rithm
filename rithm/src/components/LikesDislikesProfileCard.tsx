import { useState } from 'react';
import { BookHeart, Heart, Plus, ShieldAlert, X } from 'lucide-react';
import type {
  CyclePhase,
  FavoriteCategory,
  PartnerLifeStage,
  PartnerPreferencesProfile,
  PreferencePolarity,
} from '../types/cycle';
import {
  getFavoriteCategoryMeta,
  resolveItemFavoriteCategory,
  resolvePreferencePhaseLabel,
} from '../utils/preferencesMatcher';
import type { VibeTheme } from '../utils/vibeTheme';

interface LikesDislikesProfileCardProps {
  preferencesProfile: PartnerPreferencesProfile;
  currentPhase: CyclePhase;
  lifeStage: PartnerLifeStage;
  onAddPreference: (
    polarity: PreferencePolarity,
    text: string,
    category?: FavoriteCategory
  ) => void;
  onRemovePreference: (id: string) => void;
  onOpenFavoritesCheatsheet?: () => void;
  theme: VibeTheme;
  variant?: 'sidebar' | 'modal';
}

export function LikesDislikesProfileCard({
  preferencesProfile,
  currentPhase,
  lifeStage,
  onAddPreference,
  onRemovePreference,
  onOpenFavoritesCheatsheet,
  theme,
  variant = 'sidebar',
}: LikesDislikesProfileCardProps) {
  const [likeDraft, setLikeDraft] = useState('');
  const [dislikeDraft, setDislikeDraft] = useState('');
  const [expanded, setExpanded] = useState(variant === 'modal');

  const activePhaseTag = resolvePreferencePhaseLabel(lifeStage, currentPhase);

  const likePillClass = theme.isDark
    ? 'border-emerald-700/80 bg-emerald-950/60 text-emerald-100'
    : 'border-emerald-300 bg-emerald-50 text-emerald-950';

  const likePhaseTextClass = theme.isDark
    ? 'text-emerald-300/90'
    : 'text-emerald-800/85';

  const dislikePillClass = theme.isDark
    ? 'border-amber-700/70 bg-rose-950/50 text-amber-100'
    : 'border-rose-300 bg-amber-50/90 text-rose-950';

  const dislikePhaseTextClass = theme.isDark
    ? 'text-amber-200/90'
    : 'text-rose-800/85';

  const handleAddLike = () => {
    const clean = likeDraft.trim();
    if (!clean) return;
    onAddPreference('like', clean);
    setLikeDraft('');
  };

  const handleAddDislike = () => {
    const clean = dislikeDraft.trim();
    if (!clean) return;
    onAddPreference('dislike', clean);
    setDislikeDraft('');
  };

  const totalCount =
    preferencesProfile.likes.length + preferencesProfile.dislikes.length;

  const displayedLikes = expanded
    ? preferencesProfile.likes
    : preferencesProfile.likes.slice(0, 6);
  const displayedDislikes = expanded
    ? preferencesProfile.dislikes
    : preferencesProfile.dislikes.slice(0, 5);
  const hasHiddenItems =
    !expanded &&
    (preferencesProfile.likes.length > 6 ||
      preferencesProfile.dislikes.length > 5);

  const wrapperClass =
    variant === 'sidebar'
      ? `rounded-xl border p-5 space-y-4 ${theme.cardClass}`
      : 'space-y-4';

  return (
    <section className={wrapperClass} aria-label="Her Likes and Dislikes memory">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className={`text-sm font-bold ${theme.headingText}`}>
            Her Favorites &amp; Dislikes
          </h3>
          <p className={`mt-0.5 text-xs leading-relaxed ${theme.mutedText}`}>
            Powers Check a Date, Milestones, daily tips, and love notes.
          </p>
        </div>
        <span className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${theme.mutedText}`}>
          {preferencesProfile.likes.length} / {preferencesProfile.dislikes.length}
        </span>
      </div>

      {onOpenFavoritesCheatsheet && (
        <button
          type="button"
          onClick={onOpenFavoritesCheatsheet}
          className={`inline-flex min-h-[40px] w-full items-center justify-between rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${theme.secondaryBtn}`}
        >
          <span className="inline-flex items-center gap-1.5">
            <BookHeart className={`h-3.5 w-3.5 ${theme.accentText}`} aria-hidden="true" />
            <span>Open &ldquo;Her Favorites&rdquo; Cheatsheet</span>
          </span>
          <span className={theme.mutedText}>5 categories</span>
        </button>
      )}

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${theme.isDark ? 'text-emerald-300' : 'text-emerald-800'}`}>
            <Heart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Saved Favorites</span>
          </span>
          <span className={`text-[11px] ${theme.mutedText}`}>
            New tags: {activePhaseTag === 'Uncertain' ? 'Baseline' : activePhaseTag}
          </span>
        </div>

        {displayedLikes.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {displayedLikes.map((item) => {
              const catMeta = getFavoriteCategoryMeta(
                resolveItemFavoriteCategory(item)
              );
              return (
                <span
                  key={item.id}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${likePillClass}`}
                >
                  <span>{item.text}</span>
                  <span className={`text-[11px] ${likePhaseTextClass}`}>
                    · {catMeta.shortLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemovePreference(item.id)}
                    aria-label={`Remove liked item ${item.text}`}
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              );
            })}
          </div>
        ) : (
          <p className={`text-xs ${theme.mutedText}`}>
            No likes saved yet—tag things like &ldquo;iced matcha&rdquo; or &ldquo;foot rub&rdquo;.
          </p>
        )}

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={likeDraft}
            maxLength={50}
            onChange={(e) => setLikeDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddLike();
              }
            }}
            placeholder="Add like (e.g., iced matcha)"
            aria-label="Add liked or helpful item to profile"
            className={`h-10 min-w-0 flex-1 rounded-lg border px-3 text-xs focus:outline-none ${theme.inputClass}`}
          />
          <button
            type="button"
            onClick={handleAddLike}
            className={`inline-flex h-10 shrink-0 items-center gap-1 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${theme.secondaryBtn}`}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
      </div>

      <div className={`border-t pt-3.5 space-y-2.5 ${theme.dividerClass}`}>
        <div className="flex items-center justify-between gap-2">
          <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${theme.isDark ? 'text-amber-300' : 'text-rose-800'}`}>
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Disliked / Avoid</span>
          </span>
        </div>

        {displayedDislikes.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {displayedDislikes.map((item) => (
              <span
                key={item.id}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${dislikePillClass}`}
              >
                <span>{item.text}</span>
                <span className={`text-[11px] ${dislikePhaseTextClass}`}>
                  · {item.loggedPhase === 'Uncertain' ? 'Baseline' : item.loggedPhase}
                </span>
                <button
                  type="button"
                  onClick={() => onRemovePreference(item.id)}
                  aria-label={`Remove disliked item ${item.text}`}
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className={`text-xs ${theme.mutedText}`}>
            No dislikes saved yet—tag things to avoid like &ldquo;loud restaurants&rdquo;.
          </p>
        )}

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={dislikeDraft}
            maxLength={50}
            onChange={(e) => setDislikeDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddDislike();
              }
            }}
            placeholder="Add avoid (e.g., loud restaurants)"
            aria-label="Add disliked or avoid item to profile"
            className={`h-10 min-w-0 flex-1 rounded-lg border px-3 text-xs focus:outline-none ${theme.inputClass}`}
          />
          <button
            type="button"
            onClick={handleAddDislike}
            className={`inline-flex h-10 shrink-0 items-center gap-1 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${theme.secondaryBtn}`}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {hasHiddenItems && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className={`text-xs font-semibold underline underline-offset-2 ${theme.accentText}`}
        >
          Show all {totalCount} saved preferences
        </button>
      )}
    </section>
  );
}
