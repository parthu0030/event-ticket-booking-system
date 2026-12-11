import { createElement } from 'react';
import { getCategoryIcon } from '../../utils/categories.js';

// Renders the Lucide icon for an event category (a ticket icon for unknown ones).
export default function CategoryIcon({ category, ...props }) {
  return createElement(getCategoryIcon(category), props);
}
