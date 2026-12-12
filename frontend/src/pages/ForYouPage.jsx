import { CalendarX2, ChevronDown, Pencil, SearchX } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import EventCard from '../components/events/EventCard.jsx';
import EventGrid from '../components/events/EventGrid.jsx';
import SectionHeader from '../components/events/SectionHeader.jsx';
import Container from '../components/layout/Container.jsx';
import MatchCollage from '../components/match/MatchCollage.jsx';
import PreferenceSummary from '../components/match/PreferenceSummary.jsx';
import PreferencesForm from '../components/match/PreferencesForm.jsx';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import ScrollRail from '../components/ui/ScrollRail.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import useAsync from '../hooks/useAsync.js';
import useAuth from '../hooks/useAuth.js';
import usePageMeta from '../hooks/usePageMeta.js';
import * as eventService from '../services/eventService.js';
import { loginRedirectState } from '../utils/authRedirect.js';
import { CATEGORIES } from '../utils/categories.js';
import { getErrorMessage } from '../utils/errors.js';
import { buildMatchSections } from '../utils/gatherMatch.js';

const COMING_UP_LIMIT = 8;
// About 1.2 cards on phones, then 2, 3 and 4 per screen.
const RAIL_ITEM =
  'w-[82%] shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] md:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-4.5rem)/4)]';
const CARD_GRID = 'grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4';

// What each scoring component means. The points themselves come from the API response.
const COMPONENTS = [
  ['interest', 'Interest', 'The event’s category is one of your interests'],
  ['city', 'City', 'It happens in your preferred city'],
  ['budget', 'Budget', 'The ticket price is within your budget'],
  ['upcoming', 'Coming up', 'It starts soon: the sooner, the more points'],
  ['availability', 'Availability', 'Seats are still available'],
];

const categoryPhoto = (name) => {
  const category = CATEGORIES.find((entry) => entry.name === name);
  return category && { src: category.image, category: name };
};
const DEFAULT_PHOTOS = ['Music', 'Art & Culture', 'Food & Lifestyle'].map(categoryPhoto);

// Photos of the top recommendations, topped up with category covers (the user's interests first).
function heroPhotos(data) {
  if (!data) return DEFAULT_PHOTOS;
  const fromEvents = data.recommendations
    .filter((item) => item.event.imageUrl)
    .map((item) => ({ src: item.event.imageUrl, category: item.event.category }));
  const fromCategories = data.preferences.interests.map(categoryPhoto).filter(Boolean);
  return [...fromEvents, ...fromCategories, ...DEFAULT_PHOTOS].slice(0, 3);
}

function MatchHero({ photos, children }) {
  return (
    <section aria-labelledby="for-you-title" className="border-b border-line">
      <Container className="grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-16 lg:py-16">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-[0.14em] text-accent uppercase">Gather Match</p>
          <h1 id="for-you-title" className="mt-3 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            Events that match your vibe.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Discover experiences based on what you love, where you want to go and what you want to spend.
          </p>
          {children}
        </div>
        <MatchCollage photos={photos} className="lg:h-[26rem]" />
      </Container>
    </section>
  );
}

const STEPS = [
  ['Tell us what you love', 'Pick interests, a preferred city and a budget. Every part is optional and can be changed any time.'],
  ['We rank real events', 'Upcoming events on Gather get a transparent score out of 100. Past and sold-out events are never suggested.'],
  ['See why each one fits', 'Every recommendation says why it matches, such as your interest, your city or your budget.'],
];

function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works">
      <SectionHeader id="how-it-works" title="How Gather Match works" description="Simple rules, no guesswork." />
      <ol className="grid gap-4 sm:grid-cols-3 sm:gap-6">
        {STEPS.map(([title, text], index) => (
          <li key={title} className="rounded-2xl border border-line bg-white p-6">
            <span className="text-sm font-semibold text-accent">0{index + 1}</span>
            <h3 className="mt-3 text-base font-semibold">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ScoringNote({ scoring }) {
  return (
    <details className="group rounded-2xl border border-line bg-white">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl p-5 text-sm font-semibold sm:p-6 [&::-webkit-details-marker]:hidden">
        How match scores work
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-4 px-5 pb-6 text-sm leading-relaxed text-muted sm:px-6">
        <p>
          Each score is out of {scoring.maxScore}. It adds up these points, using only the event’s own details and the
          preferences you saved:
        </p>
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {COMPONENTS.map(([key, label, text]) => (
            <div key={key} className="rounded-xl bg-subtle p-4">
              <dt className="flex items-baseline justify-between gap-2 font-medium text-ink">
                {label}
                <span className="text-accent">{scoring.weights[key]} pts</span>
              </dt>
              <dd className="mt-1 text-xs">{text}</dd>
            </div>
          ))}
        </dl>
        <p>
          It is a simple, rule-based score, not a prediction of how much you will enjoy an event. Gather does not use
          ratings, popularity or your browsing to calculate it.
        </p>
      </div>
    </details>
  );
}

const toMatch = (item, maxScore) => ({ score: item.score, maxScore, reasons: item.reasons });

function MatchSection({ section, maxScore }) {
  const id = `match-${section.key}`;

  if (section.status === 'empty') {
    return (
      <section aria-labelledby={id}>
        <SectionHeader id={id} title={section.title} description={section.description} />
        <EmptyState icon={SearchX} headingLevel={3} title="Nothing to show yet" description={section.emptyMessage} className="py-10" />
      </section>
    );
  }

  const isGrid = section.key === 'bestMatches';
  const cards = section.items.map((item) => (
    <EventCard
      key={item.event.id}
      event={item.event}
      variant="explore"
      match={toMatch(item, maxScore)}
      reveal={isGrid}
      className={isGrid ? '' : RAIL_ITEM}
    />
  ));

  if (!isGrid) {
    return (
      <ScrollRail id={id} title={section.title} description={section.description}>
        {cards}
      </ScrollRail>
    );
  }
  return (
    <section aria-labelledby={id}>
      <SectionHeader id={id} title={section.title} description={section.description} />
      <div className={CARD_GRID}>{cards}</div>
    </section>
  );
}

// No preferences yet: upcoming bookable events, soonest first, without scores.
function ComingUp({ items }) {
  return (
    <section aria-labelledby="coming-up">
      <SectionHeader
        id="coming-up"
        title="Coming up next"
        description="Soonest first. Add interests, a city or a budget to see how well each one matches you."
      />
      {items.length === 0 ? (
        <EmptyState
          icon={CalendarX2}
          headingLevel={3}
          title="No upcoming events yet"
          description="New events will appear here as soon as they are published."
        />
      ) : (
        <div className={CARD_GRID}>
          {items.slice(0, COMING_UP_LIMIT).map((item) => (
            <EventCard key={item.event.id} event={item.event} variant="explore" reveal />
          ))}
        </div>
      )}
    </section>
  );
}

function GuestView() {
  const location = useLocation();
  const returnHere = loginRedirectState(location);

  return (
    <>
      <MatchHero photos={DEFAULT_PHOTOS}>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button to="/login" state={returnHere} size="lg" rounded="xl">
            Log in to see your matches
          </Button>
          <Button to="/register" state={returnHere} variant="secondary" size="lg" rounded="xl">
            Create an account
          </Button>
        </div>
      </MatchHero>
      <Container className="py-12 sm:py-16">
        <HowItWorks />
      </Container>
    </>
  );
}

function PersonalizedView() {
  const location = useLocation();
  const navigate = useNavigate();
  const welcome = location.state?.welcome === true;
  const { data, error, isLoading, reload, setData } = useAsync(() => eventService.getRecommendations(), []);
  const [editing, setEditing] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const editorHeadingRef = useRef(null);

  const preferences = data?.preferences;
  // Opens by itself for someone who has never saved preferences, until they skip it.
  const showEditor = Boolean(data) && (editing || (!preferences.saved && !skipped));
  const sections = useMemo(() => (data ? buildMatchSections(data) : []), [data]);
  const photos = useMemo(() => heroPhotos(data), [data]);

  // Opening the editor from the "Edit preferences" button moves focus (and the view) to it.
  useEffect(() => {
    if (editing) editorHeadingRef.current?.focus();
  }, [editing]);

  function closeEditor() {
    setEditing(false);
    setSkipped(true);
    // The onboarding greeting is for the first visit only.
    if (welcome) navigate(location.pathname, { replace: true, state: null });
  }

  function handleSaved(saved) {
    setData((current) => current && { ...current, preferences: saved });
    closeEditor();
    reload();
  }

  let results;
  if (error && !data) {
    results = <ErrorState title="We couldn’t load your matches" error={error} onRetry={reload} />;
  } else if (!data) {
    results = (
      <output className="block">
        <span className="sr-only">Loading your matches</span>
        <EventGrid events={[]} isLoading skeletonCount={4} />
      </output>
    );
  } else if (data.personalized) {
    results = sections.map((section) => <MatchSection key={section.key} section={section} maxScore={data.scoring.maxScore} />);
  } else {
    results = <ComingUp items={data.recommendations} />;
  }

  return (
    <>
      <MatchHero photos={photos}>
        {data && preferences.saved && !showEditor && (
          <div className="mt-7 animate-rise space-y-4">
            <PreferenceSummary preferences={preferences} />
            <Button variant="secondary" onClick={() => setEditing(true)}>
              <Pencil aria-hidden="true" className="size-4" />
              Edit preferences
            </Button>
          </div>
        )}
        {data && !preferences.saved && !showEditor && (
          <Button onClick={() => setEditing(true)} size="lg" rounded="xl" className="mt-7">
            Personalise Gather
          </Button>
        )}
      </MatchHero>

      <Container className="space-y-14 py-10 sm:space-y-16 sm:py-14">
        {showEditor && (
          <section aria-labelledby="preferences-title" className="animate-fade-up rounded-3xl border border-line bg-white p-5 sm:p-8">
            <h2 ref={editorHeadingRef} id="preferences-title" tabIndex={-1} className="text-2xl font-semibold tracking-tight focus:outline-none">
              {welcome && !preferences.saved ? 'Welcome to Gather. What are you into?' : 'Your preferences'}
            </h2>
            <p className="mt-1.5 mb-7 max-w-2xl text-sm leading-relaxed text-muted">
              Choose what you would like to see more of. It is all optional: skip it and Gather works as usual, or come
              back to it from here or your profile at any time.
            </p>
            <PreferencesForm
              preferences={preferences}
              onSaved={handleSaved}
              onCancel={closeEditor}
              cancelLabel={preferences.saved ? 'Cancel' : 'Skip for now'}
            />
          </section>
        )}

        {error && data && (
          <Alert title="We couldn’t refresh your matches">
            {getErrorMessage(error)}{' '}
            <button type="button" onClick={reload} className="font-medium text-ink underline underline-offset-2">
              Try again
            </button>
          </Alert>
        )}

        <div aria-busy={isLoading || undefined} className={`space-y-14 transition-opacity sm:space-y-16 ${isLoading && data ? 'opacity-60' : ''}`}>
          {results}
        </div>

        {data && <ScoringNote scoring={data.scoring} />}
      </Container>
    </>
  );
}

// Gather Match. Signed-out visitors see what it is and how to start; signed-in users get
// recommendations ranked by the API from their saved preferences.
export default function ForYouPage() {
  usePageMeta({
    title: 'For You',
    description: 'Gather Match ranks upcoming events by your interests, preferred city and budget.',
    noindex: true,
  });
  const { status, isAuthenticated } = useAuth();

  if (status === 'loading') return <Spinner label="Checking your session" />;
  return isAuthenticated ? <PersonalizedView /> : <GuestView />;
}
