import { CircleAlert, CircleCheck, Info } from 'lucide-react';

const TONES = {
  error: { icon: CircleAlert, classes: 'border-accent/30 bg-accent-soft text-ink', iconClass: 'text-accent' },
  success: { icon: CircleCheck, classes: 'border-emerald-200 bg-emerald-50 text-ink', iconClass: 'text-emerald-600' },
  info: { icon: Info, classes: 'border-line bg-subtle text-ink', iconClass: 'text-muted' },
};

export default function Alert({ tone = 'error', title, children, className = '' }) {
  const { icon: Icon, classes, iconClass } = TONES[tone];

  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex animate-message-in gap-3 rounded-lg border p-3.5 text-sm ${classes} ${className}`}>
      <Icon aria-hidden="true" className={`mt-0.5 size-4 shrink-0 ${iconClass}`} />
      <div className="min-w-0">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={title ? 'mt-0.5 text-muted' : ''}>{children}</div>}
      </div>
    </div>
  );
}
