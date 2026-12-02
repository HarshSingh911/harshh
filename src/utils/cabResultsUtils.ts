export type CabCategory = 'Hatchback' | 'Sedan' | 'SUV' | 'Luxury';

export type CabSortOption = 'recommended' | 'cheapest' | 'city-centre-access';

export type CabServiceMode = 'outstation' | 'airport-transfer' | 'hourly-rentals';

export const CAB_SERVICE_MODES: { id: CabServiceMode; label: string }[] = [
  { id: 'outstation', label: 'Outstation' },
  { id: 'airport-transfer', label: 'Airport Transfer' },
  { id: 'hourly-rentals', label: 'Hourly Rentals' },
];

export const CAB_HOURLY_PACKAGES = [
  '4 Hrs / 40 km',
  '8 Hrs / 80 km',
  '12 Hrs / 120 km',
];

export const CAB_CATEGORIES: CabCategory[] = ['Hatchback', 'Sedan', 'SUV', 'Luxury'];

export const DEFAULT_CAB_MAX_PRICE = 15000;

export const CAB_SORT_OPTIONS: { id: CabSortOption; label: string }[] = [
  { id: 'recommended', label: 'Recommended' },
  { id: 'cheapest', label: 'Cheapest' },
  { id: 'city-centre-access', label: 'City Centre Access' },
];

export interface CabCatalogItem {
  id: string;
  cabType: string;
  modelExamples: string;
  cabCategory: CabCategory;
  seats: number;
  bags: number;
  acType: string;
  priceInr: number;
  perKmRate: number;
  includedKm: number;
  tollTaxesIncluded: boolean;
  driverRating: number;
  driverTrips: number;
  cityCenterMinutes: number;
  pickupHubLabel: string;
  recommendedRank: number;
}

export interface CabFilterCriteria {
  maxPrice: number;
  selectedCategories: CabCategory[];
  minRating: number;
}

export function formatCabResultsStatusLabel(count: number): string {
  return `${count} ${count === 1 ? 'cab' : 'cabs'} available`;
}

export function getCabModeFare(
  basePriceInr: number,
  mode: CabServiceMode,
  hourlyPkg: string = '8 Hrs / 80 km'
): number {
  if (mode === 'airport-transfer') {
    return Math.round((basePriceInr * 0.58) / 10) * 10;
  }
  if (mode === 'hourly-rentals') {
    const mult = hourlyPkg.startsWith('4') ? 0.52 : hourlyPkg.startsWith('12') ? 0.92 : 0.72;
    return Math.round((basePriceInr * mult) / 10) * 10;
  }
  return basePriceInr;
}

export function getCabModeSubtitle(
  includedKm: number,
  perKmRate: number,
  mode: CabServiceMode,
  hourlyPkg: string = '8 Hrs / 80 km'
): string {
  if (mode === 'airport-transfer') {
    return `Flight-tracked pickup · ₹${perKmRate}/km extra`;
  }
  if (mode === 'hourly-rentals') {
    return `${hourlyPkg} included · ₹${perKmRate}/km extra`;
  }
  return `${includedKm} km included · ₹${perKmRate}/km`;
}

export function countActiveCabFilters(criteria: {
  maxPrice: number;
  defaultMaxPrice?: number;
  selectedCategories: CabCategory[];
  minRating: number;
}): number {
  const defaultMax = criteria.defaultMaxPrice ?? DEFAULT_CAB_MAX_PRICE;
  let count = 0;
  if (criteria.selectedCategories.length > 0) count += 1;
  if (criteria.maxPrice < defaultMax) count += 1;
  if (criteria.minRating > 0) count += 1;
  return count;
}

export function filterAndSortCabs<T extends CabCatalogItem>(
  cabs: T[],
  criteria: CabFilterCriteria,
  sortBy: CabSortOption
): T[] {
  const filtered = cabs.filter((cab) => {
    if (cab.priceInr > criteria.maxPrice) return false;
    if (
      criteria.selectedCategories.length > 0 &&
      !criteria.selectedCategories.includes(cab.cabCategory)
    ) {
      return false;
    }
    if (cab.driverRating < criteria.minRating) return false;
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === 'cheapest') {
      return a.priceInr - b.priceInr || a.cityCenterMinutes - b.cityCenterMinutes;
    }
    if (sortBy === 'city-centre-access') {
      return a.cityCenterMinutes - b.cityCenterMinutes || a.priceInr - b.priceInr;
    }
    // 'recommended'
    return a.recommendedRank - b.recommendedRank || b.driverRating - a.driverRating;
  });
}

export function formatCompactCabMapPrice(priceInr: number, currency: string): string {
  if (currency === 'USD') {
    const usd = Math.max(1, Math.round(priceInr / 84));
    return `$${usd.toLocaleString('en-US')}`;
  }
  if (currency === 'EUR') {
    const eur = Math.max(1, Math.round(priceInr / 91));
    return `€${eur.toLocaleString('en-US')}`;
  }
  if (currency === 'GBP') {
    const gbp = Math.max(1, Math.round(priceInr / 106));
    return `£${gbp.toLocaleString('en-US')}`;
  }
  return `₹${Math.round(priceInr).toLocaleString('en-IN')}`;
}
