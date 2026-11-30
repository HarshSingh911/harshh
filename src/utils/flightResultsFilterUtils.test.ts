import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyFlightBaggage,
  countFlightsByFareMode,
  DURATION_SLIDER_MAX_MINS,
  DURATION_SLIDER_MIN_MINS,
  DURATION_SLIDER_STEP_MINS,
  formatDurationHoursLabel,
  formatDurationShort,
  getAvailableAirlinesFromPool,
  getDestinationHotelsMetadata,
  getFlightDurationBounds,
  matchesDurationFilters,
  matchesFareToggleMode,
  matchesSidebarBaggageFilters,
  parseLayoverDurationMins,
  sortFlightsByOption,
} from './flightResultsFilterUtils';

test('classifyFlightBaggage identifies full-fare checked baggage vs cabin/underseat baggage-only fares', () => {
  const full = classifyFlightBaggage('7 kg Cabin + 15 kg Checked');
  assert.equal(full.hasCabinBag, true);
  assert.equal(full.hasCheckedBag, true);
  assert.equal(full.fareMode, 'full-fare');
  assert.equal(full.badgeLabel, '15 kg Checked included');

  const cabinOnly = classifyFlightBaggage('7 kg Cabin bag only');
  assert.equal(cabinOnly.hasCabinBag, true);
  assert.equal(cabinOnly.hasCheckedBag, false);
  assert.equal(cabinOnly.fareMode, 'baggage-only');
  assert.equal(cabinOnly.badgeLabel, '7 kg Cabin bag only');

  const underseat = classifyFlightBaggage('7 kg Underseat Carry-on');
  assert.equal(underseat.hasCabinBag, false);
  assert.equal(underseat.hasCheckedBag, false);
  assert.equal(underseat.fareMode, 'baggage-only');
  assert.equal(underseat.badgeLabel, 'Underseat carry-on only');
});

test('matchesFareToggleMode filters full-fare and baggage-only options accurately', () => {
  const flights = [
    { id: 'sg', baggage: '7 kg Cabin bag only' },
    { id: 'n0', baggage: '7 kg Underseat Carry-on' },
    { id: '6e', baggage: '7 kg Cabin + 15 kg Checked' },
    { id: 'ba', baggage: '7 kg Cabin + 23 kg Checked' },
  ];

  const all = flights.filter((f) => matchesFareToggleMode(f.baggage, 'all'));
  assert.equal(all.length, 4);

  const fullFare = flights.filter((f) => matchesFareToggleMode(f.baggage, 'full-fare'));
  assert.deepEqual(
    fullFare.map((f) => f.id),
    ['6e', 'ba']
  );

  const baggageOnly = flights.filter((f) => matchesFareToggleMode(f.baggage, 'baggage-only'));
  assert.deepEqual(
    baggageOnly.map((f) => f.id),
    ['sg', 'n0']
  );
});

test('matchesSidebarBaggageFilters and countFlightsByFareMode work consistently', () => {
  const flights = [
    { baggage: '7 kg Cabin bag only' },
    { baggage: '7 kg Underseat Carry-on' },
    { baggage: '7 kg Cabin + 15 kg Checked' },
    { baggage: '10 kg Cabin + 23 kg Checked' },
  ];

  assert.deepEqual(countFlightsByFareMode(flights), {
    all: 4,
    baggageOnly: 2,
    fullFare: 2,
  });

  const cabinFiltered = flights.filter((f) => matchesSidebarBaggageFilters(f.baggage, ['cabin']));
  assert.equal(cabinFiltered.length, 3);

  const checkedFiltered = flights.filter((f) => matchesSidebarBaggageFilters(f.baggage, ['checked']));
  assert.equal(checkedFiltered.length, 2);
});

test('parseLayoverDurationMins and formatDurationShort handle direct and connecting flights', () => {
  assert.equal(parseLayoverDurationMins({ stopsCount: 0, stops: 'Direct' }), 0);
  assert.equal(
    parseLayoverDurationMins({
      stopsCount: 1,
      stops: '1 stop (AMS)',
      stopAirport: 'Amsterdam (AMS) · 1h 20m layover',
    }),
    80
  );
  assert.equal(
    parseLayoverDurationMins({
      stopsCount: 1,
      stops: '1 stop (FRA)',
      stopAirport: 'Frankfurt (FRA) · 1h 45m layover',
    }),
    105
  );
  assert.equal(parseLayoverDurationMins({ stopsCount: 1, stops: '1 stop' }), 75);
  assert.equal(parseLayoverDurationMins({ stopsCount: 2, stops: '2 stops' }), 150);

  assert.equal(formatDurationShort(0), '0m');
  assert.equal(formatDurationShort(45), '45m');
  assert.equal(formatDurationShort(135), '2h 15m');
});

test('getFlightDurationBounds and matchesDurationFilters filter journey and layover durations accurately', () => {
  const flights = [
    { id: 'direct-fast', durationMins: 135, stopsCount: 0, stops: 'Direct' },
    {
      id: 'stop-short-layover',
      durationMins: 280,
      stopsCount: 1,
      stops: '1 stop (BOM)',
      stopAirport: 'Mumbai (BOM) · 1h 15m layover',
    },
    {
      id: 'stop-long-layover',
      durationMins: 670,
      stopsCount: 1,
      stops: '1 stop (FRA)',
      stopAirport: 'Frankfurt (FRA) · 1h 45m layover',
    },
  ];

  const bounds = getFlightDurationBounds(flights);
  assert.equal(bounds.minDurationMins, 135);
  assert.equal(bounds.maxDurationMins, 670);
  assert.equal(bounds.minLayoverMins, 0);
  assert.equal(bounds.maxLayoverMins, 120);

  assert.deepEqual(
    flights.filter((f) => matchesDurationFilters(f, 300, null)).map((f) => f.id),
    ['direct-fast', 'stop-short-layover']
  );

  assert.deepEqual(
    flights.filter((f) => matchesDurationFilters(f, null, 80)).map((f) => f.id),
    ['direct-fast', 'stop-short-layover']
  );

  assert.deepEqual(
    flights.filter((f) => matchesDurationFilters(f, null, 0)).map((f) => f.id),
    ['direct-fast']
  );
});

test('duration slider constants span 1h to 24h in 1h steps and format whole hours cleanly', () => {
  assert.equal(DURATION_SLIDER_MIN_MINS, 60);
  assert.equal(DURATION_SLIDER_MAX_MINS, 1440);
  assert.equal(DURATION_SLIDER_STEP_MINS, 60);
  assert.equal(formatDurationHoursLabel(60), '1h');
  assert.equal(formatDurationHoursLabel(180), '3h');
  assert.equal(formatDurationHoursLabel(1440), '24h');
});

test('sortFlightsByOption sorts accurately for Early/Late Departure and Early/Late Arrival', () => {
  const sampleFlights = [
    { id: 'mid', depTime: '12:30', arrTime: '15:10', daysLater: 0, priceInr: 4500, durationMins: 160, stopsCount: 0, rating: 4.5 },
    { id: 'early', depTime: '06:00', arrTime: '08:15', daysLater: 0, priceInr: 5200, durationMins: 135, stopsCount: 0, rating: 4.7 },
    { id: 'late', depTime: '21:15', arrTime: '23:45', daysLater: 0, priceInr: 3900, durationMins: 150, stopsCount: 0, rating: 4.4 },
    { id: 'overnight', depTime: '22:00', arrTime: '05:30', daysLater: 1, priceInr: 6800, durationMins: 450, stopsCount: 1, rating: 4.6 },
  ];

  assert.deepEqual(
    sortFlightsByOption(sampleFlights, 'early-departure').map((f) => f.id),
    ['early', 'mid', 'late', 'overnight']
  );
  assert.deepEqual(
    sortFlightsByOption(sampleFlights, 'late-departure').map((f) => f.id),
    ['overnight', 'late', 'mid', 'early']
  );
  assert.deepEqual(
    sortFlightsByOption(sampleFlights, 'early-arrival').map((f) => f.id),
    ['early', 'mid', 'late', 'overnight']
  );
  assert.deepEqual(
    sortFlightsByOption(sampleFlights, 'late-arrival').map((f) => f.id),
    ['overnight', 'late', 'mid', 'early']
  );
});

test('getDestinationHotelsMetadata returns destination-specific hotels with prices and clean fallback', () => {
  const goaHotels = getDestinationHotelsMetadata('Goa', 'GOI');
  assert.equal(goaHotels.length, 4);
  assert.ok(goaHotels.some((h) => h.name.includes('Goa') || h.name.includes('Taj')));
  assert.ok(goaHotels.every((h) => h.priceInr > 0));

  const dubaiHotels = getDestinationHotelsMetadata('Dubai', 'DXB');
  assert.equal(dubaiHotels.length, 4);
  assert.ok(dubaiHotels.some((h) => h.name.includes('Atlantis') || h.name.includes('Dubai')));

  const customHotels = getDestinationHotelsMetadata('Udaipur', 'UDR');
  assert.equal(customHotels.length, 4);
  assert.ok(customHotels.every((h) => h.name.includes('Udaipur') && h.priceInr > 0));
});

test('getAvailableAirlinesFromPool lists only available airlines sorted by lowest fare', () => {
  const pool = [
    { airline: 'IndiGo', priceInr: 5759 },
    { airline: 'SpiceJet', priceInr: 5321 },
    { airline: 'IndiGo', priceInr: 5384 },
    { airline: 'Akasa Air', priceInr: 5509 },
  ];

  assert.deepEqual(getAvailableAirlinesFromPool(pool), [
    { name: 'SpiceJet', price: 5321 },
    { name: 'IndiGo', price: 5384 },
    { name: 'Akasa Air', price: 5509 },
  ]);
});




