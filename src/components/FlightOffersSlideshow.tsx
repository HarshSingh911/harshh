import React, { useEffect, useState } from 'react';
import { ASSETS } from '../data/travelData';
import hotelPoolImg from '../assets/images/hotel_gallery_exterior_pool_1795360066864.jpg';

interface TravelAdSlide {
  id: string;
  brand: string;
  image: string;
  imageAlt: string;
}

const TRAVEL_AD_SLIDES: TravelAdSlide[] = [
  {
    id: 'ad-taj-goa-hotel',
    brand: 'Taj Exotica Resort & Spa',
    image: hotelPoolImg,
    imageAlt: 'Taj Exotica Resort & Spa',
  },
  {
    id: 'ad-emirates-flight',
    brand: 'Emirates',
    image: ASSETS.dubai,
    imageAlt: 'Emirates',
  },
  {
    id: 'ad-oberoi-udaipur',
    brand: 'The Oberoi Udaivilas',
    image: ASSETS.udaipur,
    imageAlt: 'The Oberoi Udaivilas',
  },
  {
    id: 'ad-singapore-airlines',
    brand: 'Singapore Airlines',
    image: ASSETS.singapore,
    imageAlt: 'Singapore Airlines',
  },
  {
    id: 'ad-maldives-resort',
    brand: 'Soneva Jani Maldives',
    image: ASSETS.maldives,
    imageAlt: 'Soneva Jani Maldives',
  },
];

interface FlightOffersSlideshowProps {
  onNotify?: (title: string, detail: string, type?: 'success' | 'info') => void;
}

export const FlightOffersSlideshow: React.FC<FlightOffersSlideshowProps> = ({ onNotify }) => {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % TRAVEL_AD_SLIDES.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  return (
    <div
      data-testid="flight-offers-slideshow"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative rounded-2xl overflow-hidden border border-slate-200/90 shadow-xs select-none"
    >
      {/* Slides Track */}
      <div
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${activeIndex * 100}%)` }}
      >
        {TRAVEL_AD_SLIDES.map((slide) => (
          <button
            key={slide.id}
            type="button"
            data-testid={`flight-ad-slide-${slide.id}`}
            onClick={() => onNotify?.(slide.brand, `Featured partner: ${slide.brand}`, 'info')}
            className="w-full shrink-0 h-[176px] relative overflow-hidden text-left cursor-pointer group block"
          >
            <img
              src={slide.image}
              alt={slide.imageAlt}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />

            {/* Only Hotel / Flight Name */}
            <div className="absolute bottom-3.5 left-3.5 right-3.5">
              <div className="font-semibold text-sm leading-snug text-white tracking-tight truncate">
                {slide.brand}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
