import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_NAME, absoluteUrl, pageTitle, serializeJsonLd } from '../utils/seo.js';

// The public address of the site, used for canonical and Open Graph URLs. Set VITE_SITE_URL
// in production; during development the current origin is used.
export const SITE_URL = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/+$/, '');

function setMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!content) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.append(element);
  }
  element.setAttribute('content', content);
}

function setCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    link?.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.append(link);
  }
  link.href = href;
}

function setStructuredData(json) {
  let script = document.getElementById('structured-data');
  if (!json) {
    script?.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'structured-data';
    document.head.append(script);
  }
  script.textContent = json;
}

// Sets the document title, description, canonical URL, social sharing tags and structured
// data for the current page. Private pages (account, bookings, admin) pass `noindex`, which
// also drops the canonical link and structured data. `path` overrides the canonical path,
// for example to drop filter parameters.
export default function usePageMeta({ title, description = DEFAULT_DESCRIPTION, path, image, noindex = false, jsonLd } = {}) {
  const { pathname } = useLocation();
  const url = absoluteUrl(path ?? pathname, SITE_URL);
  const json = jsonLd && !noindex ? serializeJsonLd(jsonLd) : null;

  useEffect(() => {
    document.title = pageTitle(title);
    const socialTitle = title ?? DEFAULT_TITLE;

    setMeta('name', 'description', description);
    setMeta('name', 'robots', noindex ? 'noindex' : null);
    setCanonical(noindex ? null : url);

    setMeta('property', 'og:site_name', SITE_NAME);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:title', socialTitle);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', noindex ? null : url);
    setMeta('property', 'og:image', image);

    setMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
    setMeta('name', 'twitter:title', socialTitle);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:image', image);

    setStructuredData(json);
  }, [title, description, url, image, noindex, json]);
}
