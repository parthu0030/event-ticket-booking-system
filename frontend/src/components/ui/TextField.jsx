import FieldMessage from './FieldMessage.jsx';
import { describedBy, fieldControl } from './fieldUtils.js';

export default function TextField({ id, label, error, hint, className = '', inputClassName = '', ...props }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`h-11 px-3.5 ${fieldControl(error)} ${inputClassName}`}
        {...props}
      />
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}
