import { ArrowRight } from 'lucide-react';
import { CATEGORIES } from '../../utils/categories.js';
import Button from '../ui/Button.jsx';
import MatchCollage from './MatchCollage.jsx';

// The category cover photos already used by "Browse by category".
const PHOTOS = ['Music', 'Art & Culture', 'Food & Lifestyle'].map((name) => {
  const category = CATEGORIES.find((entry) => entry.name === name);
  return { src: category.image, category: name };
});

// Homepage entry point to Gather Match (/for-you).
export default function MatchPromo() {
  return (
    <section
      aria-labelledby="gather-match-promo"
      className="grid items-center gap-8 overflow-hidden rounded-3xl border border-line bg-white p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-14"
    >
      <div>
        <p className="text-xs font-semibold tracking-[0.14em] text-accent uppercase">Gather Match</p>
        <h2 id="gather-match-promo" className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Find events made for your interests.
        </h2>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-muted">
          Tell Gather what you love, where you want to go and what you want to spend. Upcoming events are ranked
          for you, and each one says why it made the list.
        </p>
        <Button to="/for-you" size="lg" rounded="xl" className="mt-6">
          Open Gather Match
          <ArrowRight aria-hidden="true" className="size-4" />
        </Button>
      </div>
      <MatchCollage photos={PHOTOS} className="lg:h-80" />
    </section>
  );
}
