// One-tap price shortcuts for the Explore filters. They fill the minimum and maximum
// fields (whole rupees), which are sent to the API as minPriceInPaise / maxPriceInPaise.
export const PRICE_SHORTCUTS = [
  { label: 'Free', minPrice: '0', maxPrice: '0' },
  { label: 'Up to ₹500', minPrice: '', maxPrice: '500' },
  { label: '₹500 – ₹1,500', minPrice: '500', maxPrice: '1500' },
  { label: '₹1,500 – ₹3,000', minPrice: '1500', maxPrice: '3000' },
  { label: '₹3,000 and above', minPrice: '3000', maxPrice: '' },
];
