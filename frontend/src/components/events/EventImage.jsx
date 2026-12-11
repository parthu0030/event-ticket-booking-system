import { useState } from 'react';
import { imageVariant } from '../../utils/events.js';
import CategoryIcon from './CategoryIcon.jsx';

// Shows the event photo, or a neutral placeholder with the category icon when the
// event has no image or the image fails to load, so the UI never shows a broken image.
export default function EventImage({ src, alt, category, width = 800, priority = false, className = '' }) {
  const [failedSrc, setFailedSrc] = useState(null);

  if (!src || failedSrc === src) {
    return (
      <div role="img" aria-label={alt} className={`flex items-center justify-center bg-subtle ${className}`}>
        <CategoryIcon category={category} aria-hidden="true" className="size-10 text-neutral-300" strokeWidth={1.25} />
      </div>
    );
  }

  return (
    <img
      src={imageVariant(src, width)}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={`bg-subtle object-cover ${className}`}
    />
  );
}
