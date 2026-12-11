import { ChevronDown } from 'lucide-react';
import FieldMessage from './FieldMessage.jsx';
import { describedBy, fieldControl } from './fieldUtils.js';

export default function SelectField({ id, label, error, hint, className = '', children, ...props }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={`h-11 appearance-none pr-10 pl-3.5 ${fieldControl(error)}`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted"
        />
      </div>
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}
