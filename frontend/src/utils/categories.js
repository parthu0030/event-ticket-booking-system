import { Cpu, Laugh, Music, Palette, PencilRuler, Ticket, Trophy, UtensilsCrossed } from 'lucide-react';

const unsplash = (id) => `https://images.unsplash.com/photo-${id}?w=600&q=70&auto=format&fit=crop`;

// Mirrors EVENT_CATEGORIES in backend/src/validators/event.validator.js. Each category
// has a fixed cover photo so the category tiles look the same in every city, whatever
// events exist. Photos are hot-linked from Unsplash (https://unsplash.com/license).
export const CATEGORIES = [
  { name: 'Music', icon: Music, image: unsplash('1506157786151-b8491531f063') },
  { name: 'Comedy', icon: Laugh, image: unsplash('1611956425642-d5a8169abd63') },
  { name: 'Sports', icon: Trophy, image: unsplash('1517649763962-0c623066013b') },
  { name: 'Workshops', icon: PencilRuler, image: unsplash('1460518451285-97b6aa326961') },
  { name: 'Technology', icon: Cpu, image: unsplash('1505373877841-8d25f7d46678') },
  { name: 'Art & Culture', icon: Palette, image: unsplash('1518998053901-5348d3961a04') },
  { name: 'Food & Lifestyle', icon: UtensilsCrossed, image: unsplash('1466978913421-dad2ebd01d17') },
];

export const CATEGORY_NAMES = CATEGORIES.map((category) => category.name);

export function getCategoryIcon(name) {
  return CATEGORIES.find((category) => category.name === name)?.icon ?? Ticket;
}
