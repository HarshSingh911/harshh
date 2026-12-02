import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAB_CATEGORIES,
  CAB_SERVICE_MODES,
  CAB_SORT_OPTIONS,
  CabCatalogItem,
  countActiveCabFilters,
  DEFAULT_CAB_MAX_PRICE,
  filterAndSortCabs,
  formatCabResultsStatusLabel,
  formatCompactCabMapPrice,
  getCabModeFare,
  getCabModeSubtitle,
} from './cabResultsUtils.ts';

const SAMPLE_CABS: CabCatalogItem[] = [
  {
    id: 'hatch-1',
    cabType: 'Compact Hatchback',
    modelExamples: 'Maruti Swift, Hyundai i20',
    cabCategory: 'Hatchback',
    seats: 4,
    bags: 2,
    acType: 'AC',
    priceInr: 2150,
    perKmRate: 10,
    includedKm: 200,
    tollTaxesIncluded: true,
    driverRating: 4.7,
    driverTrips: 910,
    cityCenterMinutes: 14,
    pickupHubLabel: 'Central Market Stand',
    recommendedRank: 2,
  },
  {
    id: 'sedan-1',
    cabType: 'Prime Sedan',
    modelExamples: 'Maruti Dzire, Honda Amaze',
    cabCategory: 'Sedan',
    seats: 4,
    bags: 3,
    acType: 'AC',
    priceInr: 2850,
    perKmRate: 12,
    includedKm: 250,
    tollTaxesIncluded: true,
    driverRating: 4.9,
    driverTrips: 1420,
    cityCenterMinutes: 6,
    pickupHubLabel: 'City Centre Junction',
    recommendedRank: 1,
  },
  {
    id: 'suv-1',
    cabType: 'Family SUV',
    modelExamples: 'Maruti Ertiga, Toyota Rumion',
    cabCategory: 'SUV',
    seats: 6,
    bags: 5,
    acType: 'Dual AC',
    priceInr: 4100,
    perKmRate: 16,
    includedKm: 250,
    tollTaxesIncluded: true,
    driverRating: 4.85,
    driverTrips: 1120,
    cityCenterMinutes: 9,
    pickupHubLabel: 'Metro Plaza Hub',
    recommendedRank: 3,
  },
  {
    id: 'lux-1',
    cabType: 'Luxury Executive Sedan',
    modelExamples: 'Mercedes E-Class, BMW 5 Series',
    cabCategory: 'Luxury',
    seats: 4,
    bags: 3,
    acType: 'Climate Control',
    priceInr: 8900,
    perKmRate: 32,
    includedKm: 250,
    tollTaxesIncluded: true,
    driverRating: 4.98,
    driverTrips: 640,
    cityCenterMinutes: 4,
    pickupHubLabel: 'Downtown Business Bay',
    recommendedRank: 4,
  },
];

test('CAB_CATEGORIES covers exact 4 requested sizes', () => {
  assert.deepEqual(CAB_CATEGORIES, ['Hatchback', 'Sedan', 'SUV', 'Luxury']);
});

test('CAB_SERVICE_MODES covers Outstation, Airport Transfer, Hourly Rentals', () => {
  assert.deepEqual(
    CAB_SERVICE_MODES.map((m) => m.label),
    ['Outstation', 'Airport Transfer', 'Hourly Rentals']
  );
});

test('CAB_SORT_OPTIONS contains only Recommended, Cheapest, City Centre Access', () => {
  assert.deepEqual(
    CAB_SORT_OPTIONS.map((o) => o.label),
    ['Recommended', 'Cheapest', 'City Centre Access']
  );
});

test('filterAndSortCabs returns all cabs sorted by recommended by default', () => {
  const result = filterAndSortCabs(
    SAMPLE_CABS,
    { maxPrice: DEFAULT_CAB_MAX_PRICE, selectedCategories: [], minRating: 0 },
    'recommended'
  );
  assert.deepEqual(
    result.map((c) => c.id),
    ['sedan-1', 'hatch-1', 'suv-1', 'lux-1']
  );
});

test('filterAndSortCabs sorts by cheapest and city-centre-access accurately', () => {
  const cheapest = filterAndSortCabs(
    SAMPLE_CABS,
    { maxPrice: DEFAULT_CAB_MAX_PRICE, selectedCategories: [], minRating: 0 },
    'cheapest'
  );
  assert.deepEqual(
    cheapest.map((c) => c.id),
    ['hatch-1', 'sedan-1', 'suv-1', 'lux-1']
  );

  const cityCentre = filterAndSortCabs(
    SAMPLE_CABS,
    { maxPrice: DEFAULT_CAB_MAX_PRICE, selectedCategories: [], minRating: 0 },
    'city-centre-access'
  );
  assert.deepEqual(
    cityCentre.map((c) => c.id),
    ['lux-1', 'sedan-1', 'suv-1', 'hatch-1']
  );
});

test('filterAndSortCabs filters strictly by car size boxes and max price', () => {
  const hatchAndSuv = filterAndSortCabs(
    SAMPLE_CABS,
    { maxPrice: 5000, selectedCategories: ['Hatchback', 'SUV'], minRating: 0 },
    'cheapest'
  );
  assert.deepEqual(
    hatchAndSuv.map((c) => c.id),
    ['hatch-1', 'suv-1']
  );
});

test('countActiveCabFilters counts active selections cleanly', () => {
  assert.equal(
    countActiveCabFilters({
      maxPrice: DEFAULT_CAB_MAX_PRICE,
      selectedCategories: [],
      minRating: 0,
    }),
    0
  );
  assert.equal(
    countActiveCabFilters({
      maxPrice: 6000,
      selectedCategories: ['Sedan'],
      minRating: 4.5,
    }),
    3
  );
});

test('status label, service mode fare & subtitle, and map price formatting work accurately', () => {
  assert.equal(formatCabResultsStatusLabel(1), '1 cab available');
  assert.equal(formatCabResultsStatusLabel(6), '6 cabs available');
  assert.equal(formatCompactCabMapPrice(2850, 'INR'), '₹2,850');
  assert.equal(formatCompactCabMapPrice(2850, 'USD'), '$34');
  assert.equal(getCabModeFare(2850, 'outstation'), 2850);
  assert.ok(getCabModeFare(2850, 'airport-transfer') < 2850);
  assert.equal(getCabModeSubtitle(250, 12, 'hourly-rentals', '8 Hrs / 80 km'), '8 Hrs / 80 km included · ₹12/km extra');
});
