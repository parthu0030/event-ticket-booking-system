const TONES = {
  neutral: 'bg-subtle text-ink',
  dark: 'bg-ink text-white',
  light: 'bg-white text-ink shadow-card',
  lightAccent: 'bg-white text-accent shadow-card',
  accent: 'bg-accent-soft text-accent',
  success: 'bg-emerald-50 text-emerald-700',
};

export default function Badge({ tone = 'neutral', className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
