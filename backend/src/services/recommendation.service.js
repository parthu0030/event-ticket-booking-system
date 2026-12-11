import { prisma } from '../config/database.js';
import { DEFAULT_SCORING } from '../config/gatherMatch.js';
import { recommendEvents, validateScoringConfig } from '../utils/gatherMatch.js';
import { getPreferences } from './preference.service.js';

// Checked once at startup, so a mistuned config stops the server instead of skewing scores.
const SCORING = validateScoringConfig(DEFAULT_SCORING);

// Gather Match for the signed-in user: their saved preferences applied to the events in
// the database right now. Only bookable events are loaded (not started, seats left); the
// engine applies the same rules again, so it is safe on any list it is given.
export async function getRecommendations(userId) {
  const now = new Date();
  const [preferences, events] = await Promise.all([
    getPreferences(userId),
    prisma.event.findMany({
      where: { date: { gt: now }, availableSeats: { gt: 0 } },
      orderBy: { date: 'asc' },
    }),
  ]);

  const { personalized, recommendations, sections } = recommendEvents(events, preferences, { now, config: SCORING });

  return {
    personalized,
    preferences,
    scoring: { maxScore: 100, weights: { ...SCORING.weights } },
    recommendations,
    sections,
  };
}
