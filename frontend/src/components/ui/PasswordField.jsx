import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import FieldMessage from './FieldMessage.jsx';
import { describedBy, fieldControl } from './fieldUtils.js';

export default function PasswordField({ id, label, error, hint, className = '', ...props }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={`h-11 pr-11 pl-3.5 ${fieldControl(error)}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-ink"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          <Icon aria-hidden="true" className="size-4" />
        </button>
      </div>
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}
