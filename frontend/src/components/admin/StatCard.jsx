import useCountUp from '../../hooks/useCountUp.js';

const formatCount = (value) => value.toLocaleString('en-IN');

// A whole-number figure that counts up when the card appears. The exact figure is what
// assistive technology reads; the moving number is hidden from it.
function CountUp({ value }) {
  const shown = useCountUp(value);
  return (
    <>
      <span aria-hidden="true">{formatCount(shown)}</span>
      <span className="sr-only">{formatCount(value)}</span>
    </>
  );
}

// `count` is a whole number shown with a count-up; `value` is shown as given.
// `unavailable` marks a figure the API cannot provide: it shows the reason instead of a number.
export default function StatCard({ label, value, count, detail, unavailable = false }) {
  return (
    <div
      className={`rounded-xl border bg-white p-4 transition-[border-color,box-shadow] hover:shadow-card sm:p-5 ${
        unavailable ? 'border-dashed border-neutral-300' : 'border-line hover:border-neutral-300'
      }`}
    >
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${unavailable ? 'text-muted' : ''}`}>
        {typeof count === 'number' ? <CountUp value={count} /> : value}
      </p>
      {detail && <p className="mt-1 text-xs leading-relaxed text-muted">{detail}</p>}
    </div>
  );
}
