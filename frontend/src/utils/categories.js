import { Cpu, Laugh, Music, Palette, PencilRuler, Ticket, Trophy, UtensilsCrossed } from 'lucide-react';

// Mirrors EVENT_CATEGORIES in backend/src/validators/event.validator.js.
export const CATEGORIES = [
  { name: 'Music', icon: Music },
  { name: 'Comedy', icon: Laugh },
  { name: 'Sports', icon: Trophy },
  { name: 'Workshops', icon: PencilRuler },
  { name: 'Technology', icon: Cpu },
  { name: 'Art & Culture', icon: Palette },
  { name: 'Food & Lifestyle', icon: UtensilsCrossed },
];

export const CATEGORY_NAMES = CATEGORIES.map((category) => category.name);

export function getCategoryIcon(name) {
  return CATEGORIES.find((category) => category.name === name)?.icon ?? Ticket;
}
