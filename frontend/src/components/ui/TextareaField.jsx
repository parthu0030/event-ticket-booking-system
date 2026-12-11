import FieldMessage from './FieldMessage.jsx';
import { describedBy, fieldControl } from './fieldUtils.js';

export default function TextareaField({ id, label, error, hint, className = '', ...props }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`min-h-32 px-3.5 py-3 leading-relaxed ${fieldControl(error)}`}
        {...props}
      />
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}
