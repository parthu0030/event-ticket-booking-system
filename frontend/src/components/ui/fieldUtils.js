const FIELD_BASE =
  'w-full rounded-lg border bg-white text-sm text-ink placeholder:text-neutral-500 transition-[border-color,box-shadow,background-color] focus:ring-2 focus:outline-none disabled:bg-subtle disabled:text-muted';

// Shared input styling. Exactly one set of border colours is applied, so the error
// state never competes with the default one. Callers add their own padding and height.
export function fieldControl(error = false) {
  return `${FIELD_BASE} ${
    error
      ? 'border-accent focus:border-accent focus:ring-accent/15'
      : 'border-line hover:border-neutral-400 focus:border-ink focus:ring-ink/10'
  }`;
}

// Points aria-describedby at the error (preferred) or hint rendered by <FieldMessage>.
export function describedBy(id, error, hint) {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}
