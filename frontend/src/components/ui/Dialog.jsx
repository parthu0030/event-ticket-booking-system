import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';

// Built on the native <dialog> element, which provides focus trapping, Escape to
// close and an inert background. `variant="sheet"` slides up from the bottom on
// small screens (used for mobile filters); `variant="drawer"` is a full-height panel
// on the left (the admin menu on small screens).
export default function Dialog({ open, onClose, title, description, children, size = 'md', variant = 'center' }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (open && !dialog.open) {
      dialog.showModal();
      // showModal() focuses the first focusable control (the close button); prefer a
      // field the content marks with data-autofocus.
      dialog.querySelector('[data-autofocus]')?.focus();
    }
    if (!open && dialog.open) dialog.close();

    if (!open) return undefined;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [open]);

  // Tailwind's reset sets margin: 0, which removes the browser's own centring of modal dialogs.
  const width = variant === 'drawer' ? '' : { sm: 'sm:max-w-sm', md: 'sm:max-w-md', lg: 'sm:max-w-lg' }[size];
  const placement = {
    sheet: 'max-h-[90dvh] mx-0 mb-0 mt-auto w-full max-w-none rounded-t-2xl sm:m-auto sm:w-[calc(100%-2rem)] sm:rounded-2xl',
    drawer: 'm-0 h-dvh max-h-dvh w-[min(18rem,calc(100%-3rem))] max-w-none rounded-r-2xl',
    center: 'max-h-[90dvh] m-auto w-[calc(100%-2rem)] rounded-2xl',
  }[variant];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        // Escape: let the owner decide, so a busy dialog can stay open.
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // A click on the element itself (not its content) is a click on the backdrop.
        if (event.target === dialogRef.current) onClose();
      }}
      className={`border border-line bg-white p-0 text-ink shadow-raised ${placement} ${width}`}
    >
      {open && (
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id={titleId} className="text-lg font-semibold tracking-tight">
                {title}
              </h2>
              {description && <p className="mt-1 text-sm text-muted">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="-mt-1.5 -mr-1.5 rounded-lg p-2 text-muted hover:bg-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ink"
              aria-label="Close"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          <div className="mt-5">{children}</div>
        </div>
      )}
    </dialog>
  );
}
