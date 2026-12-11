import { prisma } from '../config/database.js';
import { EVENT_CATEGORIES } from '../validators/event.validator.js';

// Gather Match preferences. Every function takes the id of the signed-in user (from the
// session, never from the request), so a user can only ever read or change their own.

// What the API returns. `saved` says whether a profile row exists; a user who never saved
// preferences, or reset them, gets the empty defaults with saved: false.
function toPreferences(row) {
  if (!row) {
    return {
      interests: [],
      preferredCity: null,
      minBudgetInPaise: null,
      maxBudgetInPaise: null,
      onlyWithinBudget: false,
      saved: false,
      updatedAt: null,
    };
  }

  return {
    // Only categories that still exist, in case the category list ever changes.
    interests: Array.isArray(row.interests) ? row.interests.filter((name) => EVENT_CATEGORIES.includes(name)) : [],
    preferredCity: row.preferredCity,
    minBudgetInPaise: row.minBudgetInPaise,
    maxBudgetInPaise: row.maxBudgetInPaise,
    onlyWithinBudget: row.onlyWithinBudget,
    saved: true,
    updatedAt: row.updatedAt,
  };
}

export async function getPreferences(userId) {
  const row = await prisma.userPreference.findUnique({ where: { userId } });
  return toPreferences(row);
}

// `preferences` is the validated body: every field present, with null for "not set".
// One upsert keyed on the unique userId, so a user never has two profiles.
export async function savePreferences(userId, preferences) {
  const row = await prisma.userPreference.upsert({
    where: { userId },
    create: { userId, ...preferences },
    update: preferences,
  });
  return toPreferences(row);
}

// Deletes the profile. Resetting when nothing is saved is not an error.
export async function resetPreferences(userId) {
  await prisma.userPreference.deleteMany({ where: { userId } });
  return toPreferences(null);
}
