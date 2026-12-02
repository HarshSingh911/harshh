/// <reference types="google.maps" />
import React, { useEffect, useMemo, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useAdvancedMarkerRef,
  useApiIsLoaded,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Loader2, Star } from 'lucide-react';
import { CurrencyCode } from '../data/travelData';
import { resolveCountryRegionCode } from '../utils/hotelCompareUtils';
import { CabCategory, formatCompactCabMapPrice } from '../utils/cabResultsUtils';

export interface SidebarMapCabInput {
  id: string;
  cabType: string;
  cabCategory: CabCategory;
  seats: number;
  bags: number;
  priceInr: number;
  driverRating: number;
  driverTrips: number;
  cityCenterMinutes: number;
  pickupHubLabel: string;
}

interface ResolvedCabPin {
  pinId: string;
  cabId: string;
  title: string;
  hubLabel: string;
  lat: number;
  lng: number;
  priceLabel: string;
  rating: number;
  trips: number;
  cityCenterMinutes: number;
}

const DEFAULT_CAB_CENTER = { lat: 15.4909, lng: 73.8278 };

function readViteMapsKey(): string {
  try {
    const viteKey = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_GOOGLE_MAPS_API_KEY;
    if (viteKey && viteKey.trim()) return viteKey.trim();
  } catch {
    // ignore
  }
  return '';
}

const HUB_OFFSETS = [
  { lat: 0.0, lng: 0.0 },
  { lat: 0.014, lng: -0.016 },
  { lat: -0.015, lng: 0.018 },
  { lat: 0.022, lng: 0.012 },
  { lat: -0.018, lng: -0.021 },
  { lat: 0.008, lng: 0.024 },
];

const CabBoundsController: React.FC<{
  pins: ResolvedCabPin[];
  fallbackCenter: { lat: number; lng: number } | null;
}> = ({ pins, fallbackCenter }) => {
  const map = useMap();
  const coreLib = useMapsLibrary('core');

  useEffect(() => {
    if (!map) return;
    if (pins.length >= 2 && coreLib?.LatLngBounds) {
      const bounds = new coreLib.LatLngBounds();
      pins.forEach((pin) => bounds.extend({ lat: pin.lat, lng: pin.lng }));
      map.fitBounds(bounds, { top: 28, right: 24, bottom: 24, left: 24 });
      return;
    }
    if (pins.length === 1) {
      map.panTo({ lat: pins[0].lat, lng: pins[0].lng });
      map.setZoom(13);
      return;
    }
    if (fallbackCenter) {
      map.panTo(fallbackCenter);
      map.setZoom(12);
    }
  }, [map, coreLib, pins, fallbackCenter]);

  return null;
};

const CabPinMarker: React.FC<{
  pin: ResolvedCabPin;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
  onFocusCabCard?: (cabId: string) => void;
  onBookCab?: (cabId: string) => void;
}> = ({ pin, isSelected, onSelect, onClose, onFocusCabCard, onBookCab }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: pin.lat, lng: pin.lng }}
        title={`${pin.title} · ${pin.priceLabel}`}
        onClick={onSelect}
        zIndex={isSelected ? 40 : 20}
      >
        <button
          type="button"
          data-testid={`cab-map-price-pin-${pin.pinId}`}
          aria-label={`${pin.title} ${pin.priceLabel}`}
          className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums whitespace-nowrap border shadow-md transition-transform cursor-pointer ${
            isSelected
              ? 'bg-blue-600 text-white border-white scale-110 ring-2 ring-blue-300'
              : 'bg-[#05203c] text-white border-white/90 hover:bg-blue-700 hover:scale-105'
          }`}
        >
          {pin.priceLabel}
        </button>
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} onCloseClick={onClose} maxWidth={230}>
          <div className="p-0.5 space-y-1.5 text-slate-900 min-w-[175px]">
            <div className="flex items-start justify-between gap-2">
              <div className="font-bold text-xs leading-snug line-clamp-2">{pin.title}</div>
              <span className="text-[11px] font-black tabular-nums shrink-0 text-blue-700">
                {pin.priceLabel}
              </span>
            </div>

            <div className="flex items-center gap-1 text-[11px] text-slate-700">
              <Star className="w-3 h-3 fill-amber-400 text-amber-500 shrink-0" />
              <span className="font-bold">{pin.rating.toFixed(2)}</span>
              <span className="text-slate-500">({pin.trips.toLocaleString()})</span>
            </div>

            <div className="text-[10px] text-slate-500 leading-snug">
              {pin.hubLabel} · {pin.cityCenterMinutes} min to City Centre
            </div>

            <div className="flex items-center gap-1.5 pt-0.5">
              {onFocusCabCard && (
                <button
                  type="button"
                  onClick={() => onFocusCabCard(pin.cabId)}
                  className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-bold cursor-pointer"
                >
                  Highlight cab
                </button>
              )}
              {onBookCab && (
                <button
                  type="button"
                  onClick={() => onBookCab(pin.cabId)}
                  className="px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold cursor-pointer"
                >
                  Book cab
                </button>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

const CabSidebarMapInner: React.FC<{
  pickupCity: string;
  dropCity: string;
  country: string;
  regionCode: string;
  currency: CurrencyCode;
  cabs: SidebarMapCabInput[];
  onSelectCabCard?: (cabId: string) => void;
  onBookCab?: (cabId: string) => void;
}> = ({
  pickupCity,
  dropCity,
  country,
  regionCode,
  currency,
  cabs,
  onSelectCabCard,
  onBookCab,
}) => {
  const isLoaded = useApiIsLoaded();
  const loadingStatus = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');

  const [cityCenter, setCityCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [isLoadingCenter, setIsLoadingCenter] = useState(true);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedPinId(null);
  }, [pickupCity, dropCity]);

  useEffect(() => {
    if (!isLoaded || !placesLib?.Place) return;
    let active = true;

    const resolveCity = async () => {
      setIsLoadingCenter(true);
      try {
        const res = await placesLib.Place.searchByText({
          textQuery: `${pickupCity}, ${country}`,
          fields: ['location'],
          maxResultCount: 1,
          region: regionCode,
        });
        if (!active) return;
        const firstLoc = res.places?.[0]?.location;
        if (firstLoc) {
          setCityCenter({ lat: firstLoc.lat(), lng: firstLoc.lng() });
        } else {
          setCityCenter(DEFAULT_CAB_CENTER);
        }
      } catch {
        if (active) setCityCenter(DEFAULT_CAB_CENTER);
      } finally {
        if (active) setIsLoadingCenter(false);
      }
    };

    resolveCity();
    return () => {
      active = false;
    };
  }, [isLoaded, placesLib, pickupCity, country, regionCode]);

  const cabPins = useMemo<ResolvedCabPin[]>(() => {
    const base = cityCenter || DEFAULT_CAB_CENTER;
    return cabs.map((cab, index) => {
      const offset = HUB_OFFSETS[index % HUB_OFFSETS.length];
      return {
        pinId: cab.id,
        cabId: cab.id,
        title: cab.cabType,
        hubLabel: cab.pickupHubLabel,
        lat: base.lat + offset.lat,
        lng: base.lng + offset.lng,
        priceLabel: formatCompactCabMapPrice(cab.priceInr, currency),
        rating: cab.driverRating,
        trips: cab.driverTrips,
        cityCenterMinutes: cab.cityCenterMinutes,
      };
    });
  }, [cabs, cityCenter, currency]);

  if (loadingStatus === APILoadingStatus.FAILED || loadingStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="w-full h-full flex items-center justify-center text-xs text-slate-600 p-4 text-center">
        Google Maps could not be loaded for {pickupCity}.
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={cityCenter || DEFAULT_CAB_CENTER}
        defaultZoom={12}
        gestureHandling="cooperative"
        disableDefaultUI
        zoomControl
        fullscreenControl
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        className="w-full h-full"
      >
        <CabBoundsController pins={cabPins} fallbackCenter={cityCenter} />
        {cabPins.map((pin) => (
          <CabPinMarker
            key={pin.pinId}
            pin={pin}
            isSelected={selectedPinId === pin.pinId}
            onSelect={() => setSelectedPinId(pin.pinId)}
            onClose={() => setSelectedPinId(null)}
            onFocusCabCard={onSelectCabCard}
            onBookCab={onBookCab}
          />
        ))}
      </GoogleMap>

      {isLoadingCenter && (
        <div
          data-testid="cab-map-searching-state"
          className="pointer-events-none absolute inset-0 flex items-center justify-center p-4"
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-xs sm:text-[13px] font-semibold text-slate-700 shadow-md border border-slate-200/90">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#072a4f]" aria-hidden="true" />
            <span>Loading {pickupCity} pickup map...</span>
          </div>
        </div>
      )}
    </div>
  );
};

export const CabSidebarMapCard: React.FC<{
  pickupCity: string;
  dropCity: string;
  country: string;
  currency: CurrencyCode;
  cabs: SidebarMapCabInput[];
  onSelectCabCard?: (cabId: string) => void;
  onBookCab?: (cabId: string) => void;
  className?: string;
}> = ({
  pickupCity,
  dropCity,
  country,
  currency,
  cabs,
  onSelectCabCard,
  onBookCab,
  className,
}) => {
  const [apiKey, setApiKey] = useState<string>(() => readViteMapsKey());
  const [keyChecked, setKeyChecked] = useState<boolean>(() => Boolean(readViteMapsKey()));

  useEffect(() => {
    if (apiKey) {
      setKeyChecked(true);
      return;
    }
    let active = true;
    fetch('/api/maps/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data?.apiKey) {
          setApiKey(String(data.apiKey).trim());
        }
        setKeyChecked(true);
      })
      .catch(() => {
        if (active) setKeyChecked(true);
      });
    return () => {
      active = false;
    };
  }, [apiKey]);

  const regionCode = useMemo(() => resolveCountryRegionCode(country), [country]);

  return (
    <div
      data-testid="cab-sidebar-map"
      className={
        className ||
        'w-full h-full rounded-none border-0 lg:border-r border-slate-200/90 overflow-hidden bg-slate-50 flex flex-col'
      }
    >
      <div className="relative w-full flex-1 min-h-0">
        <div className="absolute inset-0">
          {!keyChecked ? (
            <div className="w-full h-full bg-slate-50 flex items-center justify-center p-4">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-slate-200/90 shadow-xs text-xs font-semibold text-slate-700">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#072a4f]" aria-hidden="true" />
                <span>Searching...</span>
              </div>
            </div>
          ) : !apiKey ? (
            <div className="w-full h-full flex items-center justify-center text-xs text-slate-600 p-4 text-center">
              Google Maps API key is not configured in this environment.
            </div>
          ) : (
            <APIProvider
              apiKey={apiKey}
              libraries={['places', 'marker', 'core']}
              language="en"
              region={regionCode}
            >
              <CabSidebarMapInner
                pickupCity={pickupCity}
                dropCity={dropCity}
                country={country}
                regionCode={regionCode}
                currency={currency}
                cabs={cabs}
                onSelectCabCard={onSelectCabCard}
                onBookCab={onBookCab}
              />
            </APIProvider>
          )}
        </div>
      </div>
    </div>
  );
};
