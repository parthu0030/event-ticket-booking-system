export default function FieldMessage({ id, error, hint }) {
  if (error) {
    return (
      <p key={error} id={`${id}-error`} className="mt-1.5 animate-message-in text-sm text-accent">
        {error}
      </p>
    );
  }
  if (hint) {
    return (
      <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
        {hint}
      </p>
    );
  }
  return null;
}

