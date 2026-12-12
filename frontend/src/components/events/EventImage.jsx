import { useState } from 'react';
import { imageSrcSet, imageVariant } from '../../utils/events.js';
import CategoryIcon from './CategoryIcon.jsx';

// Shows the event photo, or a neutral placeholder with the category icon when the
// event has no image or the image fails to load, so the UI never shows a broken image.
// With `sizes` (the width the image is shown at), resizable photos get a srcset up to
// `width` pixels, so phones download smaller files. `priority` is for the image at the
// top of the page: it loads at once and first.
// Other photos fade in once they have loaded, instead of painting in line by line.
// The photo owns its transition (opacity, scale, filter), so callers add only the change,
// such as group-hover:scale-[1.04], never a transition-* class of their own.
export default function EventImage({ src, alt, category, width = 800, sizes, priority = false, className = '' }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const [loadedSrc, setLoadedSrc] = useState(null);
  const faded = !priority && loadedSrc !== src;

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
      onLoad={() => setLoadedSrc(src)}
      // A cached photo can finish loading before React listens for it.
      ref={(image) => {
        if (image?.complete && image.naturalWidth > 0) setLoadedSrc(src);
      }}
      className={`bg-subtle object-cover transition-[opacity,scale,filter] duration-700 ease-out-expo ${faded ? 'opacity-0' : ''} ${className}`}
    />
  );
}
