import { useState } from 'react';
import { imageSrcSet, imageVariant } from '../../utils/events.js';
import CategoryIcon from './CategoryIcon.jsx';

// Shows the event photo, or a neutral placeholder with the category icon when the
// event has no image or the image fails to load, so the UI never shows a broken image.
// With `sizes` (the width the image is shown at), resizable photos get a srcset up to
// `width` pixels, so phones download smaller files. `priority` is for the image at the
// top of the page: it loads at once and first.
export default function EventImage({ src, alt, category, width = 800, sizes, priority = false, className = '' }) {
  const [failedSrc, setFailedSrc] = useState(null);

  if (!src || failedSrc === src) {
    return (
      <div
        {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })}
        className={`flex items-center justify-center bg-subtle ${className}`}
      >
        <CategoryIcon category={category} aria-hidden="true" className="size-10 text-neutral-300" strokeWidth={1.25} />
      </div>
    );
  }

  return (
    <img
      src={imageVariant(src, width)}
      srcSet={sizes ? imageSrcSet(src, width) : undefined}
      sizes={sizes}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={`bg-subtle object-cover ${className}`}
    />
  );
}
