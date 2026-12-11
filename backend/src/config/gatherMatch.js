// Gather Match scoring: the one place to tune recommendations. It is a transparent,
// rule-based score, not machine learning. docs/gather-match.md explains every number.
//
// weights        Points for each component. Whole numbers that add up to 100, so a
//                score reads as "out of 100". validateScoringConfig() checks this.
// upcomingTiers  How much of the `upcoming` weight an event earns by how soon it starts:
//                the first tier it falls inside wins, and later events earn nothing.
// sectionSizes   How many events each section of the For You page shows.
// limit          The most recommendations one request returns.
export const DEFAULT_SCORING = Object.freeze({
  weights: Object.freeze({
    interest: 40, // the event's category is one of the user's interests
    city: 25, // the event is in the user's preferred city
    budget: 20, // the ticket price is inside the user's budget
    upcoming: 10, // the event is coming up soon
    availability: 5, // seats are still available
  }),
  upcomingTiers: Object.freeze([
    Object.freeze({ withinDays: 7, share: 1 }),
    Object.freeze({ withinDays: 14, share: 0.6 }),
    Object.freeze({ withinDays: 30, share: 0.3 }),
  ]),
  sectionSizes: Object.freeze({ bestMatches: 4, interests: 8, budget: 8, city: 8 }),
  limit: 50,
});
