import { parseFlightBaggageAllowance } from './flightCompareUtils';

export type FlightFareToggleMode = 'all' | 'baggage-only' | 'full-fare';

export interface FlightBaggageClassification {
  hasCabinBag: boolean;
  hasCheckedBag: boolean;
  fareMode: 'baggage-only' | 'full-fare';
  badgeLabel: string;
}

export function classifyFlightBaggage(baggageStr?: string): FlightBaggageClassification {
  const parsed = parseFlightBaggageAllowance(baggageStr);
  const hasCabinBag = parsed.flightIncludesCabin;
  const hasCheckedBag = parsed.flightIncludesCheckIn;

  if (hasCheckedBag) {
    return {
      hasCabinBag,
      hasCheckedBag: true,
      fareMode: 'full-fare',
      badgeLabel: `${parsed.checkInWeightText} Checked included`,
    };
  }

  return {
    hasCabinBag,
    hasCheckedBag: false,
    fareMode: 'baggage-only',
    badgeLabel: hasCabinBag
      ? `${parsed.cabinWeightText} Cabin bag only`
      : 'Underseat carry-on only',
  };
}

export function matchesFareToggleMode(
  baggageStr: string | undefined,
  mode: FlightFareToggleMode
): boolean {
  if (mode === 'all') return true;
  const { hasCheckedBag } = classifyFlightBaggage(baggageStr);
  if (mode === 'full-fare') return hasCheckedBag;
  return !hasCheckedBag;
}

export function matchesSidebarBaggageFilters(
  baggageStr: string | undefined,
  selectedBaggage: string[]
): boolean {
  if (selectedBaggage.length === 0) return true;
  const { hasCabinBag, hasCheckedBag } = classifyFlightBaggage(baggageStr);
  if (selectedBaggage.includes('cabin') && !hasCabinBag) return false;
  if (selectedBaggage.includes('checked') && !hasCheckedBag) return false;
  return true;
}

export function countFlightsByFareMode(
  flights: ReadonlyArray<{ baggage?: string }>
): { all: number; baggageOnly: number; fullFare: number } {
  let baggageOnly = 0;
  let fullFare = 0;
  for (const flight of flights) {
    if (classifyFlightBaggage(flight.baggage).hasCheckedBag) {
      fullFare += 1;
    } else {
      baggageOnly += 1;
    }
  }
  return {
    all: flights.length,
    baggageOnly,
    fullFare,
  };
}

export interface FlightDurationSpec {
  durationMins: number;
  stopsCount?: number;
  stops?: string;
  stopAirport?: string;
}

export interface FlightDurationBounds {
  minDurationMins: number;
  maxDurationMins: number;
  minLayoverMins: number;
  maxLayoverMins: number;
}

/**
 * Parses layover duration in minutes from stopAirport/stops strings (e.g. "Amsterdam (AMS) · 1h 20m layover").
 * Returns 0 for direct/non-stop flights.
 */
export function parseLayoverDurationMins(flight: {
  stopsCount?: number;
  stops?: string;
  stopAirport?: string;
}): number {
  const stopsText = (flight.stops || '').trim().toLowerCase();
  const isDirect =
    flight.stopsCount === 0 ||
    ((stopsText === 'direct' || stopsText === 'non-stop') &&
      (!flight.stopsCount || flight.stopsCount === 0));

  if (isDirect) return 0;

  const source = `${flight.stopAirport || ''} ${flight.stops || ''}`;
  const hoursMatch = source.match(/(\d+)\s*h/i);
  const minsMatch = source.match(/(\d+)\s*m/i);

  if (hoursMatch || minsMatch) {
    const hours = hoursMatch ? parseInt(hoursMatch[1], 10) : 0;
    const mins = minsMatch ? parseInt(minsMatch[1], 10) : 0;
    const total = hours * 60 + mins;
    if (total > 0) return total;
  }

  return flight.stopsCount && flight.stopsCount >= 2 ? 150 : 75;
}

export const DURATION_SLIDER_MIN_MINS = 60;
export const DURATION_SLIDER_MAX_MINS = 1440;
export const DURATION_SLIDER_STEP_MINS = 60;

export function formatDurationShort(totalMins: number): string {
  const safeMins = Math.max(0, Math.round(totalMins));
  if (safeMins < 60) {
    return `${safeMins}m`;
  }
  const hours = Math.floor(safeMins / 60);
  const mins = safeMins % 60;
  return `${hours}h ${String(mins).padStart(2, '0')}m`;
}

export function formatDurationHoursLabel(totalMins: number): string {
  const safeMins = Math.max(DURATION_SLIDER_MIN_MINS, Math.round(totalMins));
  const hours = Math.floor(safeMins / 60);
  const mins = safeMins % 60;
  return mins === 0 ? `${hours}h` : `${hours}h ${String(mins).padStart(2, '0')}m`;
}

export function getFlightDurationBounds(
  flights: ReadonlyArray<FlightDurationSpec>
): FlightDurationBounds {
  if (flights.length === 0) {
    return {
      minDurationMins: 60,
      maxDurationMins: 720,
      minLayoverMins: 0,
      maxLayoverMins: 180,
    };
  }

  let minDur = Infinity;
  let maxDur = 0;
  let maxLayover = 0;

  for (const flight of flights) {
    if (flight.durationMins < minDur) minDur = flight.durationMins;
    if (flight.durationMins > maxDur) maxDur = flight.durationMins;
    const layover = parseLayoverDurationMins(flight);
    if (layover > maxLayover) maxLayover = layover;
  }

  const roundedMinDur = Math.max(30, Math.floor(minDur / 5) * 5);
  const roundedMaxDur = Math.max(roundedMinDur + 30, Math.ceil(maxDur / 5) * 5);
  const roundedMaxLayover = Math.max(120, Math.ceil(maxLayover / 15) * 15);

  return {
    minDurationMins: roundedMinDur,
    maxDurationMins: roundedMaxDur,
    minLayoverMins: 0,
    maxLayoverMins: roundedMaxLayover,
  };
}

export function matchesDurationFilters(
  flight: FlightDurationSpec,
  maxDurationMins: number | null,
  maxLayoverMins: number | null
): boolean {
  if (maxDurationMins !== null && flight.durationMins > maxDurationMins) {
    return false;
  }
  if (maxLayoverMins !== null) {
    const layoverMins = parseLayoverDurationMins(flight);
    if (layoverMins > maxLayoverMins) {
      return false;
    }
  }
  return true;
}

export type FlightSortOption =
  | 'early-departure'
  | 'late-departure'
  | 'early-arrival'
  | 'late-arrival'
  | 'best'
  | 'cheapest'
  | 'fastest';

export function parseFlightClockMins(timeStr?: string, daysLater = 0): number {
  const match = (timeStr || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return 0;
  const hours = parseInt(match[1], 10);
  const mins = parseInt(match[2], 10);
  return hours * 60 + mins + Math.max(0, daysLater) * 1440;
}

export interface SortableFlightItem {
  depTime: string;
  arrTime: string;
  daysLater?: number;
  priceInr: number;
  durationMins: number;
  stopsCount: number;
  rating: number;
}

export function sortFlightsByOption<T extends SortableFlightItem>(
  flights: ReadonlyArray<T>,
  sortBy: FlightSortOption
): T[] {
  return [...flights].sort((a, b) => {
    if (sortBy === 'early-departure') {
      const diff = parseFlightClockMins(a.depTime) - parseFlightClockMins(b.depTime);
      return diff !== 0 ? diff : a.priceInr - b.priceInr;
    }
    if (sortBy === 'late-departure') {
      const diff = parseFlightClockMins(b.depTime) - parseFlightClockMins(a.depTime);
      return diff !== 0 ? diff : a.priceInr - b.priceInr;
    }
    if (sortBy === 'early-arrival') {
      const diff =
        parseFlightClockMins(a.arrTime, a.daysLater || 0) -
        parseFlightClockMins(b.arrTime, b.daysLater || 0);
      return diff !== 0 ? diff : a.priceInr - b.priceInr;
    }
    if (sortBy === 'late-arrival') {
      const diff =
        parseFlightClockMins(b.arrTime, b.daysLater || 0) -
        parseFlightClockMins(a.arrTime, a.daysLater || 0);
      return diff !== 0 ? diff : a.priceInr - b.priceInr;
    }
    if (sortBy === 'fastest') return a.durationMins - b.durationMins;
    if (sortBy === 'best') {
      const scoreA = (a.stopsCount === 0 ? 1000 : 0) + a.rating * 100 - a.priceInr / 50;
      const scoreB = (b.stopsCount === 0 ? 1000 : 0) + b.rating * 100 - b.priceInr / 50;
      return scoreB - scoreA;
    }
    return a.priceInr - b.priceInr;
  });
}

export type DestinationHotelImageKey =
  | 'goa'
  | 'bali'
  | 'dubai'
  | 'singapore'
  | 'bangkok'
  | 'paris'
  | 'maldives'
  | 'udaipur'
  | 'manali'
  | 'pool'
  | 'lobby'
  | 'suite'
  | 'dining';

export interface DestinationHotelPreviewSpec {
  id: string;
  name: string;
  priceInr: number;
  imageKey: DestinationHotelImageKey;
}

const DESTINATION_HOTELS_CATALOG: Record<string, DestinationHotelPreviewSpec[]> = {
  GOI: [
    { id: 'goa-taj', name: 'Taj Exotica Resort & Spa', priceInr: 14800, imageKey: 'goa' },
    { id: 'goa-alila', name: 'Alila Diwa Goa', priceInr: 9400, imageKey: 'pool' },
    { id: 'goa-lemon', name: 'Lemon Tree Amarante', priceInr: 3400, imageKey: 'suite' },
    { id: 'goa-palms', name: 'Goa Palms Boutique Stay', priceInr: 1950, imageKey: 'dining' },
  ],
  DEL: [
    { id: 'del-imperial', name: 'The Imperial New Delhi', priceInr: 16500, imageKey: 'lobby' },
    { id: 'del-leela', name: 'The Leela Palace', priceInr: 19200, imageKey: 'suite' },
    { id: 'del-roseate', name: 'Roseate House Aerocity', priceInr: 8900, imageKey: 'pool' },
    { id: 'del-bloom', name: 'Bloomrooms Connaught', priceInr: 3850, imageKey: 'dining' },
  ],
  BOM: [
    { id: 'bom-taj', name: 'The Taj Mahal Palace', priceInr: 22400, imageKey: 'lobby' },
    { id: 'bom-trident', name: 'Trident Nariman Point', priceInr: 13200, imageKey: 'pool' },
    { id: 'bom-stregis', name: 'The St. Regis Mumbai', priceInr: 17900, imageKey: 'suite' },
    { id: 'bom-ginger', name: 'Ginger Andheri East', priceInr: 4200, imageKey: 'dining' },
  ],
  BLR: [
    { id: 'blr-oberoi', name: 'The Oberoi Bengaluru', priceInr: 14900, imageKey: 'pool' },
    { id: 'blr-itc', name: 'ITC Gardenia', priceInr: 12600, imageKey: 'lobby' },
    { id: 'blr-conrad', name: 'Conrad Bengaluru', priceInr: 11400, imageKey: 'suite' },
    { id: 'blr-treebo', name: 'Oakwood Premier Prestige', priceInr: 6800, imageKey: 'dining' },
  ],
  DXB: [
    { id: 'dxb-atlantis', name: 'Atlantis The Palm', priceInr: 28900, imageKey: 'dubai' },
    { id: 'dxb-marriott', name: 'JW Marriott Marquis', priceInr: 16400, imageKey: 'suite' },
    { id: 'dxb-address', name: 'Address Downtown Dubai', priceInr: 24500, imageKey: 'pool' },
    { id: 'dxb-rove', name: 'Rove Downtown', priceInr: 8200, imageKey: 'lobby' },
  ],
  DPS: [
    { id: 'dps-fourseasons', name: 'Four Seasons Resort Bali', priceInr: 29500, imageKey: 'bali' },
    { id: 'dps-alila', name: 'Alila Villas Uluwatu', priceInr: 24800, imageKey: 'pool' },
    { id: 'dps-padma', name: 'Padma Resort Ubud', priceInr: 15600, imageKey: 'suite' },
    { id: 'dps-kuta', name: 'Kuta Beach Heritage', priceInr: 6400, imageKey: 'dining' },
  ],
  SIN: [
    { id: 'sin-mbs', name: 'Marina Bay Sands', priceInr: 36500, imageKey: 'singapore' },
    { id: 'sin-fullerton', name: 'The Fullerton Hotel', priceInr: 23900, imageKey: 'lobby' },
    { id: 'sin-parkroyal', name: 'PARKROYAL COLLECTION', priceInr: 17800, imageKey: 'pool' },
    { id: 'sin-jen', name: 'JEN Singapore Orchard', priceInr: 11900, imageKey: 'suite' },
  ],
  BKK: [
    { id: 'bkk-mandarin', name: 'Mandarin Oriental Bangkok', priceInr: 26400, imageKey: 'bangkok' },
    { id: 'bkk-siam', name: 'The Siam Heritage', priceInr: 18500, imageKey: 'pool' },
    { id: 'bkk-hyatt', name: 'Grand Hyatt Erawan', priceInr: 12200, imageKey: 'lobby' },
    { id: 'bkk-ibis', name: 'Ibis Styles Silom', priceInr: 4900, imageKey: 'dining' },
  ],
  CDG: [
    { id: 'cdg-ritz', name: 'Hôtel Plaza Athénée', priceInr: 48500, imageKey: 'paris' },
    { id: 'cdg-pullman', name: 'Pullman Paris Tour Eiffel', priceInr: 26900, imageKey: 'suite' },
    { id: 'cdg-hoxton', name: 'The Hoxton Paris', priceInr: 18400, imageKey: 'lobby' },
    { id: 'cdg-citizenm', name: 'citizenM Gare de Lyon', priceInr: 12800, imageKey: 'dining' },
  ],
  LHR: [
    { id: 'lhr-savoy', name: 'The Savoy London', priceInr: 46200, imageKey: 'lobby' },
    { id: 'lhr-corinthia', name: 'Corinthia London', priceInr: 39800, imageKey: 'suite' },
    { id: 'lhr-shangrila', name: 'Shangri-La The Shard', priceInr: 34500, imageKey: 'dining' },
    { id: 'lhr-hoxton', name: 'The Hoxton Shoreditch', priceInr: 15900, imageKey: 'pool' },
  ],
  HND: [
    { id: 'hnd-aman', name: 'Aman Tokyo', priceInr: 49200, imageKey: 'suite' },
    { id: 'hnd-parkhyatt', name: 'Park Hyatt Tokyo', priceInr: 34800, imageKey: 'lobby' },
    { id: 'hnd-cerulean', name: 'Cerulean Tower Tokyu', priceInr: 18900, imageKey: 'dining' },
    { id: 'hnd-shinjuku', name: 'Hotel Gracery Shinjuku', priceInr: 11200, imageKey: 'pool' },
  ],
  JFK: [
    { id: 'jfk-plaza', name: 'The Plaza New York', priceInr: 47500, imageKey: 'lobby' },
    { id: 'jfk-equinox', name: 'Equinox Hotel Hudson', priceInr: 35600, imageKey: 'pool' },
    { id: 'jfk-arlo', name: 'Arlo Midtown', priceInr: 18200, imageKey: 'suite' },
    { id: 'jfk-pod', name: 'Pod Times Square', priceInr: 11900, imageKey: 'dining' },
  ],
  MLE: [
    { id: 'mle-soneva', name: 'Soneva Fushi Maldives', priceInr: 58400, imageKey: 'maldives' },
    { id: 'mle-conrad', name: 'Conrad Rangali Island', priceInr: 42900, imageKey: 'pool' },
    { id: 'mle-taj', name: 'Taj Coral Reef Resort', priceInr: 28500, imageKey: 'suite' },
    { id: 'mle-centara', name: 'Centara Ras Fushi', priceInr: 19400, imageKey: 'dining' },
  ],
  JAI: [
    { id: 'jai-rambagh', name: 'Rambagh Palace Jaipur', priceInr: 34500, imageKey: 'udaipur' },
    { id: 'jai-fairmont', name: 'Fairmont Jaipur', priceInr: 14800, imageKey: 'pool' },
    { id: 'jai-itc', name: 'ITC Rajputana', priceInr: 9200, imageKey: 'lobby' },
    { id: 'jai-pearl', name: 'Pearl Palace Heritage', priceInr: 3200, imageKey: 'dining' },
  ],
};

const CITY_NAME_TO_CODE: Record<string, string> = {
  goa: 'GOI',
  'new delhi': 'DEL',
  delhi: 'DEL',
  mumbai: 'BOM',
  bengaluru: 'BLR',
  bangalore: 'BLR',
  dubai: 'DXB',
  bali: 'DPS',
  singapore: 'SIN',
  bangkok: 'BKK',
  paris: 'CDG',
  london: 'LHR',
  tokyo: 'HND',
  'new york': 'JFK',
  maldives: 'MLE',
  jaipur: 'JAI',
};

export function getDestinationHotelsMetadata(
  cityName: string,
  cityCode?: string
): DestinationHotelPreviewSpec[] {
  const codeKey = (cityCode || '').trim().toUpperCase();
  if (codeKey && DESTINATION_HOTELS_CATALOG[codeKey]) {
    return DESTINATION_HOTELS_CATALOG[codeKey];
  }

  const nameKey = (cityName || '').trim().toLowerCase();
  const mappedCode = CITY_NAME_TO_CODE[nameKey];
  if (mappedCode && DESTINATION_HOTELS_CATALOG[mappedCode]) {
    return DESTINATION_HOTELS_CATALOG[mappedCode];
  }

  const cleanCity = (cityName || 'Destination').trim();
  const slug = cleanCity.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return [
    { id: `${slug}-grand`, name: `The ${cleanCity} Grand Hotel`, priceInr: 11800, imageKey: 'lobby' },
    { id: `${slug}-resort`, name: `${cleanCity} Regency & Spa`, priceInr: 8400, imageKey: 'pool' },
    { id: `${slug}-suites`, name: `${cleanCity} Central Suites`, priceInr: 5600, imageKey: 'suite' },
    { id: `${slug}-boutique`, name: `${cleanCity} Skyline Stay`, priceInr: 3900, imageKey: 'dining' },
  ];
}

export interface AvailableAirlineOption {
  name: string;
  price: number;
}

export function getAvailableAirlinesFromPool(
  flights: ReadonlyArray<{ airline: string; priceInr: number }>
): AvailableAirlineOption[] {
  const byAirline = new Map<string, number>();
  for (const flight of flights) {
    const name = (flight.airline || '').trim();
    if (!name) continue;
    const existing = byAirline.get(name);
    if (existing === undefined || flight.priceInr < existing) {
      byAirline.set(name, flight.priceInr);
    }
  }
  return Array.from(byAirline.entries())
    .map(([name, price]) => ({ name, price }))
    .sort((a, b) => a.price - b.price);
}



