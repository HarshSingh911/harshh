import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Plane,
  Calendar,
  Clock,
  Luggage,
  ArrowRight,
  ArrowLeftRight,
  Check,
  ChevronDown,
  SlidersHorizontal,
  RotateCcw,
  Sparkles,
  Leaf,
  Zap,
  Sun,
  Moon,
  Utensils,
  Wifi,
  Armchair,
  Info,
  ShieldCheck,
  ExternalLink,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  RefreshCw,
  Activity,
  Search,
  Briefcase,
} from 'lucide-react';
import {
  ASSETS,
  CityOption,
  CurrencyCode,
  TripType,
  formatPrice,
  BookingCategory,
} from '../data/travelData';
import { CheckoutItem } from './CheckoutPaymentPage';
import { AirportAutocompleteDropdown } from './AirportAutocompleteDropdown';
import { NormalCalendarDropdown } from './NormalCalendarDropdown';
import {
  getDisplayLocationCode,
  hasCityOptionChanged,
} from '../utils/internationalFlightRoutes';
import {
  classifyFlightBaggage,
  DestinationHotelImageKey,
  DURATION_SLIDER_MAX_MINS,
  DURATION_SLIDER_MIN_MINS,
  DURATION_SLIDER_STEP_MINS,
  FlightSortOption,
  formatDurationHoursLabel,
  getAvailableAirlinesFromPool,
  getDestinationHotelsMetadata,
  matchesDurationFilters,
  matchesSidebarBaggageFilters,
  sortFlightsByOption,
} from '../utils/flightResultsFilterUtils';
import { AirlineLogoSvg } from './AirlineLogoSvg';
import { CabsOffersSlideshow, FlightOffersSlideshow } from './FlightOffersSlideshow';
import { FlightRightVerticalAds } from './FlightRightVerticalAds';
import hotelPoolImg from '../assets/images/hotel_gallery_exterior_pool_1795360066864.jpg';
import hotelLobbyImg from '../assets/images/hotel_gallery_lobby_lounge_1795360057197.jpg';
import hotelSuiteImg from '../assets/images/hotel_gallery_suite_interior_1795360052553.jpg';
import hotelDiningImg from '../assets/images/hotel_gallery_dining_terrace_1795360101868.jpg';

const DESTINATION_HOTEL_IMAGES: Record<DestinationHotelImageKey, string> = {
  goa: ASSETS.goa,
  bali: ASSETS.bali,
  dubai: ASSETS.dubai,
  singapore: ASSETS.singapore,
  bangkok: ASSETS.bangkok,
  paris: ASSETS.paris,
  maldives: ASSETS.maldives,
  udaipur: ASSETS.udaipur,
  manali: ASSETS.manali,
  pool: hotelPoolImg,
  lobby: hotelLobbyImg,
  suite: hotelSuiteImg,
  dining: hotelDiningImg,
};

const FlightTrackPlaneIcon: React.FC<{
  className?: string;
  strokeWidth?: number;
  fill?: string;
}> = ({
  className = 'w-[17px] h-[17px] text-slate-500 shrink-0',
  strokeWidth = 1.35,
  fill = 'none',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill={fill}
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M21.2 12c0 .65-.9 1.15-2.1 1.25l-4.6.35-4.3 6.2H8.4l2.1-6.05-4.4-.25-1.95 2.4H2.7l1.15-3.9L2.7 8.1h1.45l1.95 2.4 4.4-.25L8.4 4.2h1.8l4.3 6.2 4.6.35c1.2.1 2.1.6 2.1 1.25Z" />
  </svg>
);

export interface SkyscannerFlight {
  id: string;
  airline: string;
  operatedBy?: string;
  flightNo: string;
  badgeCode: string;
  badgeBg: string;
  aircraft: string;
  depTime: string;
  depTerminal: string;
  duration: string;
  durationMins: number;
  stops: string;
  stopsCount: number;
  stopAirport?: string;
  selfTransfer?: boolean;
  arrTime: string;
  arrTerminal: string;
  daysLater?: number;
  priceInr: number;
  rating: number;
  tags: string[];
  baggage: string;
  co2Reduction?: string; // e.g. "-18% CO2"
  co2Eco?: boolean;
  isPopular?: boolean;
  isFastest?: boolean;
  isBestFare?: boolean;
  providersCount: number;
  primaryProvider: string;
  amenities: {
    wifi?: boolean;
    meal?: boolean;
    seatPitch?: string;
    power?: boolean;
    entertainment?: boolean;
  };
  depAirport?: string;
  arrAirport?: string;
  depGate?: string;
  arrGate?: string;
  flightStatus?: 'scheduled' | 'active' | 'landed' | 'delayed' | 'cancelled';
  delayMinutes?: number;
  isLiveAviationstack?: boolean;
}

export interface SkyscannerFlightSearchResultsProps {
  fromCity: CityOption;
  toCity: CityOption;
  departureDate: string;
  returnDate?: string;
  tripType?: TripType;
  dummyTripType?: 'one-way' | 'round-trip';
  travellers: number;
  cabinClass: string;
  currency: CurrencyCode;
  onSelectFlightOrStayForCheckout: (summary: CheckoutItem) => void;
  onChangeDepartureDate?: (d: string) => void;
  onChangeReturnDate?: (d: string) => void;
  onChangeFromCity?: (c: CityOption) => void;
  onChangeToCity?: (c: CityOption) => void;
  onChangeTravellers?: (count: number, cabin: string) => void;
  onChangeTripType?: (t: TripType) => void;
  onChangeDummyTripType?: (t: 'one-way' | 'round-trip') => void;
  onNotify: (title: string, detail: string, type?: 'success' | 'info') => void;
  currentCategory: BookingCategory;
  onChangeCategory?: (cat: BookingCategory) => void;
}

// ============================================================================
// RICH FLIGHT CATALOG (Domestic & International matching SkyVoyage reference)
// ============================================================================

const SKY_FLIGHT_CATALOG: SkyscannerFlight[] = [
  {
    id: 'sky-ba-178',
    airline: 'British Airways',
    flightNo: 'BA-178',
    badgeCode: 'BA',
    badgeBg: 'bg-blue-900',
    aircraft: 'Boeing 777-300ER',
    depTime: '08:30',
    depTerminal: 'Terminal 5',
    duration: '8h 05m',
    durationMins: 485,
    stops: 'Direct',
    stopsCount: 0,
    arrTime: '11:35',
    arrTerminal: 'Terminal 7',
    priceInr: 32250,
    rating: 4.8,
    tags: ['Popular choice', 'Free Checked Luggage'],
    baggage: '7 kg Cabin + 23 kg Checked',
    co2Reduction: '-18% CO₂',
    co2Eco: true,
    isPopular: true,
    providersCount: 12,
    primaryProvider: 'British Airways Direct',
    amenities: { wifi: true, meal: true, seatPitch: '31 in', power: true, entertainment: true },
  },
  {
    id: 'sky-norse-n01',
    airline: 'Norse Atlantic',
    flightNo: 'N0-701',
    badgeCode: 'N0',
    badgeBg: 'bg-sky-600',
    aircraft: 'Boeing 787-9 Dreamliner',
    depTime: '13:10',
    depTerminal: 'Terminal 3',
    duration: '8h 15m',
    durationMins: 495,
    stops: 'Direct',
    stopsCount: 0,
    arrTime: '16:25',
    arrTerminal: 'Terminal 1',
    priceInr: 26800,
    rating: 4.5,
    tags: ['Best Fare', 'Lowest Direct Price'],
    baggage: '7 kg Underseat Carry-on',
    isBestFare: true,
    providersCount: 9,
    primaryProvider: 'Norse Airways',
    amenities: { wifi: false, meal: false, seatPitch: '31 in', power: true, entertainment: true },
  },
  {
    id: 'sky-virgin-vs25',
    airline: 'Virgin Atlantic',
    flightNo: 'VS-25',
    badgeCode: 'VS',
    badgeBg: 'bg-red-700',
    aircraft: 'Airbus A350-1000',
    depTime: '10:45',
    depTerminal: 'Terminal 3',
    duration: '7h 55m',
    durationMins: 475,
    stops: 'Direct',
    stopsCount: 0,
    arrTime: '13:40',
    arrTerminal: 'Terminal 4',
    priceInr: 34700,
    rating: 4.9,
    tags: ['Fastest Route', 'Includes carry-on'],
    baggage: '10 kg Cabin + 23 kg Checked',
    co2Reduction: '-12% CO₂',
    co2Eco: true,
    isFastest: true,
    providersCount: 8,
    primaryProvider: 'Virgin Atlantic',
    amenities: { wifi: true, meal: true, seatPitch: '32 in', power: true, entertainment: true },
  },
  {
    id: 'sky-delta-dl47',
    airline: 'Delta Air Lines',
    operatedBy: 'KLM Royal Dutch Airlines',
    flightNo: 'DL-47',
    badgeCode: 'DL',
    badgeBg: 'bg-blue-800',
    aircraft: 'Airbus A330-900neo',
    depTime: '06:15',
    depTerminal: 'Terminal 4',
    duration: '10h 30m',
    durationMins: 630,
    stops: '1 stop (AMS)',
    stopsCount: 1,
    stopAirport: 'Amsterdam (AMS) · 1h 20m layover',
    selfTransfer: true,
    arrTime: '11:45',
    arrTerminal: 'Terminal 4',
    priceInr: 29150,
    rating: 4.6,
    tags: ['Baggage included', 'Free Messaging Wifi'],
    baggage: '7 kg Cabin + 23 kg Checked',
    providersCount: 18,
    primaryProvider: 'Expedia',
    amenities: { wifi: true, meal: true, seatPitch: '31 in', power: true, entertainment: true },
  },
  {
    id: 'sky-akasa-qp1382',
    airline: 'Akasa Air',
    flightNo: 'QP-1382',
    badgeCode: 'QP',
    badgeBg: 'bg-orange-500',
    aircraft: 'Boeing 737 MAX 8',
    depTime: '06:10',
    depTerminal: 'Terminal 1',
    duration: '2h 15m',
    durationMins: 135,
    stops: 'Direct',
    stopsCount: 0,
    arrTime: '08:25',
    arrTerminal: 'Terminal 2',
    priceInr: 3299,
    rating: 4.7,
    tags: ['Cheapest Deal', 'Super Saver'],
    baggage: '7 kg Cabin + 15 kg Checked',
    co2Reduction: '-15% CO₂',
    co2Eco: true,
    isBestFare: true,
    providersCount: 14,
    primaryProvider: 'TripYeah Direct',
    amenities: { wifi: false, meal: false, seatPitch: '30 in', power: true, entertainment: false },
  },
  {
    id: 'sky-indigo-6e2134',
    airline: 'IndiGo',
    flightNo: '6E-2134',
    badgeCode: '6E',
    badgeBg: 'bg-blue-600',
    aircraft: 'Airbus A321neo',
    depTime: '09:20',
    depTerminal: 'Terminal 1D',
    duration: '2h 20m',
    durationMins: 140,
    stops: 'Direct',
    stopsCount: 0,
    arrTime: '11:40',
    arrTerminal: 'Terminal 1',
    priceInr: 3850,
    rating: 4.8,
    tags: ['Popular choice', 'On-Time Punctuality 94%'],
    baggage: '7 kg Cabin + 15 kg Checked',
    co2Reduction: '-18% CO₂',
    co2Eco: true,
    isPopular: true,
    providersCount: 16,
    primaryProvider: 'IndiGo Official',
    amenities: { wifi: false, meal: true, seatPitch: '30 in', power: true, entertainment: false },
  },
  {
    id: 'sky-airindia-ai883',
    airline: 'Air India',
    flightNo: 'AI-883',
    badgeCode: 'AI',
    badgeBg: 'bg-red-600',
    aircraft: 'Airbus A320neo',
    depTime: '11:30',
    depTerminal: 'Terminal 3',
    duration: '2h 10m',
    durationMins: 130,
    stops: 'Direct',
    stopsCount: 0,
    arrTime: '13:40',
    arrTerminal: 'Terminal 2',
    priceInr: 4120,
    rating: 4.6,
    tags: ['Hot Meal Included', 'Free Baggage 15kg'],
    baggage: '7 kg Cabin + 15 kg Checked',
    isFastest: true,
    providersCount: 11,
    primaryProvider: 'MakeMyTrip',
    amenities: { wifi: false, meal: true, seatPitch: '32 in', power: true, entertainment: true },
  },
  {
    id: 'sky-vistara-uk995',
    airline: 'Vistara',
    operatedBy: 'Air India',
    flightNo: 'UK-995',
    badgeCode: 'UK',
    badgeBg: 'bg-purple-800',
    aircraft: 'Airbus A321neo',
    depTime: '14:30',
    depTerminal: 'Terminal 3',
    duration: '2h 15m',
    durationMins: 135,
    stops: 'Direct',
    stopsCount: 0,
    arrTime: '16:45',
    arrTerminal: 'Terminal 2',
    priceInr: 4650,
    rating: 4.9,
    tags: ['Full-Service Luxury', 'Complimentary Dining'],
    baggage: '7 kg Cabin + 15 kg Checked',
    co2Reduction: '-10% CO₂',
    co2Eco: true,
    providersCount: 10,
    primaryProvider: 'Vistara Direct',
    amenities: { wifi: true, meal: true, seatPitch: '32 in', power: true, entertainment: true },
  },
  {
    id: 'sky-spicejet-sg8169',
    airline: 'SpiceJet',
    flightNo: 'SG-8169',
    badgeCode: 'SG',
    badgeBg: 'bg-red-500',
    aircraft: 'Boeing 737-800',
    depTime: '18:15',
    depTerminal: 'Terminal 1B',
    duration: '2h 30m',
    durationMins: 150,
    stops: 'Direct',
    stopsCount: 0,
    arrTime: '20:45',
    arrTerminal: 'Terminal 1',
    priceInr: 3499,
    rating: 4.3,
    tags: ['Evening Flight', 'Budget Friendly'],
    baggage: '7 kg Cabin bag only',
    providersCount: 8,
    primaryProvider: 'EaseMyTrip',
    amenities: { wifi: false, meal: false, seatPitch: '29 in', power: false, entertainment: false },
  },
  {
    id: 'sky-lufthansa-lh400',
    airline: 'Lufthansa',
    flightNo: 'LH-400',
    badgeCode: 'LH',
    badgeBg: 'bg-amber-600',
    aircraft: 'Boeing 747-8 Intercontinental',
    depTime: '13:45',
    depTerminal: 'Terminal 2',
    duration: '11h 10m',
    durationMins: 670,
    stops: '1 stop (FRA)',
    stopsCount: 1,
    stopAirport: 'Frankfurt (FRA) · 1h 45m layover',
    arrTime: '19:55',
    arrTerminal: 'Terminal 1',
    priceInr: 39100,
    rating: 4.7,
    tags: ['Star Alliance', 'German Precision'],
    baggage: '8 kg Cabin + 23 kg Checked',
    providersCount: 15,
    primaryProvider: 'Lufthansa Official',
    amenities: { wifi: true, meal: true, seatPitch: '31 in', power: true, entertainment: true },
  },
];

// Return flights catalog for round-trip pairing
const SKY_RETURN_FLIGHT_CATALOG: SkyscannerFlight[] = [
  {
    id: 'ret-ba-179',
    airline: 'British Airways',
    flightNo: 'BA-179',
    badgeCode: 'BA',
    badgeBg: 'bg-blue-900',
    aircraft: 'Boeing 777-300ER',
    depTime: '18:20',
    depTerminal: 'Terminal 7',
    duration: '7h 05m',
    durationMins: 425,
    stops: 'Direct',
    stopsCount: 0,
    arrTime: '06:25',
    arrTerminal: 'Terminal 5',
    daysLater: 1,
    priceInr: 33100,
    rating: 4.8,
    tags: ['Overnight Return', 'Popular choice'],
    baggage: '7 kg Cabin + 23 kg Checked',
    providersCount: 12,
    primaryProvider: 'British Airways Direct',
    amenities: { wifi: true, meal: true, seatPitch: '31 in', power: true, entertainment: true },
  },
  {
    id: 'ret-norse-n02',
    airline: 'Norse Atlantic',
    flightNo: 'N0-702',
    badgeCode: 'N0',
    badgeBg: 'bg-sky-600',
    aircraft: 'Boeing 787-9 Dreamliner',
    depTime: '18:00',
    depTerminal: 'Terminal 1',
    duration: '7h 40m',
    durationMins: 460,
    stops: 'Direct',
    stopsCount: 0,
    arrTime: '06:40',
    arrTerminal: 'Terminal 3',
    daysLater: 1,
    priceInr: 27200,
    rating: 4.5,
    tags: ['Best Return Fare'],
    baggage: '7 kg Underseat Carry-on',
    providersCount: 9,
    primaryProvider: 'Trip.com & 4 others',
    amenities: { wifi: false, meal: false, seatPitch: '31 in', power: true, entertainment: true },
  },
  {
    id: 'ret-virgin-vs26',
    airline: 'Virgin Atlantic',
    flightNo: 'VS-26',
    badgeCode: 'VS',
    badgeBg: 'bg-red-700',
    aircraft: 'Airbus A350-1000',
    depTime: '21:30',
    depTerminal: 'Terminal 4',
    duration: '6h 55m',
    durationMins: 415,
    stops: 'Direct',
    stopsCount: 0,
    arrTime: '09:25',
    arrTerminal: 'Terminal 3',
    daysLater: 1,
    priceInr: 35100,
    rating: 4.9,
    tags: ['Fastest Return', 'Overnight Flight'],
    baggage: '10 kg Cabin + 23 kg Checked',
    providersCount: 8,
    primaryProvider: 'Virgin Atlantic',
    amenities: { wifi: true, meal: true, seatPitch: '32 in', power: true, entertainment: true },
  },
  {
    id: 'ret-delta-dl48',
    airline: 'Delta Air Lines',
    flightNo: 'DL-48',
    badgeCode: 'DL',
    badgeBg: 'bg-blue-800',
    aircraft: 'Airbus A330-900neo',
    depTime: '16:45',
    depTerminal: 'Terminal 4',
    duration: '11h 10m',
    durationMins: 670,
    stops: '1 stop (AMS)',
    stopsCount: 1,
    stopAirport: 'Amsterdam (AMS) · 1h 30m layover',
    selfTransfer: true,
    arrTime: '08:55',
    arrTerminal: 'Terminal 4',
    daysLater: 1,
    priceInr: 30400,
    rating: 4.6,
    tags: ['Baggage included'],
    baggage: '7 kg Cabin + 23 kg Checked',
    providersCount: 18,
    primaryProvider: 'Expedia',
    amenities: { wifi: true, meal: true, seatPitch: '31 in', power: true, entertainment: true },
  },
  {
    id: 'ret-indigo-6e2135',
    airline: 'IndiGo',
    flightNo: '6E-2135',
    badgeCode: '6E',
    badgeBg: 'bg-blue-600',
    aircraft: 'Airbus A321neo',
    depTime: '16:30',
    depTerminal: 'Terminal 1',
    duration: '2h 20m',
    durationMins: 140,
    stops: 'Direct',
    stopsCount: 0,
    arrTime: '18:50',
    arrTerminal: 'Terminal 1D',
    priceInr: 3950,
    rating: 4.8,
    tags: ['Punctual Return', 'Express Exit'],
    baggage: '7 kg Cabin + 15 kg Checked',
    providersCount: 16,
    primaryProvider: 'IndiGo Official',
    amenities: { wifi: false, meal: true, seatPitch: '30 in', power: true, entertainment: false },
  },
];

const STOP_CITY_LABELS: Record<string, string> = {
  BOM: 'Mumbai (BOM)',
  DEL: 'Delhi (DEL)',
  BLR: 'Bengaluru (BLR)',
  HYD: 'Hyderabad (HYD)',
  MAA: 'Chennai (MAA)',
  CCU: 'Kolkata (CCU)',
  AMD: 'Ahmedabad (AMD)',
  AMS: 'Amsterdam (AMS)',
  FRA: 'Frankfurt (FRA)',
  DXB: 'Dubai (DXB)',
  DOH: 'Doha (DOH)',
  SIN: 'Singapore (SIN)',
  LHR: 'London (LHR)',
  CDG: 'Paris (CDG)',
};

const getReadableStopLabel = (fl: SkyscannerFlight): string => {
  const isDirect = fl.stopsCount === 0 && fl.stops === 'Direct';
  if (isDirect) return 'Direct';

  const rawHub = fl.stopAirport ? fl.stopAirport.split(' · ')[0].trim() : '';
  const fromStopsMatch = fl.stops.match(/\(([^)]+)\)/);
  const candidate = rawHub || (fromStopsMatch ? fromStopsMatch[1].trim() : '');
  const readableHub = STOP_CITY_LABELS[candidate.toUpperCase()] || candidate;
  const countPrefix = fl.stopsCount >= 2 ? `${fl.stopsCount} stops` : '1 stop';

  return readableHub ? `${countPrefix} · ${readableHub}` : fl.stops;
};

export const SkyscannerFlightSearchResults: React.FC<SkyscannerFlightSearchResultsProps> = ({
  fromCity,
  toCity,
  departureDate,
  returnDate = '2026-10-22',
  tripType = 'one-way',
  dummyTripType = 'one-way',
  travellers = 1,
  cabinClass = 'Economy',
  currency,
  onSelectFlightOrStayForCheckout,
  onChangeDepartureDate,
  onChangeReturnDate,
  onChangeFromCity,
  onChangeToCity,
  onChangeTravellers,
  onChangeTripType,
  onChangeDummyTripType,
  onNotify,
  currentCategory,
  onChangeCategory,
}) => {
  // Draft Second-Header State (changes only inside header until Search is clicked)
  const [draftTripType, setDraftTripType] = useState<TripType>(tripType || 'one-way');
  const [draftFromCity, setDraftFromCity] = useState<CityOption>(fromCity);
  const [draftToCity, setDraftToCity] = useState<CityOption>(toCity);
  const [draftDepDate, setDraftDepDate] = useState<string>(departureDate || '2026-10-15');
  const [draftRetDate, setDraftRetDate] = useState<string>(returnDate || '2026-10-19');
  const [draftTravellers, setDraftTravellers] = useState<number>(travellers);
  const [draftCabinClass, setDraftCabinClass] = useState<string>(cabinClass);
  const [draftDirectOnly, setDraftDirectOnly] = useState<boolean>(false);

  // Applied Search State (drives everything below the second header)
  const [appliedTripType, setAppliedTripType] = useState<TripType>(tripType || 'one-way');
  const [appliedFromCity, setAppliedFromCity] = useState<CityOption>(fromCity);
  const [appliedToCity, setAppliedToCity] = useState<CityOption>(toCity);
  const [appliedDepDate, setAppliedDepDate] = useState<string>(departureDate || '2026-10-15');
  const [appliedRetDate, setAppliedRetDate] = useState<string>(returnDate || '2026-10-19');
  const [appliedTravellers, setAppliedTravellers] = useState<number>(travellers);
  const [appliedCabinClass, setAppliedCabinClass] = useState<string>(cabinClass);
  const [appliedDirectOnly, setAppliedDirectOnly] = useState<boolean>(false);

  const isDraftRoundTrip = draftTripType === 'round-trip';
  const isAppliedRoundTrip = appliedTripType === 'round-trip';

  // Sync only when external props change (e.g. navigating from Home page search)
  useEffect(() => {
    if (departureDate) {
      setDraftDepDate(departureDate);
      setAppliedDepDate(departureDate);
    }
  }, [departureDate]);

  useEffect(() => {
    if (returnDate) {
      setDraftRetDate(returnDate);
      setAppliedRetDate(returnDate);
    }
  }, [returnDate]);

  useEffect(() => {
    if (tripType) {
      setDraftTripType(tripType);
      setAppliedTripType(tripType);
    }
  }, [tripType]);

  useEffect(() => {
    setDraftFromCity(fromCity);
    setAppliedFromCity(fromCity);
  }, [fromCity.code, fromCity.city, fromCity.isCountry]);

  useEffect(() => {
    setDraftToCity(toCity);
    setAppliedToCity(toCity);
  }, [toCity.code, toCity.city, toCity.isCountry]);

  useEffect(() => {
    setDraftTravellers(travellers);
    setAppliedTravellers(travellers);
  }, [travellers]);

  useEffect(() => {
    setDraftCabinClass(cabinClass);
    setAppliedCabinClass(cabinClass);
  }, [cabinClass]);

  // Interactive Filter States matching Skyscanner (Sidebar)
  const [selectedStops, setSelectedStops] = useState<string[]>(['direct', '1-stop']);
  const [selectedDepTimes, setSelectedDepTimes] = useState<string[]>([]);
  const [selectedAirlines, setSelectedAirlines] = useState<string[]>([
    'British Airways',
    'Virgin Atlantic',
    'Delta Air Lines',
    'Norse Atlantic',
    'Emirates',
    'Lufthansa',
    'IndiGo',
    'Air India',
    'Vistara',
    'Akasa Air',
    'SpiceJet',
  ]);
  const [greenerOnly, setGreenerOnly] = useState<boolean>(false);
  const [selectedBaggage, setSelectedBaggage] = useState<string[]>([]);
  const [maxDurationMins, setMaxDurationMins] = useState<number | null>(null);
  const [maxLayoverMins, setMaxLayoverMins] = useState<number | null>(null);

  // Sorting (Recommended selected by default on open)
  const [sortBy, setSortBy] = useState<FlightSortOption>('best');
  const [openSortDropdown, setOpenSortDropdown] = useState<boolean>(false);

  // Search Bar Expanders / Dropdowns
  const [openCityPicker, setOpenCityPicker] = useState<'from' | 'to' | null>(null);
  const [openCalendarDropdown, setOpenCalendarDropdown] = useState<'departure' | 'return' | null>(null);
  const [openTravellersDropdown, setOpenTravellersDropdown] = useState<boolean>(false);

  // Pagination / Auto-load on scroll
  const [visibleCount, setVisibleCount] = useState<number>(6);
  const [isLoadingMoreFlights, setIsLoadingMoreFlights] = useState<boolean>(false);
  const scrollSentinelRef = useRef<HTMLDivElement | null>(null);
  const isLoadingMoreRef = useRef<boolean>(false);

  // Aviationstack Live Flights API Integration
  const [liveFlights, setLiveFlights] = useState<SkyscannerFlight[] | null>(null);
  const [liveReturnFlights, setLiveReturnFlights] = useState<SkyscannerFlight[] | null>(null);
  const [isLiveLoading, setIsLiveLoading] = useState<boolean>(false);
  const [isReturnLoading, setIsReturnLoading] = useState<boolean>(false);
  const [liveApiSource, setLiveApiSource] = useState<'aviationstack' | 'verified_schedule' | null>(null);
  const [hasAviationstackKey, setHasAviationstackKey] = useState<boolean>(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>('Just now');

  const fetchLiveFlightsData = async (
    depOverride?: string,
    arrOverride?: string,
    dateOverride?: string
  ) => {
    setIsLiveLoading(true);
    const startedAt = Date.now();
    try {
      const depCode = depOverride || appliedFromCity.code || 'DEL';
      const arrCode = arrOverride || appliedToCity.code || 'BOM';
      const flightDate = dateOverride || appliedDepDate;
      const res = await fetch(
        `/api/flights/live?dep_iata=${encodeURIComponent(depCode)}&arr_iata=${encodeURIComponent(arrCode)}&flight_date=${encodeURIComponent(flightDate)}`
      );
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.flights) && data.flights.length > 0) {
          setLiveFlights(data.flights);
          setLiveApiSource(data.source);
          setHasAviationstackKey(data.hasApiKey);
          setLastRefreshedAt(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
        }
      }
      const elapsed = Date.now() - startedAt;
      if (elapsed < 700) {
        await new Promise((resolve) => setTimeout(resolve, 700 - elapsed));
      }
    } catch (err) {
      console.warn('Live flights API request error:', err);
    } finally {
      setIsLiveLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveFlightsData(appliedFromCity.code, appliedToCity.code, appliedDepDate);
  }, [appliedFromCity.code, appliedToCity.code, appliedDepDate]);

  // Round-Trip Return Flight Live Fetch (reacts immediately to applied return date / route changes)
  useEffect(() => {
    if (!isAppliedRoundTrip) {
      setIsReturnLoading(false);
      return;
    }
    let isCancelled = false;
    const fetchReturnData = async () => {
      setIsReturnLoading(true);
      const startedAt = Date.now();
      try {
        const depCode = appliedToCity.code || 'BOM';
        const arrCode = appliedFromCity.code || 'DEL';
        const res = await fetch(
          `/api/flights/live?dep_iata=${encodeURIComponent(depCode)}&arr_iata=${encodeURIComponent(arrCode)}&flight_date=${encodeURIComponent(appliedRetDate)}`
        );
        if (res.ok) {
          const data = await res.json();
          if (!isCancelled && data && Array.isArray(data.flights) && data.flights.length > 0) {
            setLiveReturnFlights(data.flights);
          }
        }
        const elapsed = Date.now() - startedAt;
        if (!isCancelled && elapsed < 220) {
          await new Promise((resolve) => setTimeout(resolve, 220 - elapsed));
        }
      } catch (err) {
        console.warn('Return flights API fetch note:', err);
      } finally {
        if (!isCancelled) {
          setIsReturnLoading(false);
        }
      }
    };
    fetchReturnData();
    return () => {
      isCancelled = true;
    };
  }, [isAppliedRoundTrip, appliedFromCity.code, appliedToCity.code, appliedRetDate]);

  // Pure UTC-based timezone-safe date shift (±1 day or arbitrary delta)
  const shiftDate = (currentDateStr: string, deltaDays: number, minDateStr?: string): string => {
    if (!currentDateStr) return currentDateStr;
    try {
      const parts = currentDateStr.split('-').map(Number);
      if (parts.length !== 3 || parts.some(isNaN)) return currentDateStr;
      const [y, m, d] = parts;
      const dateObj = new Date(Date.UTC(y, m - 1, d + deltaDays));
      const newY = dateObj.getUTCFullYear();
      const newM = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
      const newD = String(dateObj.getUTCDate()).padStart(2, '0');
      const resultStr = `${newY}-${newM}-${newD}`;

      if (minDateStr && resultStr < minDateStr) {
        return minDateStr;
      }
      return resultStr;
    } catch {
      return currentDateStr;
    }
  };

  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const parts = dateStr.split('-').map(Number);
      if (parts.length === 3 && !parts.some(isNaN)) {
        const [y, m, d] = parts;
        const dateObj = new Date(Date.UTC(y, m - 1, d));
        return dateObj.toLocaleDateString('en-US', {
          timeZone: 'UTC',
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        });
      }
      const d = new Date(dateStr + 'T00:00:00');
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      });
    } catch {
      return dateStr;
    }
  };

  const handlePrevDeparture = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const newD = shiftDate(draftDepDate, -1);
    setDraftDepDate(newD);
    setAppliedDepDate(newD);
    onChangeDepartureDate?.(newD);
  };

  const handleNextDeparture = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const newD = shiftDate(draftDepDate, 1);
    setDraftDepDate(newD);
    setAppliedDepDate(newD);
    onChangeDepartureDate?.(newD);
    if (isDraftRoundTrip && draftRetDate < newD) {
      const newR = shiftDate(newD, 3);
      setDraftRetDate(newR);
      if (isAppliedRoundTrip) {
        setAppliedRetDate(newR);
        onChangeReturnDate?.(newR);
      }
    }
  };

  const handlePrevReturn = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const targetBase = draftRetDate || shiftDate(draftDepDate, 4);
    const newR = shiftDate(targetBase, -1, draftDepDate);
    setDraftRetDate(newR);
    if (isAppliedRoundTrip) {
      setAppliedRetDate(newR);
      onChangeReturnDate?.(newR);
    }
  };

  const handleNextReturn = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const targetBase = draftRetDate || shiftDate(draftDepDate, 4);
    const newR = shiftDate(targetBase, 1);
    setDraftRetDate(newR);
    if (isAppliedRoundTrip) {
      setAppliedRetDate(newR);
      onChangeReturnDate?.(newR);
    }
  };

  const activeFlightPool = useMemo(
    () => (liveFlights && liveFlights.length > 0 ? liveFlights : SKY_FLIGHT_CATALOG),
    [liveFlights]
  );

  const availableAirlines = useMemo(
    () => getAvailableAirlinesFromPool(activeFlightPool),
    [activeFlightPool]
  );

  const availableAirlineNames = useMemo(
    () => availableAirlines.map((a) => a.name),
    [availableAirlines]
  );

  useEffect(() => {
    setSelectedAirlines(availableAirlineNames);
  }, [availableAirlineNames]);

  useEffect(() => {
    setMaxDurationMins(null);
    setMaxLayoverMins(null);
    setVisibleCount(6);
    setIsLoadingMoreFlights(false);
    isLoadingMoreRef.current = false;
  }, [appliedFromCity.code, appliedToCity.code]);

  const effectiveMaxDurationMins =
    maxDurationMins === null
      ? DURATION_SLIDER_MAX_MINS
      : Math.min(
          DURATION_SLIDER_MAX_MINS,
          Math.max(DURATION_SLIDER_MIN_MINS, maxDurationMins)
        );

  const effectiveMaxLayoverMins =
    maxLayoverMins === null
      ? DURATION_SLIDER_MAX_MINS
      : Math.min(
          DURATION_SLIDER_MAX_MINS,
          Math.max(DURATION_SLIDER_MIN_MINS, maxLayoverMins)
        );

  const durationRangeSpan = DURATION_SLIDER_MAX_MINS - DURATION_SLIDER_MIN_MINS;
  const durationPct = Math.min(
    100,
    Math.max(
      0,
      ((effectiveMaxDurationMins - DURATION_SLIDER_MIN_MINS) / durationRangeSpan) * 100
    )
  );

  const layoverPct = Math.min(
    100,
    Math.max(
      0,
      ((effectiveMaxLayoverMins - DURATION_SLIDER_MIN_MINS) / durationRangeSpan) * 100
    )
  );

  // Filtered & Sorted Flights (uses applied search state only)
  const filteredFlights = useMemo(() => {
    let list = activeFlightPool.filter((fl) => {
      // Direct only toggle (applied only after clicking Search)
      if (appliedDirectOnly && fl.stops !== 'Direct') return false;

      // Stops filter
      if (selectedStops.length > 0) {
        const isDir = fl.stops === 'Direct';
        const isOne = fl.stops.includes('1 stop');
        const isTwo = fl.stopsCount >= 2;
        const matchDir = selectedStops.includes('direct') && isDir;
        const matchOne = selectedStops.includes('1-stop') && isOne;
        const matchTwo = selectedStops.includes('2-stops') && isTwo;
        if (!matchDir && !matchOne && !matchTwo) return false;
      }

      // Airlines filter (only filter airlines available in the active pool)
      if (selectedAirlines.length === 0) {
        return false;
      }
      if (availableAirlineNames.includes(fl.airline) && !selectedAirlines.includes(fl.airline)) {
        return false;
      }

      // Greener flights
      if (greenerOnly && !fl.co2Eco) {
        return false;
      }

      // Baggage filter (sidebar)
      if (!matchesSidebarBaggageFilters(fl.baggage, selectedBaggage)) {
        return false;
      }

      // Duration & Layover duration filters
      if (!matchesDurationFilters(fl, maxDurationMins, maxLayoverMins)) {
        return false;
      }

      // Departure times
      if (selectedDepTimes.length > 0) {
        const hour = parseInt(fl.depTime.split(':')[0], 10);
        const isMorning = hour >= 6 && hour < 12;
        const isAfternoon = hour >= 12 && hour < 18;
        const isEvening = hour >= 18 || hour < 6;
        const matchMorn = selectedDepTimes.includes('morning') && isMorning;
        const matchAft = selectedDepTimes.includes('afternoon') && isAfternoon;
        const matchEve = selectedDepTimes.includes('evening') && isEvening;
        if (!matchMorn && !matchAft && !matchEve) return false;
      }

      return true;
    });

    // Sorting
    return sortFlightsByOption(list, sortBy);
  }, [activeFlightPool, availableAirlineNames, appliedDirectOnly, selectedStops, selectedAirlines, greenerOnly, selectedBaggage, maxDurationMins, maxLayoverMins, selectedDepTimes, sortBy]);

  useEffect(() => {
    const sentinel = scrollSentinelRef.current;
    if (!sentinel || isLiveLoading || isReturnLoading || visibleCount >= filteredFlights.length) {
      return;
    }

    let timerId: number | undefined;
    const triggerLoadMore = () => {
      if (isLoadingMoreRef.current) return;
      isLoadingMoreRef.current = true;
      setIsLoadingMoreFlights(true);
      timerId = window.setTimeout(() => {
        setVisibleCount((prev) => Math.min(filteredFlights.length, prev + 6));
        setIsLoadingMoreFlights(false);
        isLoadingMoreRef.current = false;
      }, 320);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          triggerLoadMore();
        }
      },
      { rootMargin: '240px 0px' }
    );

    observer.observe(sentinel);
    return () => {
      observer.disconnect();
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
        isLoadingMoreRef.current = false;
        setIsLoadingMoreFlights(false);
      }
    };
  }, [visibleCount, filteredFlights.length, isLiveLoading, isReturnLoading]);

  const destinationHotels = useMemo(
    () => getDestinationHotelsMetadata(appliedToCity.city, appliedToCity.code),
    [appliedToCity.city, appliedToCity.code]
  );

  // Handlers
  const handleResetFilters = () => {
    setDraftDirectOnly(false);
    setAppliedDirectOnly(false);
    setSelectedStops(['direct', '1-stop']);
    setSelectedDepTimes([]);
    setSelectedBaggage([]);
    setMaxDurationMins(null);
    setMaxLayoverMins(null);
    setSelectedAirlines(availableAirlineNames);
    setGreenerOnly(false);
    onNotify('Filters Reset', 'All airline and timing filters have been restored.', 'info');
  };

  const handleSwapCities = () => {
    const nextFrom = draftToCity;
    const nextTo = draftFromCity;
    setDraftFromCity(nextFrom);
    setDraftToCity(nextTo);
  };

  const getCabinMultiplier = (cabin: string): number => {
    switch (cabin) {
      case 'Premium Eco':
        return 1.45;
      case 'Business':
        return 2.4;
      case 'First Class':
        return 3.5;
      default:
        return 1;
    }
  };

  const hasPendingHeaderChange =
    hasCityOptionChanged(draftFromCity, appliedFromCity) ||
    hasCityOptionChanged(draftToCity, appliedToCity) ||
    draftTravellers !== appliedTravellers ||
    draftCabinClass !== appliedCabinClass ||
    draftTripType !== appliedTripType;

  const handleApplyTravellerSearch = () => {
    setOpenTravellersDropdown(false);
    setOpenCityPicker(null);
    setOpenCalendarDropdown(null);

    const fromChanged = hasCityOptionChanged(draftFromCity, appliedFromCity);
    const toChanged = hasCityOptionChanged(draftToCity, appliedToCity);

    setAppliedTripType(draftTripType);
    setAppliedFromCity(draftFromCity);
    setAppliedToCity(draftToCity);
    setAppliedDepDate(draftDepDate);
    setAppliedRetDate(draftRetDate);
    setAppliedTravellers(draftTravellers);
    setAppliedCabinClass(draftCabinClass);
    setAppliedDirectOnly(draftDirectOnly);

    if (fromChanged) {
      onChangeFromCity?.(draftFromCity);
    }
    if (toChanged) {
      onChangeToCity?.(draftToCity);
    }
    onChangeTripType?.(draftTripType);
    onChangeReturnDate?.(draftRetDate);
    onChangeTravellers?.(draftTravellers, draftCabinClass);
    if (!draftFromCity.isCountry && !draftToCity.isCountry) {
      fetchLiveFlightsData(draftFromCity.code, draftToCity.code, draftDepDate);
    }
  };

  const handleSelectFlight = (flight: SkyscannerFlight, returnFlight?: SkyscannerFlight) => {
    const cabinMult = getCabinMultiplier(appliedCabinClass);
    const baseFare = returnFlight
      ? flight.priceInr + returnFlight.priceInr
      : flight.priceInr;
    const totalFare = Math.round(baseFare * cabinMult) * appliedTravellers;

    const itemTitle = returnFlight
      ? `${flight.airline} (${flight.flightNo}) + ${returnFlight.airline} (${returnFlight.flightNo})`
      : `${flight.airline} ${flight.flightNo}`;

    onSelectFlightOrStayForCheckout({
      title: itemTitle,
      code: returnFlight ? `${flight.id}-${returnFlight.id}` : flight.id,
      depTime: returnFlight ? `${flight.depTime} (Out) / ${returnFlight.depTime} (Ret)` : flight.depTime,
      arrTime: returnFlight ? `${flight.arrTime} / ${returnFlight.arrTime}` : flight.arrTime,
      duration: returnFlight ? `Out: ${flight.duration} · Ret: ${returnFlight.duration}` : flight.duration,
      priceInr: totalFare,
      category: 'flights',
      airline: returnFlight ? `${flight.airline} + ${returnFlight.airline}` : flight.airline,
      flightNo: returnFlight ? `${flight.flightNo} + ${returnFlight.flightNo}` : flight.flightNo,
      cabinClass: appliedCabinClass || 'Economy',
      fromCity: `${appliedFromCity.city} (${appliedFromCity.code})`,
      toCity: `${appliedToCity.city} (${appliedToCity.code})`,
      travelDate: appliedDepDate,
      returnDate: isAppliedRoundTrip ? appliedRetDate : undefined,
      travellers: appliedTravellers,
      isRoundTrip: isAppliedRoundTrip,
      outboundFlight: flight,
      returnFlight: returnFlight,
    });
  };

  // Best / Cheapest / Fastest values for top summary tabs
  const summaryMetrics = useMemo(() => {
    const cabinMult = getCabinMultiplier(appliedCabinClass);
    const scaleFare = (baseInr: number) => Math.round(baseInr * cabinMult) * appliedTravellers;

    if (filteredFlights.length === 0) {
      return {
        best: { price: scaleFare(3850), duration: '2h 15m avg' },
        cheapest: { price: scaleFare(3299), duration: '2h 20m avg' },
        fastest: { price: scaleFare(4120), duration: '2h 10m avg' },
      };
    }
    const cheapestFlight = [...filteredFlights].sort((a, b) => a.priceInr - b.priceInr)[0];
    const fastestFlight = [...filteredFlights].sort((a, b) => a.durationMins - b.durationMins)[0];
    const bestFlight = filteredFlights.find((f) => f.isPopular) || filteredFlights[0];

    return {
      best: { price: scaleFare(bestFlight.priceInr), duration: bestFlight.duration },
      cheapest: { price: scaleFare(cheapestFlight.priceInr), duration: cheapestFlight.duration },
      fastest: { price: scaleFare(fastestFlight.priceInr), duration: fastestFlight.duration },
    };
  }, [filteredFlights, appliedCabinClass, appliedTravellers]);

  return (
    <div className="bg-[#f1f5f9] min-h-screen text-slate-800 pb-20 font-sans">
      {/* ===================================================================
          1. SEAMLESS OCEAN-NAVY FLIGHT SEARCH HEADER
      =================================================================== */}
      <section className="bg-gradient-to-b from-[#05203c] via-[#072a4f] to-[#0a3666] pt-[74px] pb-6 relative shadow-md">
        <div className="w-full px-3 sm:px-5 lg:px-6">
          {/* Top Compact Trip Controls Row (Directly on Ocean Navy Header) */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Trip Type Segmented Control */}
              <div className="inline-flex rounded-xl p-1 bg-white/10 border border-white/15 backdrop-blur-xs">
                <button
                  type="button"
                  onClick={() => {
                    setDraftTripType('one-way');
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    draftTripType === 'one-way'
                      ? 'bg-white text-[#05203c] shadow-xs'
                      : 'text-white/85 hover:text-white'
                  }`}
                >
                  One Way
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftTripType('round-trip');
                    if (!draftRetDate || draftRetDate <= draftDepDate) {
                      const nextRet = shiftDate(draftDepDate, 4);
                      setDraftRetDate(nextRet);
                    }
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    draftTripType === 'round-trip'
                      ? 'bg-white text-[#05203c] shadow-xs'
                      : 'text-white/85 hover:text-white'
                  }`}
                >
                  Round Trip
                </button>
              </div>

              {/* Travellers & Cabin Class Dropdown Trigger */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenTravellersDropdown(!openTravellersDropdown)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/15 bg-white/10 hover:bg-white/18 text-white font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                >
                  <span>
                    {draftTravellers} Adult{draftTravellers > 1 ? 's' : ''} · {draftCabinClass}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-white/75" />
                </button>

                {openTravellersDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setOpenTravellersDropdown(false)}
                    />
                    <div className="absolute left-0 top-full mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-xl p-4 z-50 space-y-4 text-slate-800 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 text-xs">Travelers</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const nextCount = Math.max(1, draftTravellers - 1);
                            setDraftTravellers(nextCount);
                          }}
                          className="w-7 h-7 rounded-lg border border-slate-300 flex items-center justify-center font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-bold text-sm w-4 text-center tabular-nums">{draftTravellers}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const nextCount = Math.min(9, draftTravellers + 1);
                            setDraftTravellers(nextCount);
                          }}
                          className="w-7 h-7 rounded-lg border border-slate-300 flex items-center justify-center font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-bold text-slate-600 mb-1.5">Cabin Class</span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {['Economy', 'Premium Eco', 'Business', 'First Class'].map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => {
                              setDraftCabinClass(c);
                              setOpenTravellersDropdown(false);
                            }}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left transition-colors cursor-pointer ${
                              draftCabinClass === c
                                ? 'bg-blue-600 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  </>
                )}
              </div>

              {/* Compact Icon-Only Search Button right after Travellers / Cabin Class */}
              <button
                type="button"
                onClick={handleApplyTravellerSearch}
                title="Search flights with selected trip type, travelers & cabin class"
                aria-label="Search flights"
                className={`w-[34px] h-[34px] rounded-xl flex items-center justify-center transition-all cursor-pointer shrink-0 active:scale-95 ${
                  hasPendingHeaderChange
                    ? 'bg-white text-[#05203c] shadow-md ring-2 ring-sky-300/80 hover:bg-blue-50 scale-105'
                    : 'bg-white hover:bg-blue-50 text-[#05203c] shadow-xs border border-white/80'
                }`}
              >
                <Search className={`w-3.5 h-3.5 stroke-[2.25] ${isLiveLoading ? 'animate-pulse' : ''}`} />
              </button>
            </div>

            {/* Direct Flights Only Checkbox */}
            <label className="flex items-center gap-2 text-xs font-semibold text-white/90 hover:text-white cursor-pointer select-none whitespace-nowrap shrink-0">
              <input
                type="checkbox"
                checked={draftDirectOnly}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setDraftDirectOnly(checked);
                  setAppliedDirectOnly(checked);
                }}
                className="w-4 h-4 rounded text-blue-500 focus:ring-blue-400 accent-blue-500 cursor-pointer"
              />
              <span>Direct flights only</span>
            </label>
          </div>

          {/* Single Unified Greyish-Blue Search Box (Only Arrow Buttons Have Boxes) */}
          <div className="rounded-2xl p-1.5 bg-[#cfdce9] border border-white/30 shadow-lg">
            <div className="flex flex-col lg:flex-row items-stretch">
              {/* Route: FROM & TO with Swap button */}
              <div className="flex flex-col sm:flex-row items-stretch relative lg:flex-[2] min-w-0">
                {/* FROM */}
                <div className="relative flex-1 min-w-0">
                  <div
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={() => {
                      setOpenCalendarDropdown(null);
                      setOpenTravellersDropdown(false);
                      setOpenCityPicker(openCityPicker === 'from' ? null : 'from');
                    }}
                    className="px-4 py-2 rounded-xl hover:bg-white/35 cursor-pointer transition-colors h-[56px] flex flex-col justify-center"
                  >
                    <div className="text-[11px] font-semibold text-slate-600 leading-none">From</div>
                    <div className="flex items-baseline gap-1.5 mt-1 truncate">
                      <span className="font-bold text-slate-900 text-sm sm:text-[15px] truncate">{draftFromCity.city}</span>
                      <span className="font-bold text-xs font-mono text-slate-600 shrink-0">{getDisplayLocationCode(draftFromCity)}</span>
                    </div>
                  </div>

                  <AirportAutocompleteDropdown
                    label="From"
                    selectedCity={draftFromCity}
                    onSelectCity={(c) => {
                      setDraftFromCity(c);
                      setOpenCityPicker(null);
                    }}
                    isOpen={openCityPicker === 'from'}
                    onClose={() => setOpenCityPicker(null)}
                    align="left"
                    allowCountrySelection={true}
                  />
                </div>

                {/* Swap Button (no divider line behind it) */}
                <div className="shrink-0 flex items-center justify-center sm:-mx-3.5 z-10 my-0.5 sm:my-0">
                  <button
                    type="button"
                    onClick={handleSwapCities}
                    title="Swap From and To"
                    aria-label="Swap From and To cities"
                    className="w-7 h-7 rounded-full bg-white/90 hover:bg-white border border-slate-300/80 text-slate-700 hover:text-blue-700 flex items-center justify-center transition-all cursor-pointer shadow-xs hover:scale-105 active:scale-95"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* TO */}
                <div className="relative flex-1 min-w-0">
                  <div
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={() => {
                      setOpenCalendarDropdown(null);
                      setOpenTravellersDropdown(false);
                      setOpenCityPicker(openCityPicker === 'to' ? null : 'to');
                    }}
                    className="px-4 py-2 rounded-xl hover:bg-white/35 cursor-pointer transition-colors h-[56px] flex flex-col justify-center sm:pl-6"
                  >
                    <div className="text-[11px] font-semibold text-slate-600 leading-none">To</div>
                    <div className="flex items-baseline gap-1.5 mt-1 truncate">
                      <span className="font-bold text-slate-900 text-sm sm:text-[15px] truncate">{draftToCity.city}</span>
                      <span className="font-bold text-xs font-mono text-slate-600 shrink-0">{getDisplayLocationCode(draftToCity)}</span>
                    </div>
                  </div>

                  <AirportAutocompleteDropdown
                    label="To"
                    selectedCity={draftToCity}
                    onSelectCity={(c) => {
                      setDraftToCity(c);
                      setOpenCityPicker(null);
                    }}
                    isOpen={openCityPicker === 'to'}
                    onClose={() => setOpenCityPicker(null)}
                    align="left"
                    allowCountrySelection={true}
                  />
                </div>
              </div>

              {/* Divider between Route and Dates */}
              <div className="h-px lg:h-auto lg:w-px bg-slate-400/45 mx-2 my-1 lg:my-2 lg:mx-1.5 shrink-0" />

              {/* Dates: Departure (+ Return in Round Trip) — equal 1:1 width with From and To */}
              <div
                className={`flex flex-col sm:flex-row items-stretch min-w-0 ${
                  isDraftRoundTrip ? 'lg:flex-[2]' : 'lg:flex-1'
                }`}
              >
                {/* Departure Date */}
                <div className="relative flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 h-[56px] px-1">
                    <button
                      type="button"
                      onClick={handlePrevDeparture}
                      title="Previous Day"
                      aria-label="Previous departure day"
                      className="w-9 h-10 sm:w-10 sm:h-11 rounded-xl border border-slate-300/75 bg-white hover:bg-slate-50 hover:border-slate-400 text-slate-700 hover:text-[#072a4f] flex items-center justify-center transition-all cursor-pointer shrink-0 active:scale-95 shadow-xs"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenCityPicker(null);
                        setOpenTravellersDropdown(false);
                        setOpenCalendarDropdown(openCalendarDropdown === 'departure' ? null : 'departure');
                      }}
                      className="flex-1 min-w-0 h-full px-2 rounded-xl hover:bg-white/35 transition-colors cursor-pointer select-none flex items-center justify-center gap-2 text-slate-900 hover:text-[#072a4f]"
                      title="Click to open calendar"
                    >
                      <Calendar className="w-4 h-4 text-[#072a4f] shrink-0" />
                      <span className="font-bold text-xs sm:text-sm text-slate-900 tabular-nums whitespace-nowrap truncate">
                        {formatDisplayDate(draftDepDate)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleNextDeparture}
                      title="Next Day"
                      aria-label="Next departure day"
                      className="w-9 h-10 sm:w-10 sm:h-11 rounded-xl border border-slate-300/75 bg-white hover:bg-slate-50 hover:border-slate-400 text-slate-700 hover:text-[#072a4f] flex items-center justify-center transition-all cursor-pointer shrink-0 active:scale-95 shadow-xs"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {openCalendarDropdown === 'departure' && (
                    <NormalCalendarDropdown
                      selectedDate={draftDepDate}
                      minDate="2026-01-01"
                      onSelectDate={(newDate) => {
                        setDraftDepDate(newDate);
                        setAppliedDepDate(newDate);
                        onChangeDepartureDate?.(newDate);
                        if (isDraftRoundTrip && draftRetDate < newDate) {
                          const nextRet = shiftDate(newDate, 3);
                          setDraftRetDate(nextRet);
                          if (isAppliedRoundTrip) {
                            setAppliedRetDate(nextRet);
                            onChangeReturnDate?.(nextRet);
                          }
                        }
                        setOpenCalendarDropdown(null);
                      }}
                      onClose={() => setOpenCalendarDropdown(null)}
                      alignRight={false}
                    />
                  )}
                </div>

                {/* Return Date (shown in Round Trip mode) */}
                {isDraftRoundTrip && (
                  <>
                    <div className="h-px sm:h-auto sm:w-px bg-slate-400/45 mx-2 my-1 sm:my-2 sm:mx-1 shrink-0" />
                    <div className="relative flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 h-[56px] px-1">
                        <button
                          type="button"
                          onClick={handlePrevReturn}
                          title="Previous Day"
                          aria-label="Previous return day"
                          className="w-9 h-10 sm:w-10 sm:h-11 rounded-xl border border-slate-300/75 bg-white hover:bg-slate-50 hover:border-slate-400 text-slate-700 hover:text-[#072a4f] flex items-center justify-center transition-all cursor-pointer shrink-0 active:scale-95 shadow-xs"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenCityPicker(null);
                            setOpenTravellersDropdown(false);
                            setOpenCalendarDropdown(openCalendarDropdown === 'return' ? null : 'return');
                          }}
                          className="flex-1 min-w-0 h-full px-2 rounded-xl hover:bg-white/35 transition-colors cursor-pointer select-none flex items-center justify-center gap-2 text-slate-900 hover:text-[#072a4f]"
                          title="Click to open calendar"
                        >
                          <Calendar className="w-4 h-4 text-[#072a4f] shrink-0" />
                          <span className="font-bold text-xs sm:text-sm text-slate-900 tabular-nums whitespace-nowrap truncate">
                            {formatDisplayDate(draftRetDate)}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={handleNextReturn}
                          title="Next Day"
                          aria-label="Next return day"
                          className="w-9 h-10 sm:w-10 sm:h-11 rounded-xl border border-slate-300/75 bg-white hover:bg-slate-50 hover:border-slate-400 text-slate-700 hover:text-[#072a4f] flex items-center justify-center transition-all cursor-pointer shrink-0 active:scale-95 shadow-xs"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      {openCalendarDropdown === 'return' && (
                        <NormalCalendarDropdown
                          selectedDate={draftRetDate}
                          minDate={draftDepDate}
                          onSelectDate={(newDate) => {
                            setDraftRetDate(newDate);
                            if (isAppliedRoundTrip) {
                              setAppliedRetDate(newDate);
                              onChangeReturnDate?.(newDate);
                            }
                            setOpenCalendarDropdown(null);
                          }}
                          onClose={() => setOpenCalendarDropdown(null)}
                          alignRight={true}
                        />
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          2. THREE-COLUMN CONTENT AREA (Filters + Results + Vertical Ads)
      =================================================================== */}
      <main className="w-full px-3 sm:px-5 lg:px-6 py-5">
        <div className="grid grid-cols-1 lg:grid-cols-[245px_minmax(0,1fr)_210px] xl:grid-cols-[270px_minmax(0,1fr)_240px] gap-4 xl:gap-5 items-start">
          {/* ===============================================================
              LEFT COLUMN: FILTERS SIDEBAR (OPEN ON GREY PAGE - NO BOX)
          =============================================================== */}
          <aside className="flex flex-col gap-5 min-w-0 lg:self-stretch">
            {/* Hotel & Flight Advertisement Slideshow */}
            <FlightOffersSlideshow onNotify={onNotify} />

            {/* Sidebar Controls (Cleanly on grey background, no "Filters" heading or box) */}
            <div className="space-y-5 px-1">
              {/* 1. STOPS with Reset link */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    STOPS
                  </span>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="text-xs text-blue-700 hover:text-blue-800 font-bold cursor-pointer"
                  >
                    Reset all
                  </button>
                </div>
                <div className="space-y-2 text-xs">
                  {[
                    { id: 'direct', label: 'Direct', price: 3299 },
                    { id: '1-stop', label: '1 Stop', price: 3850 },
                    { id: '2-stops', label: '2+ Stops', price: 5100 },
                  ].map((s) => {
                    const checked = selectedStops.includes(s.id);
                    return (
                      <label key={s.id} className="flex items-center justify-between cursor-pointer select-none py-1">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              if (checked) {
                                setSelectedStops(selectedStops.filter((x) => x !== s.id));
                              } else {
                                setSelectedStops([...selectedStops, s.id]);
                              }
                            }}
                            className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                          />
                          <span className="font-semibold text-slate-800">{s.label}</span>
                        </div>
                        <span className="font-price text-slate-900 font-medium">
                          {formatPrice(s.price, currency)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* 2. DEPARTURE TIMES */}
              <div className="pt-3 border-t border-slate-300/70">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    DEPARTURE TIMES
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">Outbound</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'morning', label: 'Morning', hours: '06:00-12:00', icon: Sun },
                    { id: 'afternoon', label: 'Afternoon', hours: '12:00-18:00', icon: Sun },
                    { id: 'evening', label: 'Evening', hours: '18:00-00:00', icon: Moon },
                  ].map((slot) => {
                    const Icon = slot.icon;
                    const active = selectedDepTimes.includes(slot.id);
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          if (active) {
                            setSelectedDepTimes(selectedDepTimes.filter((x) => x !== slot.id));
                          } else {
                            setSelectedDepTimes([...selectedDepTimes, slot.id]);
                          }
                        }}
                        className={`p-2 rounded-xl text-center transition-all cursor-pointer border ${
                          active
                            ? 'bg-blue-500/12 hover:bg-blue-500/18 text-blue-700 border-blue-600 shadow-2xs'
                            : 'bg-slate-200/80 hover:bg-slate-200 text-slate-800 border-slate-300/80'
                        }`}
                      >
                        <Icon className={`w-3.5 h-3.5 mx-auto mb-1 ${active ? 'text-blue-600' : ''}`} />
                        <div className="text-[11px] font-bold leading-tight">{slot.label}</div>
                        <div className={`text-[9px] font-medium ${active ? 'text-blue-700' : 'text-slate-500'}`}>
                          {slot.hours}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. DURATION (Flight duration & Layover duration sliders with airplane handles) */}
              <div className="pt-3 border-t border-slate-300/70 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    DURATION
                  </span>
                  {(maxDurationMins !== null || maxLayoverMins !== null) && (
                    <button
                      type="button"
                      onClick={() => {
                        setMaxDurationMins(null);
                        setMaxLayoverMins(null);
                      }}
                      className="text-[11px] font-bold text-blue-700 hover:text-blue-800 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Strip 1: Flight Duration */}
                <div className="space-y-1">
                  <span className="block text-xs font-semibold text-slate-800">
                    Flight duration
                  </span>
                  <div className="relative h-7 flex items-center select-none">
                    <div className="w-full h-1 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-l-full"
                        style={{
                          width:
                            durationPct <= 0
                              ? '0px'
                              : `calc(8px + (100% - 16px) * ${durationPct / 100} - 1px)`,
                        }}
                      />
                    </div>
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-none"
                      style={{
                        left: `calc(8px + (100% - 16px) * ${durationPct / 100})`,
                      }}
                    >
                      <FlightTrackPlaneIcon
                        className="w-[19px] h-[19px] text-blue-600 drop-shadow-[0_1px_2px_rgba(37,99,235,0.18)]"
                        strokeWidth={1.45}
                        fill="#ffffff"
                      />
                    </div>
                    <input
                      type="range"
                      min={DURATION_SLIDER_MIN_MINS}
                      max={DURATION_SLIDER_MAX_MINS}
                      step={DURATION_SLIDER_STEP_MINS}
                      value={effectiveMaxDurationMins}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setMaxDurationMins(
                          val >= DURATION_SLIDER_MAX_MINS ? null : val
                        );
                      }}
                      aria-label="Maximum flight duration"
                      data-testid="flight-duration-slider"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-grab active:cursor-grabbing z-10"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-medium tabular-nums">
                    <span
                      className={
                        effectiveMaxDurationMins === DURATION_SLIDER_MIN_MINS
                          ? 'font-bold text-blue-700'
                          : 'text-slate-500'
                      }
                    >
                      1h
                    </span>
                    {effectiveMaxDurationMins > DURATION_SLIDER_MIN_MINS &&
                      effectiveMaxDurationMins < DURATION_SLIDER_MAX_MINS && (
                        <span className="font-bold text-blue-700">
                          {formatDurationHoursLabel(effectiveMaxDurationMins)}
                        </span>
                      )}
                    <span
                      className={
                        effectiveMaxDurationMins === DURATION_SLIDER_MAX_MINS
                          ? 'font-bold text-blue-700'
                          : 'text-slate-500'
                      }
                    >
                      24h
                    </span>
                  </div>
                </div>

                {/* Strip 2: Layover Duration */}
                <div className="space-y-1">
                  <span className="block text-xs font-semibold text-slate-800">
                    Layover duration
                  </span>
                  <div className="relative h-7 flex items-center select-none">
                    <div className="w-full h-1 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-l-full"
                        style={{
                          width:
                            layoverPct <= 0
                              ? '0px'
                              : `calc(8px + (100% - 16px) * ${layoverPct / 100} - 1px)`,
                        }}
                      />
                    </div>
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-none"
                      style={{
                        left: `calc(8px + (100% - 16px) * ${layoverPct / 100})`,
                      }}
                    >
                      <FlightTrackPlaneIcon
                        className="w-[19px] h-[19px] text-blue-600 drop-shadow-[0_1px_2px_rgba(37,99,235,0.18)]"
                        strokeWidth={1.45}
                        fill="#ffffff"
                      />
                    </div>
                    <input
                      type="range"
                      min={DURATION_SLIDER_MIN_MINS}
                      max={DURATION_SLIDER_MAX_MINS}
                      step={DURATION_SLIDER_STEP_MINS}
                      value={effectiveMaxLayoverMins}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setMaxLayoverMins(
                          val >= DURATION_SLIDER_MAX_MINS ? null : val
                        );
                      }}
                      aria-label="Maximum layover duration"
                      data-testid="layover-duration-slider"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-grab active:cursor-grabbing z-10"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-medium tabular-nums">
                    <span
                      className={
                        effectiveMaxLayoverMins === DURATION_SLIDER_MIN_MINS
                          ? 'font-bold text-blue-700'
                          : 'text-slate-500'
                      }
                    >
                      1h
                    </span>
                    {effectiveMaxLayoverMins > DURATION_SLIDER_MIN_MINS &&
                      effectiveMaxLayoverMins < DURATION_SLIDER_MAX_MINS && (
                        <span className="font-bold text-blue-700">
                          {formatDurationHoursLabel(effectiveMaxLayoverMins)}
                        </span>
                      )}
                    <span
                      className={
                        effectiveMaxLayoverMins === DURATION_SLIDER_MAX_MINS
                          ? 'font-bold text-blue-700'
                          : 'text-slate-500'
                      }
                    >
                      24h
                    </span>
                  </div>
                </div>
              </div>

              {/* 4. AIRLINES (Available Airlines Only) */}
              <div className="pt-3 border-t border-slate-300/70">
                <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                  AIRLINES
                </span>
                <div className="space-y-2 text-xs" data-testid="sidebar-airlines-list">
                  {availableAirlines.map((air) => {
                    const checked = selectedAirlines.includes(air.name);
                    return (
                      <label key={air.name} className="flex items-center justify-between cursor-pointer select-none py-0.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              if (checked) {
                                setSelectedAirlines(selectedAirlines.filter((x) => x !== air.name));
                              } else {
                                setSelectedAirlines([...selectedAirlines, air.name]);
                              }
                            }}
                            className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer shrink-0"
                          />
                          <AirlineLogoSvg airline={air.name} className="w-5 h-5 shrink-0" />
                          <span className="font-semibold text-slate-800 truncate">{air.name}</span>
                        </div>
                        <span className="font-price text-slate-900 font-medium shrink-0 ml-2">
                          {formatPrice(air.price, currency)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* 4. BAGGAGE */}
              <div className="pt-3 border-t border-slate-300/70">
                <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                  BAGGAGE
                </span>
                <div className="space-y-2 text-xs">
                  {[
                    { id: 'cabin', label: 'Cabin bag included' },
                    { id: 'checked', label: 'Checked baggage (15kg+)' },
                  ].map((bag) => {
                    const checked = selectedBaggage.includes(bag.id);
                    return (
                      <label key={bag.id} className="flex items-center gap-2.5 cursor-pointer select-none py-0.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            if (checked) {
                              setSelectedBaggage(selectedBaggage.filter((x) => x !== bag.id));
                            } else {
                              setSelectedBaggage([...selectedBaggage, bag.id]);
                            }
                          }}
                          className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                        />
                        <span className="font-semibold text-slate-800">{bag.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* 5. GREENER FLIGHTS */}
              <div className="pt-3.5 border-t border-slate-200/90">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Leaf className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <div className="font-bold text-xs text-slate-900">Greener flights</div>
                      <div className="text-[10px] text-slate-500">Only show flights with lower CO₂ emissions</div>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={greenerOnly}
                      onChange={(e) => setGreenerOnly(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-400 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>
              </div>
            </div>

            {/* Bottom Cabs Advertisement Slideshow */}
            <div className="mt-auto pt-3">
              <CabsOffersSlideshow
                onNotify={onNotify}
                onOpenCabs={() => {
                  onChangeCategory?.('cabs');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>
          </aside>

          {/* ===============================================================
              CENTER COLUMN: RESULTS, TABS & FLIGHT CARDS
          =============================================================== */}
          <div className="min-w-0 space-y-4">
            {/* Results Header: Flying Plane Loader OR Count & Sort Dropdown */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 min-h-[34px]">
              {isLiveLoading || isReturnLoading ? (
                <div
                  data-testid="flight-loading-plane-track"
                  aria-label="Loading flights"
                  className="relative h-7 flex-1 min-w-[200px] max-w-[420px] overflow-hidden flex items-center"
                >
                  <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1.5px] bg-gradient-to-r from-[#cfdce9]/45 via-[#9db4cb]/65 to-transparent rounded-full" />
                  <div className="flight-loading-glider absolute left-0 top-1/2 flex items-center pointer-events-none">
                    <div className="relative flex items-center">
                      <div className="w-24 sm:w-28 h-3 rounded-full bg-gradient-to-r from-transparent via-[#9bb3cb]/35 to-[#557494]/50 blur-[2px] -mr-2" />
                      <div className="absolute right-1.5 -top-0.5 w-16 sm:w-20 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-[#8ca5be]/75 to-[#557494]/90" />
                      <div className="absolute right-1 bottom-0.5 w-12 sm:w-14 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-[#a7bdd3]/65 to-[#557494]/80" />
                    </div>
                    <Plane className="w-5 h-5 text-[#557494] fill-[#557494] rotate-45 shrink-0 drop-shadow-[0_3px_5px_rgba(85,116,148,0.35)]" />
                  </div>
                </div>
              ) : (
                <div>
                  Showing <strong className="text-slate-900">{filteredFlights.length} flights</strong> from{' '}
                  <span className="font-semibold">{appliedFromCity.city}</span> to{' '}
                  <span className="font-semibold">{appliedToCity.city}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenSortDropdown(!openSortDropdown)}
                    className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-200/90 hover:border-slate-300 rounded-xl px-3.5 py-2 shadow-2xs text-xs transition-all cursor-pointer"
                  >
                  <span className="text-slate-500 font-medium">Sort by</span>
                  <span className="font-bold text-slate-900">
                    {sortBy === 'early-departure'
                      ? 'Early Departure'
                      : sortBy === 'late-departure'
                      ? 'Late Departure'
                      : sortBy === 'early-arrival'
                      ? 'Early Arrival'
                      : sortBy === 'late-arrival'
                      ? 'Late Arrival'
                      : sortBy === 'best'
                      ? 'Recommended'
                      : sortBy === 'cheapest'
                      ? 'Cheapest'
                      : 'Fastest'}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-150 ${
                      openSortDropdown ? 'rotate-180 text-slate-800' : ''
                    }`}
                  />
                </button>

                {openSortDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setOpenSortDropdown(false)}
                    />
                    <div className="absolute right-0 top-full mt-1.5 w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-40 animate-in fade-in">
                      {[
                        { id: 'early-departure' as const, label: 'Early Departure' },
                        { id: 'late-departure' as const, label: 'Late Departure' },
                        { id: 'early-arrival' as const, label: 'Early Arrival' },
                        { id: 'late-arrival' as const, label: 'Late Arrival' },
                      ].map((opt) => {
                        const isActive = sortBy === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSortBy(opt.id);
                              setOpenSortDropdown(false);
                            }}
                            className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-blue-50 text-blue-700 font-bold'
                                : 'text-slate-700 font-medium hover:bg-slate-50'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {isActive && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
                </div>
              </div>
            </div>

            {/* Top 3 Summary Cards (Recommended / Cheapest / Fastest) */}
            <div className="grid grid-cols-3 gap-3">
              {/* Recommended */}
              <button
                type="button"
                onClick={() => setSortBy('best')}
                className={`p-3 sm:p-4 rounded-2xl text-left border transition-all cursor-pointer ${
                  sortBy === 'best'
                    ? 'bg-[#b8cadc] border-[#7b93ab] ring-1 ring-[#7b93ab]/40 shadow-xs'
                    : 'bg-white border-slate-200/90 hover:border-slate-300'
                }`}
              >
                <div className={`text-xs font-bold ${sortBy === 'best' ? 'text-slate-900' : 'text-slate-700'}`}>
                  Recommended
                </div>
                <div className="font-price font-medium text-base sm:text-xl text-slate-950 mt-1">
                  {formatPrice(summaryMetrics.best.price, currency)}
                </div>
                <div className={`text-[11px] font-medium ${sortBy === 'best' ? 'text-slate-700' : 'text-slate-500'}`}>
                  {summaryMetrics.best.duration}
                </div>
              </button>

              {/* Cheapest */}
              <button
                type="button"
                onClick={() => setSortBy('cheapest')}
                className={`p-3 sm:p-4 rounded-2xl text-left border transition-all cursor-pointer ${
                  sortBy === 'cheapest'
                    ? 'bg-[#b8cadc] border-[#7b93ab] ring-1 ring-[#7b93ab]/40 shadow-xs'
                    : 'bg-white border-slate-200/90 hover:border-slate-300'
                }`}
              >
                <div className={`text-xs font-bold ${sortBy === 'cheapest' ? 'text-slate-900' : 'text-slate-700'}`}>
                  Cheapest
                </div>
                <div className="font-price font-medium text-base sm:text-xl text-slate-950 mt-1">
                  {formatPrice(summaryMetrics.cheapest.price, currency)}
                </div>
                <div className={`text-[11px] font-medium ${sortBy === 'cheapest' ? 'text-slate-700' : 'text-slate-500'}`}>
                  {summaryMetrics.cheapest.duration}
                </div>
              </button>

              {/* Fastest */}
              <button
                type="button"
                onClick={() => setSortBy('fastest')}
                className={`p-3 sm:p-4 rounded-2xl text-left border transition-all cursor-pointer ${
                  sortBy === 'fastest'
                    ? 'bg-[#b8cadc] border-[#7b93ab] ring-1 ring-[#7b93ab]/40 shadow-xs'
                    : 'bg-white border-slate-200/90 hover:border-slate-300'
                }`}
              >
                <div className={`text-xs font-bold ${sortBy === 'fastest' ? 'text-slate-900' : 'text-slate-700'}`}>
                  Fastest
                </div>
                <div className="font-price font-medium text-base sm:text-xl text-slate-950 mt-1">
                  {formatPrice(summaryMetrics.fastest.price, currency)}
                </div>
                <div className={`text-[11px] font-medium ${sortBy === 'fastest' ? 'text-slate-700' : 'text-slate-500'}`}>
                  {summaryMetrics.fastest.duration}
                </div>
              </button>
            </div>

            {/* Flights Cards List */}
            {isLiveLoading || isReturnLoading ? (
              <div className="space-y-4" data-testid="flight-results-skeleton-list" aria-busy="true">
                {[0, 1, 2].map((skeletonIdx) => (
                  <div
                    key={skeletonIdx}
                    className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col md:flex-row"
                  >
                    <div className="flex-1 min-w-0 px-5 py-5 sm:px-7 sm:py-6">
                      <div className="h-3.5 w-28 hotel-skeleton-shimmer rounded mb-4" />
                      <div className="flex items-center gap-4 sm:gap-5">
                        <div className="w-11 h-11 rounded-xl hotel-skeleton-shimmer shrink-0" />
                        <div className="w-16 space-y-2">
                          <div className="h-5 hotel-skeleton-shimmer rounded" />
                          <div className="h-3 w-10 hotel-skeleton-shimmer rounded" />
                        </div>
                        <div className="flex-1 max-w-[340px] space-y-2 flex flex-col items-center">
                          <div className="h-3 w-12 hotel-skeleton-shimmer rounded" />
                          <div className="h-0.5 w-full hotel-skeleton-shimmer rounded" />
                          <div className="h-3 w-16 hotel-skeleton-shimmer rounded" />
                        </div>
                        <div className="w-16 space-y-2">
                          <div className="h-5 hotel-skeleton-shimmer rounded" />
                          <div className="h-3 w-10 hotel-skeleton-shimmer rounded ml-auto" />
                        </div>
                      </div>
                    </div>
                    <div className="hidden md:block w-px bg-slate-300/80 my-3.5 shrink-0" aria-hidden="true" />
                    <div className="md:hidden h-px bg-slate-300/80 mx-5" aria-hidden="true" />
                    <div className="md:w-[265px] xl:w-[295px] shrink-0 flex items-center justify-between md:justify-end gap-4 px-5 py-4 md:px-5 xl:px-6 md:py-6">
                      <div className="space-y-2">
                        <div className="h-7 w-24 hotel-skeleton-shimmer rounded" />
                        <div className="h-3 w-28 hotel-skeleton-shimmer rounded" />
                      </div>
                      <div className="h-11 w-24 hotel-skeleton-shimmer rounded-xl" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredFlights.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
                <Plane className="w-10 h-10 text-slate-300 mx-auto" />
                <h4 className="font-bold text-base text-slate-800">No flights match the selected filters</h4>
                <p className="text-xs text-slate-500">Try adjusting your price, timing or airline filters.</p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold cursor-pointer hover:bg-blue-700 transition-colors"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredFlights.slice(0, visibleCount).map((flight, idx) => {
                  const returnPool = liveReturnFlights && liveReturnFlights.length > 0 ? liveReturnFlights : SKY_RETURN_FLIGHT_CATALOG;
                  const returnFlight = isAppliedRoundTrip
                    ? returnPool[idx % returnPool.length]
                    : undefined;
                  const baseCardPrice = returnFlight
                    ? flight.priceInr + returnFlight.priceInr
                    : flight.priceInr;
                  const cardPrice = Math.round(baseCardPrice * getCabinMultiplier(appliedCabinClass));
                  const airlineHeading =
                    returnFlight && returnFlight.airline !== flight.airline
                      ? `${flight.airline} and ${returnFlight.airline}`
                      : flight.airline;
                  const isOutboundStoppage = flight.stopsCount > 0 || flight.stops !== 'Direct';
                  const outboundStopLabel = getReadableStopLabel(flight);
                  const isReturnStoppage = returnFlight ? returnFlight.stopsCount > 0 || returnFlight.stops !== 'Direct' : false;
                  const returnStopLabel = returnFlight ? getReadableStopLabel(returnFlight) : '';
                  const baggageInfo = classifyFlightBaggage(flight.baggage);

                  return (
                    <div
                      key={flight.id}
                      data-testid={`flight-result-card-${flight.id}`}
                      className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden flex flex-col md:flex-row"
                    >
                      {/* Left Column: Airline Header + Flight Legs */}
                      <div className="flex-1 min-w-0 px-5 pt-3.5 pb-5 sm:px-7 sm:pt-4 sm:pb-5">
                        {/* Top Row: Airline Name & Baggage Info */}
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                          <div className="text-xs font-medium text-slate-700 tracking-tight leading-tight">
                            {airlineHeading}
                          </div>
                          <span
                            data-testid={`flight-baggage-badge-${flight.id}`}
                            className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                              baggageInfo.hasCheckedBag ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            {baggageInfo.hasCheckedBag ? (
                              <Luggage className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <Briefcase className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span>{baggageInfo.badgeLabel}</span>
                          </span>
                        </div>

                        <div className="space-y-4">
                          {/* Outbound Leg */}
                          <div className="flex items-center gap-4 sm:gap-5">
                            {/* Airline Badge */}
                            <div className="w-11 shrink-0 flex items-center justify-center">
                              <div
                                className={`w-11 h-11 rounded-xl ${flight.badgeBg} text-white font-extrabold flex items-center justify-center text-sm shrink-0 shadow-2xs`}
                              >
                                {flight.badgeCode}
                              </div>
                            </div>

                            {/* Departure */}
                            <div className="w-[72px] sm:w-[80px] shrink-0 text-left">
                              <div className="font-price font-medium text-slate-900 text-xl sm:text-[22px] leading-none">
                                {flight.depTime}
                              </div>
                              <div className="text-xs font-bold text-slate-500 mt-1.5">{appliedFromCity.code}</div>
                            </div>

                            {/* Flight Center Line Track */}
                            <div className="flex-1 flex flex-col items-center min-w-[100px] max-w-[340px]">
                              <span className="text-xs font-medium text-slate-500 leading-none">{flight.duration}</span>
                              <div className="relative w-full flex items-center my-2">
                                <div className="flex-1 h-[1.5px] bg-slate-300 relative flex items-center justify-center">
                                  {isOutboundStoppage && (
                                    flight.stopsCount >= 2 ? (
                                      <div className="flex items-center justify-evenly w-full px-4">
                                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border-2 border-white shadow-2xs" />
                                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border-2 border-white shadow-2xs" />
                                      </div>
                                    ) : (
                                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border-2 border-white shadow-2xs" />
                                    )
                                  )}
                                </div>
                                <FlightTrackPlaneIcon className="w-[17px] h-[17px] text-slate-500 ml-1 shrink-0" />
                              </div>
                              <span
                                className={`text-xs font-bold leading-none text-center ${
                                  isOutboundStoppage ? 'text-amber-700' : 'text-emerald-600'
                                }`}
                              >
                                {outboundStopLabel}
                              </span>
                              {flight.selfTransfer && (
                                <span className="text-[10px] font-semibold text-slate-600 mt-1 leading-none">
                                  Self-transfer
                                </span>
                              )}
                            </div>

                            {/* Arrival */}
                            <div className="w-[72px] sm:w-[80px] shrink-0 text-right">
                              <div className="font-price font-medium text-slate-900 text-xl sm:text-[22px] leading-none flex items-center justify-end">
                                <span>{flight.arrTime}</span>
                                {flight.daysLater && (
                                  <sup className="text-[10px] text-red-600 font-bold ml-0.5">
                                    +{flight.daysLater}
                                  </sup>
                                )}
                              </div>
                              <div className="text-xs font-bold text-slate-500 mt-1.5">{appliedToCity.code}</div>
                            </div>
                          </div>

                          {/* Return Leg (if Round-Trip) */}
                          {isAppliedRoundTrip && returnFlight && (
                            <div className="flex items-center gap-4 sm:gap-5">
                              {/* Airline Badge */}
                              <div className="w-11 shrink-0 flex items-center justify-center">
                                <div
                                  className={`w-11 h-11 rounded-xl ${returnFlight.badgeBg} text-white font-extrabold flex items-center justify-center text-sm shrink-0 shadow-2xs`}
                                >
                                  {returnFlight.badgeCode}
                                </div>
                              </div>

                              {/* Departure */}
                              <div className="w-[72px] sm:w-[80px] shrink-0 text-left">
                                <div className="font-price font-medium text-slate-900 text-xl sm:text-[22px] leading-none">
                                  {returnFlight.depTime}
                                </div>
                                <div className="text-xs font-bold text-slate-500 mt-1.5">{appliedToCity.code}</div>
                              </div>

                              {/* Flight Center Line Track */}
                              <div className="flex-1 flex flex-col items-center min-w-[100px] max-w-[340px]">
                                <span className="text-xs font-medium text-slate-500 leading-none">{returnFlight.duration}</span>
                                <div className="relative w-full flex items-center my-2">
                                  <div className="flex-1 h-[1.5px] bg-slate-300 relative flex items-center justify-center">
                                    {isReturnStoppage && (
                                      returnFlight.stopsCount >= 2 ? (
                                        <div className="flex items-center justify-evenly w-full px-4">
                                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border-2 border-white shadow-2xs" />
                                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border-2 border-white shadow-2xs" />
                                        </div>
                                      ) : (
                                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border-2 border-white shadow-2xs" />
                                      )
                                    )}
                                  </div>
                                  <FlightTrackPlaneIcon className="w-[17px] h-[17px] text-slate-500 ml-1 shrink-0" />
                                </div>
                                <span
                                  className={`text-xs font-bold leading-none text-center ${
                                    isReturnStoppage ? 'text-amber-700' : 'text-emerald-600'
                                  }`}
                                >
                                  {returnStopLabel}
                                </span>
                              </div>

                              {/* Arrival */}
                              <div className="w-[72px] sm:w-[80px] shrink-0 text-right">
                                <div className="font-price font-medium text-slate-900 text-xl sm:text-[22px] leading-none flex items-center justify-end">
                                  <span>{returnFlight.arrTime}</span>
                                  {returnFlight.daysLater && (
                                    <sup className="text-[10px] text-red-600 font-bold ml-0.5">
                                      +{returnFlight.daysLater}
                                    </sup>
                                  )}
                                </div>
                                <div className="text-xs font-bold text-slate-500 mt-1.5">{appliedFromCity.code}</div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Partition Line (inset cleanly from top & bottom card corners) */}
                      <div className="hidden md:block w-px bg-slate-300/85 my-3.5 shrink-0" aria-hidden="true" />
                      <div className="md:hidden h-px bg-slate-300/85 mx-5" aria-hidden="true" />

                      {/* Right Column: Price & "Select ->" Action */}
                      <div className="md:w-[265px] xl:w-[295px] shrink-0 px-5 py-4 md:px-5 xl:px-6 md:py-5 flex items-center justify-between md:justify-end gap-4">
                        <div className="text-left md:text-right">
                          <div className="flex items-baseline gap-1 md:justify-end">
                            <span className="text-xs text-slate-400">From</span>
                            <span className="font-price text-2xl sm:text-[26px] font-medium text-slate-950 leading-none">
                              {formatPrice(cardPrice * appliedTravellers, currency)}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1">
                            {appliedCabinClass && appliedCabinClass !== 'Economy' ? `${appliedCabinClass} · ` : ''}
                            {flight.providersCount} deals
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectFlight(flight, returnFlight)}
                          className="px-6 py-3 rounded-xl bg-gradient-to-b from-[#05203c] via-[#072a4f] to-[#0a3666] hover:from-[#072a4f] hover:via-[#093461] hover:to-[#0d437c] active:scale-95 text-white font-bold text-sm shadow-sm shadow-[#05203c]/25 flex items-center gap-1.5 cursor-pointer transition-all hover:shadow-md shrink-0 whitespace-nowrap"
                        >
                          <span>Select</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Auto-Load More Flights on Scroll */}
            {!isLiveLoading && !isReturnLoading && visibleCount < filteredFlights.length && (
              <div
                ref={scrollSentinelRef}
                data-testid="flights-scroll-sentinel"
                className="pt-2"
                aria-live="polite"
              >
                <div className="flex items-center justify-center gap-2.5 py-3 text-xs font-medium text-slate-500">
                  <span
                    className={`w-2 h-2 rounded-full bg-blue-600 ${
                      isLoadingMoreFlights ? 'animate-ping' : 'opacity-60'
                    }`}
                  />
                  <span>
                    {isLoadingMoreFlights
                      ? 'Loading more flights...'
                      : 'Scroll for more flights'}
                  </span>
                </div>
              </div>
            )}

            {/* Bottom Disclaimer */}
            <div className="text-center text-[11px] text-slate-400 pt-2">
              Prices include estimated taxes and fees. Baggage may cost extra.
            </div>

            {/* Destination Hotels Boxes (2 Large Full-Image Boxes with Name + Price Only) */}
            <section
              data-testid="destination-hotels-section"
              aria-label={`Hotels in ${appliedToCity.city}`}
              className="pt-4"
            >
              <h3 className="text-sm font-bold text-slate-900 mb-3">
                Hotels in {appliedToCity.city}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {destinationHotels.slice(0, 2).map((hotel) => (
                  <button
                    key={hotel.id}
                    type="button"
                    data-testid={`destination-hotel-box-${hotel.id}`}
                    onClick={() => {
                      onChangeCategory?.('hotels');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="relative rounded-2xl overflow-hidden border border-slate-200/90 shadow-xs hover:shadow-md transition-all text-left group cursor-pointer h-[205px] sm:h-[225px] w-full block"
                  >
                    <img
                      src={DESTINATION_HOTEL_IMAGES[hotel.imageKey]}
                      alt={hotel.name}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                      <div className="text-sm sm:text-base font-semibold text-white leading-snug truncate">
                        {hotel.name}
                      </div>
                      <div className="font-price font-semibold text-base sm:text-lg text-white tabular-nums shrink-0">
                        {formatPrice(hotel.priceInr, currency)}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* ===============================================================
              RIGHT COLUMN: VERTICAL VIDEO & PHOTO ADVERTISEMENT SLIDESHOW
          =============================================================== */}
          <aside className="min-w-0 space-y-4">
            <FlightRightVerticalAds onNotify={onNotify} />
          </aside>
        </div>
      </main>
    </div>
  );
};
