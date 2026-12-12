import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { DURATION, EASE_IN_QUART, prefersReducedMotion } from '../../utils/motion.js';

// How each variant leaves: the reverse of its opening animation in index.css.
function closingFrames(variant) {
  const phone = !window.matchMedia?.('(min-width: 40rem)').matches;
  if (variant === 'drawer') return [{ transform: 'none' }, { transform: 'translateX(-100%)' }];
  if (variant === 'sheet' && phone) return [{ transform: 'none' }, { transform: 'translateY(100%)' }];
  return [
    { opacity: 1, transform: 'none' },
    { opacity: 0, transform: 'translateY(8px) scale(0.98)' },
  ];
}

// Built on the native <dialog> element, which provides focus trapping, Escape to
// close and an inert background. `variant="sheet"` slides up from the bottom on
// small screens (used for mobile filters); `variant="drawer"` is a full-height panel
// on the left (the admin menu on small screens). Opening is animated in index.css;
// closing is animated here, because a closed <dialog> disappears at once.
export default function Dialog({ open, onClose, title, description, children, size = 'md', variant = 'center' }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  // 'open', 'closing' (the closing animation is playing) or 'closed'.
  const [phase, setPhase] = useState(open ? 'open' : 'closed');
  if (open && phase !== 'open') setPhase('open');
  if (!open && phase === 'open') setPhase('closing');

  // Owners usually clear the data a dialog shows as they close it (a booking becomes null),
  // so the content last shown while open stays on screen during the closing animation.
  // Kept in state, adjusted while rendering, so it never lags a render behind.
  const [lastContent, setLastContent] = useState(null);
  const current = { title, description, children };
  const changed =
    lastContent?.title !== title || lastContent?.description !== description || lastContent?.children !== children;
  if (open && changed) setLastContent(current);
  if (phase === 'closed' && lastContent) setLastContent(null);
  const content = open ? current : phase === 'closing' ? lastContent : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (phase === 'open' && !dialog.open) {
      dialog.showModal();
      // showModal() focuses the first focusable control (the close button); prefer a
      // field the content marks with data-autofocus.
      dialog.querySelector('[data-autofocus]')?.focus();
    }
    if (phase !== 'closing') return undefined;

    if (!dialog.open || typeof dialog.animate !== 'function' || prefersReducedMotion()) {
      if (dialog.open) dialog.close();
      setPhase('closed');
      return undefined;
    }
    const options = { duration: DURATION.fast, easing: EASE_IN_QUART, fill: 'forwards' };
    const animations = [dialog.animate(closingFrames(variant), options)];
    try {
      animations.push(dialog.animate([{ opacity: 1 }, { opacity: 0 }], { ...options, pseudoElement: '::backdrop' }));
    } catch {
      // Older browsers cannot animate ::backdrop; it then disappears with the dialog.
    }
    animations[0].onfinish = () => {
      dialog.close();
      setPhase('closed');
    };
    // Reopened before the animation ended, or the animation is done: drop its effect.
    return () => {
      animations[0].onfinish = null;
      animations.forEach((animation) => animation.cancel());
    };
  }, [phase, variant]);

  // The page behind does not scroll while the dialog is on screen.
  const onScreen = phase !== 'closed';
  useEffect(() => {
    if (!onScreen) return undefined;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [onScreen]);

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
      data-variant={variant}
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
      {content && (
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id={titleId} className="text-lg font-semibold tracking-tight">
                {content.title}
              </h2>
              {content.description && <p className="mt-1 text-sm text-muted">{content.description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="-mt-1.5 -mr-1.5 rounded-lg p-2 text-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ink"
              aria-label="Close"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          <div className="mt-5">{content.children}</div>
        </div>
      )}
    </dialog>
  );
}
