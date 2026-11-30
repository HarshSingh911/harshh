import React, { useEffect, useRef, useState } from 'react';
import { ASSETS } from '../data/travelData';
import hotelSuiteImg from '../assets/images/hotel_gallery_suite_interior_1795360052553.jpg';

interface VerticalAdItem {
  id: string;
  brand: string;
  mediaType: 'video' | 'image';
  src: string;
  poster?: string;
  alt: string;
}

const VERTICAL_AD_ITEMS: VerticalAdItem[] = [
  {
    id: 'v-ad-ritz-resort',
    brand: 'The Ritz-Carlton Goa',
    mediaType: 'video',
    src: '/assets/videos/luxury_resort_ad.mp4',
    poster: ASSETS.goa,
    alt: 'The Ritz-Carlton Goa resort showcase video',
  },
  {
    id: 'v-ad-qatar-sky',
    brand: 'Qatar Airways',
    mediaType: 'video',
    src: '/assets/videos/skyline_airlines_ad.mp4',
    poster: ASSETS.dubai,
    alt: 'Qatar Airways international route showcase video',
  },
  {
    id: 'v-ad-four-seasons-bali',
    brand: 'Four Seasons Resort Bali',
    mediaType: 'image',
    src: ASSETS.bali,
    alt: 'Four Seasons Resort Bali',
  },
  {
    id: 'v-ad-air-france',
    brand: 'Air France',
    mediaType: 'image',
    src: ASSETS.paris,
    alt: 'Air France',
  },
  {
    id: 'v-ad-grand-hyatt-suite',
    brand: 'Grand Hyatt Residences',
    mediaType: 'image',
    src: hotelSuiteImg,
    alt: 'Grand Hyatt Residences',
  },
];

// Reverse-ordered vertical strip with top clone so slides continuously move downward (top-to-bottom)
const TRACK_ITEMS: VerticalAdItem[] = [
  VERTICAL_AD_ITEMS[0],
  ...[...VERTICAL_AD_ITEMS].reverse(),
];

interface FlightRightVerticalAdsProps {
  onNotify?: (title: string, detail: string, type?: 'success' | 'info') => void;
}

export const FlightRightVerticalAds: React.FC<FlightRightVerticalAdsProps> = ({ onNotify }) => {
  const initialIndex = TRACK_ITEMS.length - 1;
  const [trackIndex, setTrackIndex] = useState<number>(initialIndex);
  const [transitionEnabled, setTransitionEnabled] = useState<boolean>(true);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setTransitionEnabled(true);
      setTrackIndex((prev) => (prev > 0 ? prev - 1 : 0));
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const videos = root.querySelectorAll('video');
    videos.forEach((video) => {
      video.defaultMuted = true;
      video.muted = true;
      video.playsInline = true;
      if (video.paused) {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      }
    });
  }, [trackIndex]);

  const handleTransitionEnd = () => {
    if (trackIndex === 0) {
      setTransitionEnabled(false);
      setTrackIndex(initialIndex);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setTransitionEnabled(true);
        });
      });
    }
  };

  return (
    <div
      ref={containerRef}
      data-testid="flight-right-vertical-ads"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative rounded-2xl overflow-hidden border border-slate-200/90 shadow-xs bg-slate-900 select-none h-[340px] lg:h-[460px]"
    >
      {/* Vertical Track sliding from top to bottom */}
      <div
        onTransitionEnd={handleTransitionEnd}
        className={`h-full w-full ${
          transitionEnabled ? 'transition-transform duration-700 ease-out' : ''
        }`}
        style={{ transform: `translateY(-${trackIndex * 100}%)` }}
      >
        {TRACK_ITEMS.map((item, idx) => (
          <button
            key={`${item.id}-${idx}`}
            type="button"
            data-testid={`flight-vertical-ad-${item.id}`}
            onClick={() => onNotify?.(item.brand, `Featured partner: ${item.brand}`, 'info')}
            className="w-full h-full relative overflow-hidden text-left cursor-pointer group block"
          >
            {item.mediaType === 'video' ? (
              <video
                src={item.src}
                poster={item.poster}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                onCanPlay={(e) => {
                  const v = e.currentTarget;
                  v.defaultMuted = true;
                  v.muted = true;
                  if (v.paused) {
                    v.play().catch(() => {});
                  }
                }}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            ) : (
              <img
                src={item.src}
                alt={item.alt}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/15 to-transparent" />

            {/* Only Hotel / Flight Name */}
            <div className="absolute bottom-4 left-4 right-4">
              <div className="font-semibold text-sm leading-snug text-white tracking-tight truncate">
                {item.brand}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
