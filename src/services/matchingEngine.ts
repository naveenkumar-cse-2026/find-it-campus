import type {
  CampusLocation,
  Category,
  FoundItem,
  LostItem,
  PublicFoundItem,
} from '../types/database';

export type MatchableLostItem = LostItem & {
  category?: Category | null;
  location?: CampusLocation | null;
};

export type MatchableFoundItem = (PublicFoundItem | FoundItem) & {
  category?: Category | null;
  location?: CampusLocation | null;
};

export interface MatchBreakdown {
  category: number;
  itemName: number;
  color: number;
  descriptionKeywords: number;
  campusLocation: number;
  dateProximity: number;
}

export interface ComputedMatch {
  lostItem?: MatchableLostItem;
  foundItem?: MatchableFoundItem;
  score: number;
  characteristics: string[];
  breakdown: MatchBreakdown;
}

const STOPWORDS = new Set([
  'the',
  'a',
  'an',
  'in',
  'on',
  'at',
  'with',
  'my',
  'lost',
  'found',
  'is',
  'are',
  'was',
  'were',
  'it',
  'its',
  'this',
  'that',
  'these',
  'those',
  'of',
  'to',
  'for',
  'and',
  'or',
  'but',
  'from',
  'by',
  'has',
  'have',
  'had',
  'be',
  'been',
  'i',
  'me',
  'we',
  'you',
  'near',
  'around',
  'inside',
  'outside',
  'item',
  'please',
  'very',
  'some',
  'any',
  'there',
  'here',
]);

function normalizeText(value: string | null | undefined): string {
  if (!value) {
    return '';
  }
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(value: string | null | undefined, filterStopwords = false): string[] {
  const normalized = normalizeText(value);
  if (!normalized) {
    return [];
  }

  return normalized
    .split(' ')
    .filter((token) => token.length >= 2 && (!filterStopwords || !STOPWORDS.has(token)));
}

function scoreCategory(
  lost: MatchableLostItem,
  found: MatchableFoundItem
): { score: number; characteristic: string | null } {
  const exactIdMatch =
    Boolean(lost.category_id) &&
    Boolean(found.category_id) &&
    lost.category_id === found.category_id;

  const lostCatName = normalizeText(lost.category?.name);
  const foundCatName = normalizeText(found.category?.name);
  const nameMatch = Boolean(lostCatName) && Boolean(foundCatName) && lostCatName === foundCatName;

  if (exactIdMatch || nameMatch) {
    return { score: 25, characteristic: 'Exact Category' };
  }

  return { score: 0, characteristic: null };
}

function scoreItemName(
  lostName: string,
  foundName: string
): { score: number; characteristic: string | null } {
  const normLost = normalizeText(lostName);
  const normFound = normalizeText(foundName);

  if (!normLost || !normFound) {
    return { score: 0, characteristic: null };
  }

  if (normLost === normFound) {
    return { score: 25, characteristic: 'Matching Item Name' };
  }

  const lostTokens = new Set(tokenize(normLost));
  const foundTokens = new Set(tokenize(normFound));

  if (lostTokens.size === 0 || foundTokens.size === 0) {
    return { score: 0, characteristic: null };
  }

  let intersectionCount = 0;
  for (const token of lostTokens) {
    if (foundTokens.has(token)) {
      intersectionCount += 1;
    }
  }

  const unionCount = new Set([...lostTokens, ...foundTokens]).size;
  const jaccard = unionCount > 0 ? intersectionCount / unionCount : 0;
  const overlap = intersectionCount / Math.min(lostTokens.size, foundTokens.size);
  const isSubstring =
    (normLost.length >= 3 && normFound.includes(normLost)) ||
    (normFound.length >= 3 && normLost.includes(normFound));

  const combinedRatio = Math.max(jaccard, overlap * 0.85, isSubstring ? 0.72 : 0);
  const score = Math.min(25, Math.round(combinedRatio * 25));

  if (score <= 0) {
    return { score: 0, characteristic: null };
  }

  return {
    score,
    characteristic: score >= 20 ? 'Matching Item Name' : 'Similar Item Name',
  };
}

function scoreColor(
  lostColor: string | null | undefined,
  foundColor: string | null | undefined
): { score: number; characteristic: string | null } {
  const normLost = normalizeText(lostColor);
  const normFound = normalizeText(foundColor);

  if (!normLost || !normFound) {
    return { score: 0, characteristic: null };
  }

  if (normLost === normFound) {
    return { score: 15, characteristic: 'Matching Color' };
  }

  const lostTokens = tokenize(normLost);
  const foundTokens = new Set(tokenize(normFound));
  const hasSharedToken = lostTokens.some((token) => foundTokens.has(token));
  const isPartial =
    hasSharedToken || normLost.includes(normFound) || normFound.includes(normLost);

  if (isPartial) {
    return { score: 12, characteristic: 'Matching Color' };
  }

  return { score: 0, characteristic: null };
}

function scoreDescriptionKeywords(
  lostDescription: string,
  foundDescription: string
): { score: number; characteristic: string | null } {
  const lostKeywords = new Set(tokenize(lostDescription, true));
  const foundKeywords = new Set(tokenize(foundDescription, true));

  if (lostKeywords.size === 0 || foundKeywords.size === 0) {
    return { score: 0, characteristic: null };
  }

  let sharedCount = 0;
  for (const keyword of lostKeywords) {
    if (foundKeywords.has(keyword)) {
      sharedCount += 1;
    }
  }

  if (sharedCount === 0) {
    return { score: 0, characteristic: null };
  }

  const overlapRatio = sharedCount / Math.min(lostKeywords.size, foundKeywords.size);
  const score = Math.min(15, Math.max(1, Math.round(overlapRatio * 15)));

  return {
    score,
    characteristic: 'Shared Description Keywords',
  };
}

function scoreCampusLocation(
  lost: MatchableLostItem,
  found: MatchableFoundItem
): { score: number; characteristic: string | null } {
  if (lost.location_id && found.location_id && lost.location_id === found.location_id) {
    return { score: 10, characteristic: 'Same Campus Location' };
  }

  const lostZone = normalizeText(lost.location?.zone);
  const foundZone = normalizeText(found.location?.zone);

  if (lostZone && foundZone && lostZone === foundZone) {
    return { score: 5, characteristic: 'Same Campus Zone' };
  }

  return { score: 0, characteristic: null };
}

function parseUtcDayTimestamp(dateStr: string): number | null {
  const datePartMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (datePartMatch) {
    const year = Number(datePartMatch[1]);
    const month = Number(datePartMatch[2]) - 1;
    const day = Number(datePartMatch[3]);
    return Date.UTC(year, month, day);
  }

  const parsed = Date.parse(dateStr);
  if (Number.isNaN(parsed)) {
    return null;
  }

  const date = new Date(parsed);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function scoreDateProximity(
  lastSeenDate: string,
  foundDate: string
): { score: number; characteristic: string | null } {
  const lostTs = parseUtcDayTimestamp(lastSeenDate);
  const foundTs = parseUtcDayTimestamp(foundDate);

  if (lostTs === null || foundTs === null) {
    return { score: 0, characteristic: null };
  }

  const diffDays = Math.round(Math.abs(lostTs - foundTs) / (1000 * 60 * 60 * 24));

  let score = 0;
  if (diffDays <= 1) {
    score = 10;
  } else if (diffDays <= 3) {
    score = 8;
  } else if (diffDays <= 7) {
    score = 5;
  } else if (diffDays <= 14) {
    score = 2;
  }

  if (score === 0) {
    return { score: 0, characteristic: null };
  }

  const characteristic =
    diffDays === 0
      ? 'Reported Same Day'
      : diffDays === 1
        ? 'Within 1 Day'
        : `Within ${diffDays} Days`;

  return { score, characteristic };
}

/**
 * Computes a transparent weighted match score (0-100) between a lost item
 * and a found item using only public item attributes.
 */
export function computeMatchScore(
  lost: MatchableLostItem,
  found: MatchableFoundItem
): ComputedMatch {
  const categoryResult = scoreCategory(lost, found);
  const itemNameResult = scoreItemName(lost.item_name, found.item_name);
  const colorResult = scoreColor(lost.item_color, found.item_color);
  const descriptionResult = scoreDescriptionKeywords(lost.description, found.description);
  const locationResult = scoreCampusLocation(lost, found);
  const dateResult = scoreDateProximity(lost.last_seen_date, found.found_date);

  const breakdown: MatchBreakdown = {
    category: categoryResult.score,
    itemName: itemNameResult.score,
    color: colorResult.score,
    descriptionKeywords: descriptionResult.score,
    campusLocation: locationResult.score,
    dateProximity: dateResult.score,
  };

  const totalScore = Math.min(
    100,
    Math.max(
      0,
      breakdown.category +
        breakdown.itemName +
        breakdown.color +
        breakdown.descriptionKeywords +
        breakdown.campusLocation +
        breakdown.dateProximity
    )
  );

  const characteristics = [
    categoryResult.characteristic,
    itemNameResult.characteristic,
    colorResult.characteristic,
    descriptionResult.characteristic,
    locationResult.characteristic,
    dateResult.characteristic,
  ].filter((value): value is string => Boolean(value));

  return {
    lostItem: lost,
    foundItem: found,
    score: totalScore,
    characteristics,
    breakdown,
  };
}

/**
 * Finds and ranks candidate found items for a given lost item.
 */
export function findMatchesForLostItem(
  lost: MatchableLostItem,
  foundItems: Array<MatchableFoundItem>,
  minScore = 25
): ComputedMatch[] {
  return foundItems
    .map((found) => computeMatchScore(lost, found))
    .filter((match) => match.score >= minScore)
    .sort((a, b) => b.score - a.score);
}

/**
 * Finds and ranks candidate lost items for a given found item.
 */
export function findMatchesForFoundItem(
  found: MatchableFoundItem,
  lostItems: MatchableLostItem[],
  minScore = 25
): ComputedMatch[] {
  return lostItems
    .map((lost) => computeMatchScore(lost, found))
    .filter((match) => match.score >= minScore)
    .sort((a, b) => b.score - a.score);
}
