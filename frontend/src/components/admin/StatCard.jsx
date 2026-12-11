// `unavailable` marks a figure the API cannot provide: it shows the reason instead of a number.
export default function StatCard({ label, value, detail, unavailable = false }) {
  return (
    <div className={`rounded-xl border bg-white p-4 sm:p-5 ${unavailable ? 'border-dashed border-neutral-300' : 'border-line'}`}>
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${unavailable ? 'text-neutral-400' : ''}`}>
        {value}
      </p>
      {detail && <p className="mt-1 text-xs leading-relaxed text-muted">{detail}</p>}
    </div>
  );
}
