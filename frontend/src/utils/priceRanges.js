// Price filters in paise, matching the API's minPriceInPaise / maxPriceInPaise.
export const PRICE_RANGES = [
  { value: '', label: 'Any price' },
  { value: 'free', label: 'Free', min: 0, max: 0 },
  { value: 'under-500', label: 'Up to ₹500', min: 0, max: 50000 },
  { value: '500-1500', label: '₹500 – ₹1,500', min: 50000, max: 150000 },
  { value: '1500-3000', label: '₹1,500 – ₹3,000', min: 150000, max: 300000 },
  { value: 'above-3000', label: 'Above ₹3,000', min: 300000 },
];

export const findPriceRange = (value) => PRICE_RANGES.find((range) => range.value === value);
