import { YardStore } from '../types';

export type StarLevel = 5 | 4 | 3 | 2 | 1;
export type RatingDistributionMap = Record<StarLevel, number>;

export interface StarDistributionRow {
  stars: StarLevel;
  count: number;
  percentage: number;
}

const STAR_LEVELS: StarLevel[] = [5, 4, 3, 2, 1];

/**
 * Derives a mathematically consistent 1-5 star count distribution from an
 * average rating and total rating count when explicit distribution counts
 * are not already provided.
 */
export function buildSyntheticDistribution(averageRating: number, totalCount: number): RatingDistributionMap {
  const safeTotal = Math.max(0, Math.round(totalCount));
  if (safeTotal === 0) {
    return { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  }

  const clampedAvg = Math.max(1, Math.min(5, averageRating || 5));
  if (safeTotal === 1) {
    const rounded = Math.max(1, Math.min(5, Math.round(clampedAvg))) as StarLevel;
    return {
      5: rounded === 5 ? 1 : 0,
      4: rounded === 4 ? 1 : 0,
      3: rounded === 3 ? 1 : 0,
      2: rounded === 2 ? 1 : 0,
      1: rounded === 1 ? 1 : 0,
    };
  }

  if (clampedAvg >= 4.98) {
    return { 5: safeTotal, 4: 0, 3: 0, 2: 0, 1: 0 };
  }

  // Target total star points
  const targetPoints = Math.round(clampedAvg * safeTotal);

  // Start with mostly 4 and 5 stars proportional to proximity to 5
  const dist: RatingDistributionMap = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  // Small realistic tail on 1-3 stars when average < 4.95
  if (safeTotal >= 20 && clampedAvg < 4.95) {
    dist[3] = Math.max(1, Math.round(safeTotal * 0.025));
    dist[2] = Math.max(0, Math.round(safeTotal * 0.006));
    dist[1] = Math.max(0, Math.round(safeTotal * 0.005));
  }

  const usedTailCount = dist[3] + dist[2] + dist[1];
  const remainingCount = Math.max(0, safeTotal - usedTailCount);
  const usedTailPoints = dist[3] * 3 + dist[2] * 2 + dist[1] * 1;
  const remainingPoints = targetPoints - usedTailPoints;

  // Solve c5 + c4 = remainingCount and 5*c5 + 4*c4 = remainingPoints => c5 = remainingPoints - 4*remainingCount
  const c5 = Math.max(0, Math.min(remainingCount, remainingPoints - 4 * remainingCount));
  const c4 = Math.max(0, remainingCount - c5);
  dist[5] = c5;
  dist[4] = c4;

  // If average is very low (< 4.0), shift down smoothly
  let currentPoints = dist[5] * 5 + dist[4] * 4 + dist[3] * 3 + dist[2] * 2 + dist[1];
  while (currentPoints > targetPoints && (dist[5] > 0 || dist[4] > 0 || dist[3] > 0 || dist[2] > 0)) {
    if (dist[4] > 0) {
      dist[4] -= 1;
      dist[3] += 1;
      currentPoints -= 1;
    } else if (dist[5] > 0) {
      dist[5] -= 1;
      dist[4] += 1;
      currentPoints -= 1;
    } else if (dist[3] > 0) {
      dist[3] -= 1;
      dist[2] += 1;
      currentPoints -= 1;
    } else if (dist[2] > 0) {
      dist[2] -= 1;
      dist[1] += 1;
      currentPoints -= 1;
    }
  }

  return dist;
}

/**
 * Returns normalized 5-to-1 star distribution rows with exact percentages summing cleanly.
 */
export function getStoreStarDistribution(store: YardStore): StarDistributionRow[] {
  const avg = typeof store.averageRating === 'number' ? store.averageRating : store.rating;
  const count = typeof store.ratingCount === 'number' ? store.ratingCount : store.reviewsCount;

  let counts: RatingDistributionMap;
  if (store.ratingDistribution) {
    const rawSum = STAR_LEVELS.reduce((sum, s) => sum + Math.max(0, Math.round(store.ratingDistribution?.[s] ?? 0)), 0);
    if (rawSum > 0 && Math.abs(rawSum - count) <= 1) {
      counts = {
        5: Math.max(0, Math.round(store.ratingDistribution[5] ?? 0)),
        4: Math.max(0, Math.round(store.ratingDistribution[4] ?? 0)),
        3: Math.max(0, Math.round(store.ratingDistribution[3] ?? 0)),
        2: Math.max(0, Math.round(store.ratingDistribution[2] ?? 0)),
        1: Math.max(0, Math.round(store.ratingDistribution[1] ?? 0)),
      };
    } else {
      counts = buildSyntheticDistribution(avg, count);
    }
  } else {
    counts = buildSyntheticDistribution(avg, count);
  }

  const total = STAR_LEVELS.reduce((sum, s) => sum + counts[s], 0);
  if (total === 0) {
    return STAR_LEVELS.map((stars) => ({ stars, count: 0, percentage: 0 }));
  }

  return STAR_LEVELS.map((stars) => ({
    stars,
    count: counts[stars],
    percentage: Math.round((counts[stars] / total) * 100),
  }));
}

/**
 * Updates a store's star distribution map when a user submits or changes their 1-5 rating.
 */
export function applyUserRatingToDistribution(
  store: YardStore,
  newRating: number,
  prevUserRating?: number
): RatingDistributionMap {
  const clampedNew = Math.max(1, Math.min(5, Math.round(newRating))) as StarLevel;
  const rows = getStoreStarDistribution(store);
  const next: RatingDistributionMap = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  rows.forEach((r) => {
    next[r.stars] = r.count;
  });

  if (typeof prevUserRating === 'number') {
    const clampedPrev = Math.max(1, Math.min(5, Math.round(prevUserRating))) as StarLevel;
    next[clampedPrev] = Math.max(0, next[clampedPrev] - 1);
  }
  next[clampedNew] = next[clampedNew] + 1;
  return next;
}
