import type {
  ConnectionStyleId,
  ConnectionStylePreferences,
  CyclePhase,
  FavoriteCategory,
  PartnerLifeStage,
  PartnerPreferenceItem,
  PartnerPreferencesProfile,
} from '../types/cycle';

export const EMPTY_PREFERENCES_PROFILE: PartnerPreferencesProfile = {
  likes: [],
  dislikes: [],
};

export interface FavoriteCategoryMeta {
  id: FavoriteCategory;
  label: string;
  shortLabel: string;
  placeholder: string;
  helperText: string;
}

export const FAVORITE_CATEGORIES: FavoriteCategoryMeta[] = [
  {
    id: 'foods',
    label: 'Favorite Foods & Takeout',
    shortLabel: 'Foods',
    placeholder: 'e.g., spicy tuna sushi, Thai curry, sourdough toast',
    helperText: 'Comfort meals, takeout orders, and cravings',
  },
  {
    id: 'drinks',
    label: 'Favorite Drinks',
    shortLabel: 'Drinks',
    placeholder: 'e.g., iced matcha, flat white, Sauvignon Blanc, peppermint tea',
    helperText: 'Morning coffee, teas, and evening pours',
  },
  {
    id: 'restaurants',
    label: 'Favorite Restaurants & Cafés',
    shortLabel: 'Spots',
    placeholder: 'e.g., quiet corner trattoria, favorite brunch spot',
    helperText: 'Go-to tables, patios, bakeries, and cafés',
  },
  {
    id: 'activities',
    label: 'Favorite Activities & Dates',
    shortLabel: 'Dates',
    placeholder: 'e.g., sunset walk, bookstore browsing, movie night, massages',
    helperText: 'Outings, shared rituals, and low-key ways to unwind',
  },
  {
    id: 'treats',
    label: 'Small Treats & Gift Ideas',
    shortLabel: 'Treats',
    placeholder: 'e.g., fresh peonies, scented candles, cozy socks',
    helperText: 'Flowers, thoughtful tokens, and birthday wish hints',
  },
];

export function getFavoriteCategoryMeta(
  category: FavoriteCategory
): FavoriteCategoryMeta {
  return (
    FAVORITE_CATEGORIES.find((item) => item.id === category) ??
    FAVORITE_CATEGORIES[0]
  );
}

export function inferFavoriteCategory(text: string): FavoriteCategory {
  const lower = text.toLowerCase();

  if (
    /matcha|coffee|espresso|latte|flat white|cappuccino|tea|wine|sauvignon|pinot|champagne|cocktail|spritz|juice|smoothie|water|boba|drink/.test(
      lower
    )
  ) {
    return 'drinks';
  }
  if (
    /restaurant|café|cafe|bistro|trattoria|osteria|bakery|brunch spot|patio|diner|bar|tavern|pizzeria|booth|coffee bar/.test(
      lower
    )
  ) {
    return 'restaurants';
  }
  if (
    /peon|flower|bouquet|candle|sock|robe|blanket|lotion|bath|book|earring|jewelry|pastry|chocolate|cake|gift|mug|perfume|steamer|heating pad/.test(
      lower
    )
  ) {
    return 'treats';
  }
  if (
    /walk|stroll|hike|massage|rub|movie|bookstore|museum|concert|picnic|drive|bedtime|bath|cuddle|board game|yoga|garden|park|beach|trip|date/.test(
      lower
    )
  ) {
    return 'activities';
  }
  if (
    /sushi|thai|curry|pizza|pasta|ramen|taco|salad|soup|toast|sourdough|breakfast|sandwich|burger|dumpling|poke|takeout|dinner|mezze|yogurt|ice cream|food|snack/.test(
      lower
    )
  ) {
    return 'foods';
  }
  return 'treats';
}

export function resolveItemFavoriteCategory(
  item: PartnerPreferenceItem
): FavoriteCategory {
  return item.category ?? inferFavoriteCategory(item.text);
}

export function getLikesByCategory(
  profile: PartnerPreferencesProfile,
  category: FavoriteCategory
): PartnerPreferenceItem[] {
  return profile.likes.filter(
    (item) => resolveItemFavoriteCategory(item) === category
  );
}

export function pickByCategories(
  profile: PartnerPreferencesProfile,
  categories: FavoriteCategory[],
  maxPerCategory = 2
): Record<FavoriteCategory, string[]> {
  const result: Record<FavoriteCategory, string[]> = {
    foods: [],
    drinks: [],
    restaurants: [],
    activities: [],
    treats: [],
  };

  for (const cat of categories) {
    result[cat] = getLikesByCategory(profile, cat)
      .slice(0, maxPerCategory)
      .map((item) => item.text);
  }
  return result;
}

const STYLE_KEYWORDS: Record<ConnectionStyleId, string[]> = {
  words: [
    'note',
    'letter',
    'text',
    'word',
    'compliment',
    'advice',
    'vent',
    'talk',
    'listen',
    'reassur',
  ],
  acts: [
    'dinner',
    'chore',
    'errand',
    'bedtime',
    'sleep',
    'cool',
    'fan',
    'blanket',
    'breakfast',
    'kitchen',
    'clean',
    'morning',
    'water',
    'takeout',
    'curry',
    'sushi',
  ],
  time: [
    'walk',
    'movie',
    'quiet',
    'restaurant',
    'trattoria',
    'osteria',
    'bistro',
    'café',
    'cafe',
    'dinner',
    'crowd',
    'phone',
    'date',
    'evening',
    'stroll',
    'bookstore',
    'brunch',
  ],
  touch: [
    'rub',
    'massage',
    'hug',
    'hand',
    'foot',
    'shoulder',
    'back',
    'cuddle',
    'touch',
    'heat',
  ],
  gifts: [
    'matcha',
    'chocolate',
    'flower',
    'peon',
    'cake',
    'pastry',
    'snack',
    'treat',
    'gift',
    'tea',
    'coffee',
    'robe',
    'candle',
    'sock',
    'wine',
  ],
};

function matchesStyleKeywords(text: string, style: ConnectionStyleId): boolean {
  const lower = text.toLowerCase();
  return STYLE_KEYWORDS[style].some((kw) => lower.includes(kw));
}

export function resolvePreferencePhaseLabel(
  lifeStage: PartnerLifeStage,
  phase: CyclePhase
): CyclePhase | 'Wellness' {
  if (lifeStage === 'postmenopause') return 'Wellness';
  if (lifeStage === 'perimenopause' && phase === 'Uncertain') return 'Wellness';
  return phase;
}

export function upsertPreferencesFromEntry(
  profile: PartnerPreferencesProfile,
  params: {
    likes: string[];
    dislikes: string[];
    likeCategories?: Record<string, FavoriteCategory>;
    phase: CyclePhase;
    lifeStage: PartnerLifeStage;
    dateStr: string;
  }
): PartnerPreferencesProfile {
  const loggedPhase = resolvePreferencePhaseLabel(params.lifeStage, params.phase);
  const nowIso = new Date().toISOString();

  const nextLikes = [...profile.likes];
  const existingLikeIndex = new Map<string, number>();
  nextLikes.forEach((item, idx) => {
    existingLikeIndex.set(item.text.trim().toLowerCase(), idx);
  });

  for (const raw of params.likes) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    const explicitCategory =
      params.likeCategories?.[key] ?? params.likeCategories?.[clean];
    const resolvedCategory = explicitCategory ?? inferFavoriteCategory(clean);

    const existingIdx = existingLikeIndex.get(key);
    if (existingIdx === undefined) {
      existingLikeIndex.set(key, nextLikes.length);
      nextLikes.unshift({
        id: `like-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        text: clean,
        polarity: 'like',
        category: resolvedCategory,
        loggedPhase,
        loggedDate: params.dateStr,
        createdAt: nowIso,
      });
      // Re-index after unshift
      nextLikes.forEach((item, idx) => {
        existingLikeIndex.set(item.text.trim().toLowerCase(), idx);
      });
    } else if (explicitCategory) {
      nextLikes[existingIdx] = {
        ...nextLikes[existingIdx],
        category: explicitCategory,
      };
    }
  }

  const nextDislikes = [...profile.dislikes];
  const existingDislikeKeys = new Set(
    nextDislikes.map((item) => item.text.trim().toLowerCase())
  );

  for (const raw of params.dislikes) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!existingDislikeKeys.has(key)) {
      existingDislikeKeys.add(key);
      nextDislikes.unshift({
        id: `dislike-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        text: clean,
        polarity: 'dislike',
        loggedPhase,
        loggedDate: params.dateStr,
        createdAt: nowIso,
      });
    }
  }

  return {
    likes: nextLikes,
    dislikes: nextDislikes,
  };
}

export function addSinglePreferenceItem(
  profile: PartnerPreferencesProfile,
  params: {
    text: string;
    polarity: 'like' | 'dislike';
    category?: FavoriteCategory;
    phase: CyclePhase;
    lifeStage: PartnerLifeStage;
    dateStr: string;
  }
): PartnerPreferencesProfile {
  const clean = params.text.trim();
  const likeCategories =
    params.polarity === 'like' && params.category && clean
      ? { [clean.toLowerCase()]: params.category }
      : undefined;

  return upsertPreferencesFromEntry(profile, {
    likes: params.polarity === 'like' ? [clean] : [],
    dislikes: params.polarity === 'dislike' ? [clean] : [],
    likeCategories,
    phase: params.phase,
    lifeStage: params.lifeStage,
    dateStr: params.dateStr,
  });
}

export function setPreferenceItemCategory(
  profile: PartnerPreferencesProfile,
  id: string,
  category: FavoriteCategory
): PartnerPreferencesProfile {
  return {
    ...profile,
    likes: profile.likes.map((item) =>
      item.id === id ? { ...item, category } : item
    ),
  };
}

export function removePreferenceItem(
  profile: PartnerPreferencesProfile,
  id: string
): PartnerPreferencesProfile {
  return {
    likes: profile.likes.filter((item) => item.id !== id),
    dislikes: profile.dislikes.filter((item) => item.id !== id),
  };
}

export function pickContextualPreferences(
  profile: PartnerPreferencesProfile,
  params: {
    phase: CyclePhase;
    lifeStage: PartnerLifeStage;
    connectionStyles: ConnectionStylePreferences;
    todayLikes?: string[];
    todayDislikes?: string[];
    preferredCategories?: FavoriteCategory[];
    maxLikes?: number;
    maxDislikes?: number;
  }
): {
  matchedLikes: PartnerPreferenceItem[];
  matchedDislikes: PartnerPreferenceItem[];
  hasPhaseMatch: boolean;
} {
  const {
    phase,
    lifeStage,
    connectionStyles,
    todayLikes = [],
    todayDislikes = [],
    preferredCategories = [],
    maxLikes = 2,
    maxDislikes = 2,
  } = params;

  const mergeWithToday = (
    items: PartnerPreferenceItem[],
    todayRaw: string[],
    polarity: 'like' | 'dislike'
  ): PartnerPreferenceItem[] => {
    const merged = [...items];
    const seen = new Set(merged.map((i) => i.text.trim().toLowerCase()));
    const currentPhase = resolvePreferencePhaseLabel(lifeStage, phase);
    for (const raw of todayRaw) {
      const clean = raw.trim();
      if (!clean) continue;
      if (!seen.has(clean.toLowerCase())) {
        seen.add(clean.toLowerCase());
        merged.unshift({
          id: `today-${polarity}-${clean.toLowerCase()}`,
          text: clean,
          polarity,
          category:
            polarity === 'like' ? inferFavoriteCategory(clean) : undefined,
          loggedPhase: currentPhase,
          loggedDate: '',
          createdAt: '',
        });
      }
    }
    return merged;
  };

  const scoreItem = (item: PartnerPreferenceItem): number => {
    let score = 0;
    if (
      lifeStage === 'standard' &&
      phase !== 'Uncertain' &&
      item.loggedPhase === phase
    ) {
      score += 4;
    }
    if (
      item.polarity === 'like' &&
      preferredCategories.length > 0 &&
      preferredCategories.includes(resolveItemFavoriteCategory(item))
    ) {
      score += 3;
    }
    if (matchesStyleKeywords(item.text, connectionStyles.primary)) {
      score += 3;
    }
    if (
      connectionStyles.secondary &&
      matchesStyleKeywords(item.text, connectionStyles.secondary)
    ) {
      score += 1;
    }
    return score;
  };

  const allLikes = mergeWithToday(profile.likes, todayLikes, 'like');
  const allDislikes = mergeWithToday(profile.dislikes, todayDislikes, 'dislike');

  const rankedLikes = [...allLikes]
    .sort((a, b) => scoreItem(b) - scoreItem(a))
    .slice(0, maxLikes);
  const rankedDislikes = [...allDislikes]
    .sort((a, b) => scoreItem(b) - scoreItem(a))
    .slice(0, maxDislikes);

  const hasPhaseMatch =
    lifeStage === 'standard' &&
    phase !== 'Uncertain' &&
    [...rankedLikes, ...rankedDislikes].some(
      (item) => item.loggedPhase === phase
    );

  return {
    matchedLikes: rankedLikes,
    matchedDislikes: rankedDislikes,
    hasPhaseMatch,
  };
}

export function formatListNaturally(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

export function buildPersonalizedScript(params: {
  baseScript: string;
  styleId: ConnectionStyleId;
  matchedLikes: PartnerPreferenceItem[];
  matchedDislikes: PartnerPreferenceItem[];
  tone?: 'energized' | 'supportive';
}): string {
  const {
    baseScript,
    styleId,
    matchedLikes,
    matchedDislikes,
    tone = 'supportive',
  } = params;
  if (matchedLikes.length === 0 && matchedDislikes.length === 0) {
    return baseScript;
  }

  const primaryLike = matchedLikes[0]?.text;
  const secondaryLike = matchedLikes[1]?.text;
  const primaryDislike = matchedDislikes[0]?.text;

  if (tone === 'energized' && primaryLike) {
    const likePhrase = secondaryLike
      ? `${primaryLike} and ${secondaryLike}`
      : primaryLike;
    switch (styleId) {
      case 'gifts':
        return `“You’re bringing such warm, bright energy today—picked up ${likePhrase} so we can turn tonight into a mini celebration!”`;
      case 'acts':
        return `“Already cleared our evening chores and lined up ${likePhrase}—ready for a fun, effortless date night?”`;
      case 'touch':
        return `“Love how upbeat you are today—come give me a real hug and let’s go enjoy ${likePhrase} together!”`;
      case 'time':
        return `“Since we’ve both got great energy today, let’s ditch the phones and turn tonight into a fun adventure with ${likePhrase}!”`;
      case 'words':
      default:
        return `“Seeing you so lighthearted today made my whole day—want to celebrate with ${likePhrase} tonight?”`;
    }
  }

  if (primaryLike && primaryDislike) {
    switch (styleId) {
      case 'gifts':
        return `“I grabbed ${primaryLike} for you and kept tonight calm—no ${primaryDislike}, zero rush.”`;
      case 'acts':
        return `“I handled tonight’s setup with ${primaryLike} and kept things away from ${primaryDislike} so you can actually unwind.”`;
      case 'touch':
        return `“No ${primaryDislike} tonight—would ${primaryLike} or a gentle, unhurried rub sound good right now?”`;
      case 'time':
        return `“Let’s skip ${primaryDislike} tonight and just enjoy ${primaryLike} together with zero pressure.”`;
      case 'words':
      default:
        return `“On your team tonight—I skipped ${primaryDislike} and lined up ${primaryLike} because you deserve an easy evening.”`;
    }
  }

  if (primaryLike) {
    const likePhrase = secondaryLike
      ? `${primaryLike} and ${secondaryLike}`
      : primaryLike;
    switch (styleId) {
      case 'gifts':
        return `“Picked up ${likePhrase} on my way back—wanted to treat you today.”`;
      case 'acts':
        return `“Already took care of things tonight so we can lean into ${likePhrase} without any rush.”`;
      case 'touch':
        return `“Come unwind with me—would ${likePhrase} feel good right now?”`;
      case 'time':
        return `“Phones away tonight—want to share ${likePhrase} together and take it easy?”`;
      case 'words':
      default:
        return `“Thinking of you today—already planning around ${likePhrase} so tonight feels good for you.”`;
    }
  }

  return `“Keeping tonight super easy and skipping ${primaryDislike}—${baseScript.replace(/^[“"]|[”"]$/g, '')}”`;
}

export function buildMilestonePreferenceIdeas(params: {
  profile: PartnerPreferencesProfile;
  isBirthday: boolean;
  phase: CyclePhase;
  lifeStage: PartnerLifeStage;
  connectionStyles: ConnectionStylePreferences;
}): {
  idea: string | null;
  preferenceNote?: string;
} {
  const { profile, isBirthday, phase, lifeStage, connectionStyles } = params;
  const byCat = pickByCategories(
    profile,
    ['restaurants', 'activities', 'treats', 'foods', 'drinks'],
    2
  );
  const { matchedLikes, matchedDislikes } = pickContextualPreferences(profile, {
    phase,
    lifeStage,
    connectionStyles,
    preferredCategories: ['restaurants', 'treats', 'activities'],
    maxLikes: 2,
    maxDislikes: 2,
  });

  const lowKeyWindow =
    lifeStage === 'perimenopause' ||
    (lifeStage === 'standard' &&
      (phase === 'Late Luteal' || phase === 'Menstrual'));

  const spotItem = byCat.restaurants[0];
  const activityItem = byCat.activities[0];
  const treatItem = byCat.treats[0];
  const foodItem = byCat.foods[0];
  const drinkItem = byCat.drinks[0];

  const hasAnyFavs =
    Boolean(spotItem || activityItem || treatItem || foodItem || drinkItem) ||
    matchedLikes.length > 0;

  if (!hasAnyFavs && matchedDislikes.length === 0) {
    return { idea: null };
  }

  const dislikesList = formatListNaturally(matchedDislikes.map((d) => d.text));
  const eventWord = isBirthday ? 'birthday' : 'celebration';

  const specificParts: string[] = [];
  if (lowKeyWindow) {
    if (foodItem) specificParts.push(`order ${foodItem}`);
    else if (spotItem) specificParts.push(`quiet table or takeout from ${spotItem}`);
    if (activityItem) specificParts.push(`unwind with ${activityItem}`);
    if (treatItem) specificParts.push(`wrap ${treatItem}`);
    if (drinkItem && specificParts.length < 3) specificParts.push(`pour ${drinkItem}`);
  } else {
    if (spotItem) specificParts.push(`book ${spotItem}`);
    if (activityItem) specificParts.push(`pair it with ${activityItem}`);
    if (treatItem) specificParts.push(`include ${treatItem}`);
    if (drinkItem && specificParts.length < 3) specificParts.push(`start with ${drinkItem}`);
    if (foodItem && specificParts.length < 3) specificParts.push(`enjoy ${foodItem}`);
  }

  const fallbackLikesList = formatListNaturally(matchedLikes.map((l) => l.text));
  const highlightedPlan =
    specificParts.length > 0
      ? formatListNaturally(specificParts.slice(0, 3))
      : fallbackLikesList;

  let idea = '';
  if (highlightedPlan && dislikesList) {
    idea = `Her Favorites Cheatsheet: Build the ${eventWord} around ${highlightedPlan}—and steer clear of ${dislikesList}.`;
  } else if (highlightedPlan) {
    idea = `Her Favorites Cheatsheet: Build the ${eventWord} around ${highlightedPlan} from her saved favorites.`;
  } else {
    idea = `Avoid guardrail: Make sure the ${eventWord} steers clear of ${dislikesList}.`;
  }

  const noteTokens = [spotItem, activityItem, treatItem, foodItem, drinkItem].filter(
    (v): v is string => Boolean(v)
  );
  const noteParts: string[] = [];
  if (noteTokens.length > 0) {
    noteParts.push(`Favorites: ${formatListNaturally(noteTokens.slice(0, 3))}`);
  } else if (fallbackLikesList) {
    noteParts.push(`Likes: ${fallbackLikesList}`);
  }
  if (dislikesList) noteParts.push(`Avoid: ${dislikesList}`);

  return {
    idea,
    preferenceNote: noteParts.join(' · '),
  };
}
